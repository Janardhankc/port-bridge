export type SourceKind = 'external-drive' | 'mobile-transfer' | 'folder-drop';

export type FileCategory =
  | 'folder'
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'text'
  | 'code'
  | 'archive'
  | 'document'
  | 'other';

export type ViewMode = 'list' | 'grid';
export type SortField = 'name' | 'size' | 'modified' | 'kind';
export type SortDirection = 'asc' | 'desc';
export type FilterCategory =
  | 'all'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'archive';

export type ActiveSection = 'browser' | 'transfers' | 'macos-setup';

export interface FileEntry {
  id: string;
  name: string;
  /** Path relative to the root of the mounted source, e.g. "DCIM/100APPLE/IMG_001.JPG" */
  path: string;
  isDirectory: boolean;
  size: number;
  lastModified: number;
  mimeType: string;
  category: FileCategory;
  extension: string;
  /** Real File object for dropped/imported files or resolved files */
  file?: File;
  /** File System Access API handle when mounted via showDirectoryPicker */
  fileHandle?: FileSystemFileHandle;
  dirHandle?: FileSystemDirectoryHandle;
  /** Pre-populated children for dropped folders (non-handle mode) */
  children?: FileEntry[];
  sourceId: string;
}

export interface MountedSource {
  id: string;
  name: string;
  kind: SourceKind;
  mountedAt: number;
  writable: boolean;
  /** True when backed by a real FileSystemDirectoryHandle */
  hasDirectoryHandle: boolean;
  dirHandle?: FileSystemDirectoryHandle;
  /** Flat map of relative folder path -> FileEntry[] for imported/dropped sources */
  virtualEntries?: FileEntry[];
  totalFiles: number;
  totalBytes: number;
  description?: string;
}

export interface SavedVolumeRef {
  id: string;
  name: string;
  kind: SourceKind;
  lastOpenedAt: number;
  writable: boolean;
}

export interface UsbHardwareInfo {
  id: string;
  vendorId: number;
  productId: number;
  vendorHex: string;
  productHex: string;
  vendorGuess: string;
  manufacturerName: string;
  productName: string;
  serialNumber: string;
  usbVersion: string;
  deviceClassLabel: string;
  connected: boolean;
  detectedAt: number;
}

export interface TransferRecord {
  id: string;
  fileName: string;
  sourceName: string;
  destinationName: string;
  size: number;
  bytesTransferred: number;
  status: 'queued' | 'copying' | 'completed' | 'failed';
  startedAt: number;
  completedAt?: number;
  speedBytesPerSec?: number;
  error?: string;
  method: 'direct-write' | 'browser-download';
}

export interface NoticeMessage {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  text: string;
}
