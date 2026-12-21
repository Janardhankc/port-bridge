import type { FileEntry, MountedSource, SourceKind, UsbHardwareInfo } from '../types';
import {
  classifyFile,
  describeUsbClass,
  getExtension,
  lookupUsbVendor,
  toHex4,
} from './format';

interface MinimalUsbDevice {
  vendorId: number;
  productId: number;
  manufacturerName?: string;
  productName?: string;
  serialNumber?: string;
  usbVersionMajor?: number;
  usbVersionMinor?: number;
  deviceClass?: number;
}

interface MinimalUsbNavigator {
  usb?: {
    getDevices(): Promise<MinimalUsbDevice[]>;
    requestDevice(options: { filters: object[] }): Promise<MinimalUsbDevice>;
    addEventListener(type: 'connect' | 'disconnect', listener: (ev: Event & { device: MinimalUsbDevice }) => void): void;
    removeEventListener(type: 'connect' | 'disconnect', listener: (ev: Event & { device: MinimalUsbDevice }) => void): void;
  };
}

interface DirectoryPickerOptions {
  id?: string;
  mode?: 'read' | 'readwrite';
  startIn?: 'desktop' | 'documents' | 'downloads' | 'pictures' | 'videos';
}

type WindowWithPickers = Window & {
  showDirectoryPicker?: (options?: DirectoryPickerOptions) => Promise<FileSystemDirectoryHandle>;
};

export function isDirectoryPickerSupported(): boolean {
  return typeof window !== 'undefined' && typeof (window as WindowWithPickers).showDirectoryPicker === 'function';
}

export function isWebUsbSupported(): boolean {
  return typeof navigator !== 'undefined' && Boolean((navigator as unknown as MinimalUsbNavigator).usb);
}

export function toUsbHardwareInfo(device: MinimalUsbDevice, connected: boolean): UsbHardwareInfo {
  const vendorId = device.vendorId ?? 0;
  const productId = device.productId ?? 0;
  const serial = device.serialNumber?.trim() || '';
  const id = `${vendorId.toString(16)}-${productId.toString(16)}-${serial || 'generic'}`;
  const usbMajor = device.usbVersionMajor ?? 2;
  const usbMinor = device.usbVersionMinor ?? 0;
  return {
    id,
    vendorId,
    productId,
    vendorHex: toHex4(vendorId),
    productHex: toHex4(productId),
    vendorGuess: lookupUsbVendor(vendorId),
    manufacturerName: device.manufacturerName?.trim() || lookupUsbVendor(vendorId),
    productName: device.productName?.trim() || 'External USB Device',
    serialNumber: serial || 'Unavailable',
    usbVersion: `USB ${usbMajor}.${usbMinor}`,
    deviceClassLabel: describeUsbClass(device.deviceClass ?? 0),
    connected,
    detectedAt: Date.now(),
  };
}

export async function getPairedUsbDevices(): Promise<UsbHardwareInfo[]> {
  const usb = (navigator as unknown as MinimalUsbNavigator).usb;
  if (!usb) return [];
  try {
    const devices = await usb.getDevices();
    return devices.map((d) => toUsbHardwareInfo(d, true));
  } catch {
    return [];
  }
}

export async function promptUsbDeviceScan(): Promise<UsbHardwareInfo | null> {
  const usb = (navigator as unknown as MinimalUsbNavigator).usb;
  if (!usb) {
    throw new Error('WebUSB is not available in this browser. Open PortBridge in Chrome, Edge, or Arc on macOS.');
  }
  const device = await usb.requestDevice({ filters: [] });
  return toUsbHardwareInfo(device, true);
}

export function subscribeUsbEvents(
  onConnect: (info: UsbHardwareInfo) => void,
  onDisconnect: (info: UsbHardwareInfo) => void
): () => void {
  const usb = (navigator as unknown as MinimalUsbNavigator).usb;
  if (!usb) return () => {};

  const handleConnect = (ev: Event & { device: MinimalUsbDevice }) => {
    onConnect(toUsbHardwareInfo(ev.device, true));
  };
  const handleDisconnect = (ev: Event & { device: MinimalUsbDevice }) => {
    onDisconnect(toUsbHardwareInfo(ev.device, false));
  };

  usb.addEventListener('connect', handleConnect);
  usb.addEventListener('disconnect', handleDisconnect);

  return () => {
    usb.removeEventListener('connect', handleConnect);
    usb.removeEventListener('disconnect', handleDisconnect);
  };
}

async function queryReadWritePermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const h = handle as unknown as {
    queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
    requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
  };
  if (typeof h.queryPermission !== 'function') return false;
  try {
    const status = await h.queryPermission({ mode: 'readwrite' });
    if (status === 'granted') return true;
    if (typeof h.requestPermission === 'function') {
      const requested = await h.requestPermission({ mode: 'readwrite' });
      return requested === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

export async function ensureReadPermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const h = handle as unknown as {
    queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
    requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>;
  };
  if (typeof h.queryPermission !== 'function') return true;
  try {
    const status = await h.queryPermission({ mode: 'read' });
    if (status === 'granted') return true;
    if (typeof h.requestPermission === 'function') {
      return (await h.requestPermission({ mode: 'read' })) === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

export async function openExternalDirectory(kind: SourceKind = 'external-drive'): Promise<MountedSource | null> {
  const picker = (window as WindowWithPickers).showDirectoryPicker;
  if (!picker) {
    throw new Error('Folder mounting is unavailable in this browser. Use Import Files or drag a folder into the window.');
  }

  let handle: FileSystemDirectoryHandle;
  let writable = false;

  try {
    handle = await picker({
      mode: 'readwrite',
      startIn: kind === 'mobile-transfer' ? 'downloads' : 'desktop',
    });
    writable = true;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return null;
    }
    // Retry read-only for NTFS/read-only volumes on macOS
    try {
      handle = await picker({
        mode: 'read',
        startIn: kind === 'mobile-transfer' ? 'downloads' : 'desktop',
      });
      writable = false;
    } catch (readErr) {
      if (readErr instanceof DOMException && readErr.name === 'AbortError') {
        return null;
      }
      throw readErr;
    }
  }

  const stats = await quickScanStats(handle);
  return {
    id: `drv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: handle.name || 'External Volume',
    kind,
    mountedAt: Date.now(),
    writable,
    hasDirectoryHandle: true,
    dirHandle: handle,
    totalFiles: stats.files,
    totalBytes: stats.bytes,
    description: writable ? 'Read & write volume' : 'Read-only volume',
  };
}

export async function reopenSavedHandle(
  id: string,
  name: string,
  kind: SourceKind,
  handle: FileSystemDirectoryHandle
): Promise<MountedSource> {
  const canRead = await ensureReadPermission(handle);
  if (!canRead) {
    throw new Error(`Permission denied to reopen "${name}".`);
  }
  const writable = await queryReadWritePermission(handle);
  const stats = await quickScanStats(handle);
  return {
    id,
    name: handle.name || name,
    kind,
    mountedAt: Date.now(),
    writable,
    hasDirectoryHandle: true,
    dirHandle: handle,
    totalFiles: stats.files,
    totalBytes: stats.bytes,
    description: writable ? 'Read & write volume' : 'Read-only volume',
  };
}

async function quickScanStats(root: FileSystemDirectoryHandle, maxEntries = 2000): Promise<{ files: number; bytes: number }> {
  let files = 0;
  let bytes = 0;
  let visited = 0;

  async function walk(dir: FileSystemDirectoryHandle, depth: number) {
    if (visited >= maxEntries || depth > 4) return;
    try {
      const iter = (dir as unknown as { values: () => AsyncIterable<FileSystemHandle> }).values();
      for await (const entry of iter) {
        visited++;
        if (visited > maxEntries) break;
        if (entry.name.startsWith('._') || entry.name === '.DS_Store' || entry.name === '.Spotlight-V100' || entry.name === '.Trashes') {
          continue;
        }
        if (entry.kind === 'file') {
          files++;
          try {
            const f = await (entry as FileSystemFileHandle).getFile();
            bytes += f.size;
          } catch {
            // Skip unreadable system file
          }
        } else if (entry.kind === 'directory') {
          await walk(entry as FileSystemDirectoryHandle, depth + 1);
        }
      }
    } catch {
      // Ignore permission-restricted directories
    }
  }

  await walk(root, 0);
  return { files, bytes };
}

export async function getDirectoryHandleAtPath(
  root: FileSystemDirectoryHandle,
  segments: string[]
): Promise<FileSystemDirectoryHandle> {
  let current = root;
  for (const seg of segments) {
    current = await current.getDirectoryHandle(seg);
  }
  return current;
}

export async function readHandleDirectory(
  sourceId: string,
  root: FileSystemDirectoryHandle,
  segments: string[],
  includeHidden = false
): Promise<FileEntry[]> {
  const dir = await getDirectoryHandleAtPath(root, segments);
  const results: FileEntry[] = [];
  const prefix = segments.length > 0 ? `${segments.join('/')}/` : '';

  const iter = (dir as unknown as { values: () => AsyncIterable<FileSystemHandle> }).values();
  for await (const entry of iter) {
    if (!includeHidden && (entry.name.startsWith('.') || entry.name.startsWith('._'))) {
      continue;
    }
    const relPath = `${prefix}${entry.name}`;
    if (entry.kind === 'directory') {
      results.push({
        id: `${sourceId}:${relPath}`,
        name: entry.name,
        path: relPath,
        isDirectory: true,
        size: 0,
        lastModified: 0,
        mimeType: 'inode/directory',
        category: 'folder',
        extension: '',
        dirHandle: entry as FileSystemDirectoryHandle,
        sourceId,
      });
    } else {
      const fh = entry as FileSystemFileHandle;
      let size = 0;
      let lastModified = 0;
      let mimeType = '';
      try {
        const f = await fh.getFile();
        size = f.size;
        lastModified = f.lastModified;
        mimeType = f.type;
      } catch {
        // File metadata unavailable
      }
      results.push({
        id: `${sourceId}:${relPath}`,
        name: entry.name,
        path: relPath,
        isDirectory: false,
        size,
        lastModified,
        mimeType,
        category: classifyFile(entry.name, mimeType, false),
        extension: getExtension(entry.name),
        fileHandle: fh,
        sourceId,
      });
    }
  }
  return results;
}

export function buildSourceFromFiles(
  fileList: FileList | File[],
  name: string,
  kind: SourceKind
): MountedSource {
  const sourceId = `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const files = Array.from(fileList);
  const entries: FileEntry[] = [];
  const seenFolders = new Set<string>();
  let totalBytes = 0;

  // Strip common top-level folder prefix only when every file sits inside the same folder
  const rawPaths = files.map((file) => {
    const wp = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
    return wp && wp.length > 0 ? wp : file.name;
  });
  const firstRoots = rawPaths
    .map((p) => (p.includes('/') ? p.slice(0, p.indexOf('/')) : ''))
    .filter(Boolean);
  const sharedRoot =
    firstRoots.length === files.length && new Set(firstRoots).size === 1
      ? `${firstRoots[0]}/`
      : null;

  for (let idx = 0; idx < files.length; idx++) {
    const file = files[idx];
    let relPath = rawPaths[idx];
    if (sharedRoot && relPath.startsWith(sharedRoot)) {
      relPath = relPath.slice(sharedRoot.length);
    }
    if (!relPath || relPath.split('/').some((seg) => seg === '.DS_Store' || seg.startsWith('._'))) {
      continue;
    }

    const parts = relPath.split('/');
    // Ensure intermediate folders exist
    for (let i = 1; i < parts.length; i++) {
      const folderPath = parts.slice(0, i).join('/');
      if (!seenFolders.has(folderPath)) {
        seenFolders.add(folderPath);
        entries.push({
          id: `${sourceId}:dir:${folderPath}`,
          name: parts[i - 1],
          path: folderPath,
          isDirectory: true,
          size: 0,
          lastModified: 0,
          mimeType: 'inode/directory',
          category: 'folder',
          extension: '',
          sourceId,
        });
      }
    }

    totalBytes += file.size;
    entries.push({
      id: `${sourceId}:file:${relPath}`,
      name: parts[parts.length - 1],
      path: relPath,
      isDirectory: false,
      size: file.size,
      lastModified: file.lastModified,
      mimeType: file.type,
      category: classifyFile(file.name, file.type, false),
      extension: getExtension(file.name),
      file,
      sourceId,
    });
  }

  const totalFiles = entries.filter((e) => !e.isDirectory).length;
  return {
    id: sourceId,
    name,
    kind,
    mountedAt: Date.now(),
    writable: false,
    hasDirectoryHandle: false,
    virtualEntries: entries,
    totalFiles,
    totalBytes,
    description: kind === 'mobile-transfer' ? 'Imported mobile files' : 'Dropped folder / files',
  };
}

export function listVirtualDirectory(
  entries: FileEntry[],
  segments: string[],
  includeHidden = false
): FileEntry[] {
  const depth = segments.length;
  const prefix = depth > 0 ? `${segments.join('/')}/` : '';
  return entries.filter((item) => {
    if (!includeHidden && item.name.startsWith('.')) return false;
    if (depth === 0) {
      return !item.path.includes('/');
    }
    if (!item.path.startsWith(prefix)) return false;
    const remainder = item.path.slice(prefix.length);
    return remainder.length > 0 && !remainder.includes('/');
  });
}

export async function readDroppedDataTransfer(dataTransfer: DataTransfer): Promise<{ files: File[]; suggestedName: string; kind: SourceKind }> {
  const files: File[] = [];
  let suggestedName = 'Imported Transfer';
  let hasFolder = false;

  type EntryLike = {
    isFile: boolean;
    isDirectory: boolean;
    name: string;
    fullPath: string;
    file?: (cb: (f: File) => void, err?: (e: unknown) => void) => void;
    createReader?: () => { readEntries: (cb: (entries: EntryLike[]) => void, err?: (e: unknown) => void) => void };
  };

  async function walkEntry(entry: EntryLike, parentPath: string) {
    if (entry.name === '.DS_Store' || entry.name.startsWith('._')) return;
    if (entry.isFile && entry.file) {
      await new Promise<void>((resolve) => {
        entry.file!(
          (f) => {
            const rel = parentPath ? `${parentPath}/${f.name}` : f.name;
            Object.defineProperty(f, 'webkitRelativePath', {
              value: rel,
              configurable: true,
            });
            files.push(f);
            resolve();
          },
          () => resolve()
        );
      });
    } else if (entry.isDirectory && entry.createReader) {
      hasFolder = true;
      const reader = entry.createReader();
      const nextParent = parentPath ? `${parentPath}/${entry.name}` : entry.name;
      const batchRead = async (): Promise<EntryLike[]> =>
        new Promise((resolve) => {
          reader.readEntries(
            (entries) => resolve(entries || []),
            () => resolve([])
          );
        });
      let chunk = await batchRead();
      while (chunk.length > 0) {
        for (const child of chunk) {
          await walkEntry(child, nextParent);
        }
        chunk = await batchRead();
      }
    }
  }

  const items = Array.from(dataTransfer.items || []);
  const entries: EntryLike[] = [];
  for (const item of items) {
    const raw = (item as DataTransferItem & { webkitGetAsEntry?: () => unknown }).webkitGetAsEntry?.();
    if (raw) {
      entries.push(raw as EntryLike);
    }
  }

  if (entries.length > 0) {
    if (entries.length === 1) {
      suggestedName = entries[0].isDirectory ? entries[0].name : 'Mobile Transfer';
    } else if (entries.some((e) => e.isDirectory)) {
      suggestedName = 'External Drop';
    }
    for (const entry of entries) {
      await walkEntry(entry, '');
    }
  } else {
    const rawFiles = Array.from(dataTransfer.files || []);
    files.push(...rawFiles);
  }

  // If a single folder was dropped, strip nothing more—the name matches the folder
  if (!hasFolder && files.length === 1) {
    suggestedName = 'Imported File';
  } else if (!hasFolder) {
    suggestedName = 'Mobile Transfer';
  }

  return {
    files,
    suggestedName,
    kind: hasFolder ? 'external-drive' : 'mobile-transfer',
  };
}

export async function resolveActualFile(entry: FileEntry): Promise<File> {
  if (entry.file) return entry.file;
  if (entry.fileHandle) {
    return await entry.fileHandle.getFile();
  }
  throw new Error(`Unable to read "${entry.name}".`);
}

export function triggerBrowserDownload(file: File, downloadName?: string): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = downloadName || file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function copyFileToDirectory(
  file: File,
  destinationRoot: FileSystemDirectoryHandle,
  subPathSegments: string[],
  onProgress?: (bytesWritten: number, totalBytes: number, speedBytesPerSec: number) => void
): Promise<void> {
  const targetDir = await getDirectoryHandleAtPath(destinationRoot, subPathSegments);
  const targetHandle = await targetDir.getFileHandle(file.name, { create: true });
  const writable = await targetHandle.createWritable();

  const total = file.size;
  let written = 0;
  const startedAt = performance.now();

  try {
    const reader = file.stream().getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      await writable.write(value);
      written += value.byteLength;
      const elapsedSec = Math.max((performance.now() - startedAt) / 1000, 0.05);
      onProgress?.(written, total, written / elapsedSec);
    }
    await writable.close();
  } catch (err) {
    await writable.abort();
    throw err;
  }
}

export async function createSubFolder(
  root: FileSystemDirectoryHandle,
  segments: string[],
  folderName: string
): Promise<void> {
  const cleanName = folderName.trim().replace(/[/:]/g, '-');
  if (!cleanName) throw new Error('Folder name cannot be empty.');
  const dir = await getDirectoryHandleAtPath(root, segments);
  await dir.getDirectoryHandle(cleanName, { create: true });
}

export async function deleteHandleEntry(
  root: FileSystemDirectoryHandle,
  segments: string[],
  entryName: string,
  isDirectory: boolean
): Promise<void> {
  const dir = await getDirectoryHandleAtPath(root, segments);
  await dir.removeEntry(entryName, { recursive: isDirectory });
}
