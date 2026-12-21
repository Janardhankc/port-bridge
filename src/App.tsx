import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Info,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileBrowser, WelcomeView } from './components/FileBrowser';
import { MacOsSetupView } from './components/MacOsSetupView';
import { QuickLookPanel } from './components/QuickLookPanel';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { TransferModal } from './components/TransferModal';
import { TransferQueueView } from './components/TransferQueueView';
import { UsbHardwareSheet } from './components/UsbHardwareSheet';
import type {
  ActiveSection,
  FileEntry,
  FilterCategory,
  MountedSource,
  NoticeMessage,
  SavedVolumeRef,
  SortDirection,
  SortField,
  TransferRecord,
  UsbHardwareInfo,
  ViewMode,
} from './types';
import {
  buildSourceFromFiles,
  copyFileToDirectory,
  createSubFolder,
  deleteHandleEntry,
  getPairedUsbDevices,
  isDirectoryPickerSupported,
  isWebUsbSupported,
  listVirtualDirectory,
  openExternalDirectory,
  promptUsbDeviceScan,
  readDroppedDataTransfer,
  readHandleDirectory,
  reopenSavedHandle,
  resolveActualFile,
  subscribeUsbEvents,
  triggerBrowserDownload,
} from './utils/driveEngine';
import { matchesFilter } from './utils/format';
import {
  listSavedVolumes,
  loadDirectoryHandle,
  loadSavedTheme,
  loadTransferHistory,
  persistTheme,
  removeSavedVolume,
  saveDirectoryHandle,
  saveTransferHistory,
} from './utils/handleStore';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = loadSavedTheme();
    if (saved) return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [sources, setSources] = useState<MountedSource[]>([]);
  const [activeSourceId, setActiveSourceId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<ActiveSection>('browser');
  const [savedVolumes, setSavedVolumes] = useState<SavedVolumeRef[]>([]);
  const [usbDevices, setUsbDevices] = useState<UsbHardwareInfo[]>([]);
  const [selectedUsbId, setSelectedUsbId] = useState<string | null>(null);

  const [currentPath, setCurrentPath] = useState<string[]>([]);
  const [rawEntries, setRawEntries] = useState<FileEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [entriesError, setEntriesError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<FilterCategory>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [focusedEntryId, setFocusedEntryId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'closed' | 'inspector' | 'modal'>('closed');

  const [transfers, setTransfers] = useState<TransferRecord[]>(() => loadTransferHistory());
  const [transferModalFiles, setTransferModalFiles] = useState<FileEntry[] | null>(null);
  const [confirmDeleteEntries, setConfirmDeleteEntries] = useState<FileEntry[] | null>(null);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [detectedVolumeParam, setDetectedVolumeParam] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeMessage | null>(null);

  const mobileFileInputRef = useRef<HTMLInputElement>(null);
  const folderFallbackInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  const directoryPickerSupported = useMemo(() => isDirectoryPickerSupported(), []);
  const webUsbSupported = useMemo(() => isWebUsbSupported(), []);

  const showNotice = useCallback((tone: NoticeMessage['tone'], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setNotice({ id, tone, text });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice((curr) => (curr?.id === notice.id ? null : curr)), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  // Apply theme class to root element
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    persistTheme(theme);
  }, [theme]);

  // Persist transfer history
  useEffect(() => {
    saveTransferHistory(transfers);
  }, [transfers]);

  // Load saved directory handles & detect ?detected= param from macOS watcher
  useEffect(() => {
    listSavedVolumes().then(setSavedVolumes).catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const detected = params.get('detected');
    if (detected) {
      setDetectedVolumeParam(detected);
      // Clean URL without reloading
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  // Load already-paired WebUSB devices and subscribe to live plug/unplug events
  useEffect(() => {
    getPairedUsbDevices().then((devs) => {
      if (devs.length > 0) setUsbDevices(devs);
    });

    const unsub = subscribeUsbEvents(
      (dev) => {
        setUsbDevices((prev) => {
          const exists = prev.some((d) => d.id === dev.id);
          return exists
            ? prev.map((d) => (d.id === dev.id ? { ...dev, connected: true } : d))
            : [dev, ...prev];
        });
        showNotice('info', `USB device connected: ${dev.productName}`);
      },
      (dev) => {
        setUsbDevices((prev) =>
          prev.map((d) => (d.id === dev.id ? { ...d, connected: false } : d))
        );
        showNotice('warning', `USB device disconnected: ${dev.productName}`);
      }
    );
    return unsub;
  }, [showNotice]);

  const activeSource = useMemo(
    () => sources.find((s) => s.id === activeSourceId) || null,
    [sources, activeSourceId]
  );

  const selectedUsb = useMemo(
    () => usbDevices.find((d) => d.id === selectedUsbId) || null,
    [usbDevices, selectedUsbId]
  );

  const writableTargets = useMemo(
    () => sources.filter((s) => s.hasDirectoryHandle && s.writable && s.dirHandle),
    [sources]
  );

  // Load directory contents whenever active source or path changes
  const refreshDirectory = useCallback(async () => {
    if (!activeSource) {
      setRawEntries([]);
      setEntriesError(null);
      return;
    }

    setLoadingEntries(true);
    setEntriesError(null);

    try {
      if (activeSource.hasDirectoryHandle && activeSource.dirHandle) {
        const list = await readHandleDirectory(activeSource.id, activeSource.dirHandle, currentPath);
        setRawEntries(list);
      } else if (activeSource.virtualEntries) {
        const list = listVirtualDirectory(activeSource.virtualEntries, currentPath);
        setRawEntries(list);
      } else {
        setRawEntries([]);
      }
    } catch (err) {
      setEntriesError(err instanceof Error ? err.message : 'Unable to read this folder.');
      setRawEntries([]);
    } finally {
      setLoadingEntries(false);
    }
  }, [activeSource, currentPath]);

  useEffect(() => {
    void refreshDirectory();
  }, [refreshDirectory]);

  // Reset selections when switching folders or sources
  useEffect(() => {
    setSelectedIds(new Set());
    setFocusedEntryId(null);
    if (previewMode === 'modal') setPreviewMode('closed');
  }, [activeSourceId, currentPath]);

  // Filter & sort visible entries
  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = rawEntries.filter((item) => {
      if (!matchesFilter(item.category, filter)) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });

    const dirMult = sortDirection === 'asc' ? 1 : -1;
    return filtered.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      switch (sortField) {
        case 'size':
          return (a.size - b.size) * dirMult;
        case 'modified':
          return (a.lastModified - b.lastModified) * dirMult;
        case 'kind':
          return (a.extension.localeCompare(b.extension) || a.name.localeCompare(b.name)) * dirMult;
        default:
          return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }) * dirMult;
      }
    });
  }, [rawEntries, filter, searchQuery, sortField, sortDirection]);

  const focusedEntry = useMemo(
    () => visibleEntries.find((e) => e.id === focusedEntryId) || null,
    [visibleEntries, focusedEntryId]
  );

  const selectedEntries = useMemo(
    () => visibleEntries.filter((e) => selectedIds.has(e.id)),
    [visibleEntries, selectedIds]
  );

  // Spacebar toggles Quick Look modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isTyping || activeSection !== 'browser' || !activeSource || selectedUsb) return;

      if (e.code === 'Space' && focusedEntry && !confirmDeleteEntries && !transferModalFiles) {
        e.preventDefault();
        setPreviewMode((prev) => (prev === 'modal' ? 'inspector' : 'modal'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection, activeSource, selectedUsb, focusedEntry, confirmDeleteEntries, transferModalFiles]);

  // Mount external drive folder via real File System Access API (or fallback input)
  const handleMountDrive = useCallback(async () => {
    if (!directoryPickerSupported) {
      folderFallbackInputRef.current?.click();
      return;
    }
    try {
      const source = await openExternalDirectory('external-drive');
      if (!source) return;
      setSources((prev) => [source, ...prev]);
      setActiveSourceId(source.id);
      setSelectedUsbId(null);
      setActiveSection('browser');
      setCurrentPath([]);
      setDetectedVolumeParam(null);
      setPreviewMode('closed');
      if (source.dirHandle) {
        await saveDirectoryHandle(source.id, source.name, source.kind, source.writable, source.dirHandle);
        setSavedVolumes(await listSavedVolumes());
      }
      showNotice('success', `Mounted "${source.name}" (${source.totalFiles} files)`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to open drive folder.');
    }
  }, [directoryPickerSupported, showNotice]);

  // Trigger mobile files picker
  const handleImportMobile = useCallback(() => {
    mobileFileInputRef.current?.click();
  }, []);

  const handleMobileFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const batchName =
      files.length === 1
        ? 'Mobile File'
        : `Mobile Transfer (${files.length})`;

    const newSource = buildSourceFromFiles(files, batchName, 'mobile-transfer');
    setSources((prev) => [newSource, ...prev]);
    setActiveSourceId(newSource.id);
    setSelectedUsbId(null);
    setActiveSection('browser');
    setCurrentPath([]);
    setPreviewMode('closed');
    showNotice('success', `Opened ${newSource.totalFiles} mobile ${newSource.totalFiles === 1 ? 'file' : 'files'}`);
    e.target.value = '';
  };

  const handleFallbackFolderSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const first = files[0] as File & { webkitRelativePath?: string };
    const rootName = first.webkitRelativePath?.split('/')[0] || 'External Folder';
    const newSource = buildSourceFromFiles(files, rootName, 'external-drive');
    setSources((prev) => [newSource, ...prev]);
    setActiveSourceId(newSource.id);
    setSelectedUsbId(null);
    setActiveSection('browser');
    setCurrentPath([]);
    setDetectedVolumeParam(null);
    showNotice('success', `Loaded "${rootName}" (${newSource.totalFiles} files)`);
    e.target.value = '';
  };

  const handleScanUsb = useCallback(async () => {
    if (!webUsbSupported) {
      showNotice(
        'info',
        'WebUSB is supported in Chrome, Edge, and Arc on macOS. You can still mount any USB drive with Connect Drive.'
      );
      return;
    }
    try {
      const info = await promptUsbDeviceScan();
      if (!info) return;
      setUsbDevices((prev) => {
        const exists = prev.some((d) => d.id === info.id);
        return exists ? prev.map((d) => (d.id === info.id ? info : d)) : [info, ...prev];
      });
      setSelectedUsbId(info.id);
      setActiveSection('browser');
      showNotice('success', `Detected ${info.productName}`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotFoundError') return;
      showNotice('error', err instanceof Error ? err.message : 'USB scan could not complete.');
    }
  }, [webUsbSupported, showNotice]);

  const handleReopenSaved = async (vol: SavedVolumeRef) => {
    const existing = sources.find((s) => s.id === vol.id);
    if (existing) {
      setActiveSourceId(existing.id);
      setSelectedUsbId(null);
      setActiveSection('browser');
      setCurrentPath([]);
      return;
    }
    const stored = await loadDirectoryHandle(vol.id);
    if (!stored) {
      showNotice('warning', `Could not locate saved handle for "${vol.name}".`);
      return;
    }
    try {
      const source = await reopenSavedHandle(stored.id, stored.name, stored.kind, stored.handle);
      setSources((prev) => [source, ...prev]);
      setActiveSourceId(source.id);
      setSelectedUsbId(null);
      setActiveSection('browser');
      setCurrentPath([]);
      showNotice('success', `Reconnected "${source.name}"`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Permission required to reopen volume.');
    }
  };

  const handleRemoveSaved = async (id: string) => {
    await removeSavedVolume(id);
    setSavedVolumes((prev) => prev.filter((v) => v.id !== id));
  };

  const handleEjectSource = (sourceId: string) => {
    setSources((prev) => {
      const remaining = prev.filter((s) => s.id !== sourceId);
      if (activeSourceId === sourceId) {
        setActiveSourceId(remaining[0]?.id || null);
        setCurrentPath([]);
        setPreviewMode('closed');
      }
      return remaining;
    });
    showNotice('info', 'Volume removed from PortBridge');
  };

  // Global drag and drop handling
  const onDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current += 1;
    if (e.dataTransfer?.types?.includes('Files')) {
      setIsDragging(true);
    }
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDragging(false);
    if (!e.dataTransfer) return;

    try {
      const { files, suggestedName, kind } = await readDroppedDataTransfer(e.dataTransfer);
      if (files.length === 0) return;

      const newSource = buildSourceFromFiles(files, suggestedName, kind);
      setSources((prev) => [newSource, ...prev]);
      setActiveSourceId(newSource.id);
      setSelectedUsbId(null);
      setActiveSection('browser');
      setCurrentPath([]);
      setPreviewMode('closed');
      showNotice('success', `Opened "${suggestedName}" (${newSource.totalFiles} files)`);
    } catch {
      showNotice('error', 'Unable to read dropped items.');
    }
  };

  // Browser navigation & actions
  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleToggleSelect = (id: string, multi: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(multi ? prev : []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setFocusedEntryId(id);
  };

  const handleFocusEntry = (entry: FileEntry) => {
    setFocusedEntryId(entry.id);
    if (!entry.isDirectory && previewMode === 'closed') {
      setPreviewMode('inspector');
    }
  };

  const handleOpenEntry = (entry: FileEntry) => {
    if (entry.isDirectory) {
      setCurrentPath((prev) => [...prev, entry.name]);
    } else {
      setFocusedEntryId(entry.id);
      setPreviewMode('modal');
    }
  };

  const handleDownloadEntry = async (entry: FileEntry) => {
    try {
      const file = await resolveActualFile(entry);
      triggerBrowserDownload(file);
      showNotice('success', `Saving "${entry.name}"`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Unable to download file.');
    }
  };

  const handleDownloadSelected = async () => {
    const fileItems = selectedEntries.filter((e) => !e.isDirectory);
    if (fileItems.length === 0) return;
    for (const item of fileItems) {
      await handleDownloadEntry(item);
    }
  };

  const handleCreateFolder = async (folderName: string) => {
    if (!activeSource?.dirHandle) return;
    try {
      await createSubFolder(activeSource.dirHandle, currentPath, folderName);
      await refreshDirectory();
      showNotice('success', `Created folder "${folderName}"`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Could not create folder.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteEntries || !activeSource?.dirHandle) return;
    try {
      for (const entry of confirmDeleteEntries) {
        await deleteHandleEntry(activeSource.dirHandle, currentPath, entry.name, entry.isDirectory);
      }
      setConfirmDeleteEntries(null);
      setSelectedIds(new Set());
      setFocusedEntryId(null);
      setPreviewMode('closed');
      await refreshDirectory();
      showNotice('success', `Deleted ${confirmDeleteEntries.length} item(s)`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Delete failed.');
      setConfirmDeleteEntries(null);
    }
  };

  const handleConfirmCopy = async (destinationSourceId: string, subFolder: string) => {
    const filesToCopy = (transferModalFiles || []).filter((f) => !f.isDirectory);
    const dest = sources.find((s) => s.id === destinationSourceId);
    setTransferModalFiles(null);

    if (!dest?.dirHandle || filesToCopy.length === 0) return;

    const subSegments = subFolder ? [subFolder.replace(/[/:]/g, '-')] : [];
    if (subSegments.length > 0) {
      try {
        await createSubFolder(dest.dirHandle, [], subSegments[0]);
      } catch {
        // Folder may already exist
      }
    }

    showNotice('info', `Copying ${filesToCopy.length} file(s) to "${dest.name}"…`);

    for (const entry of filesToCopy) {
      const recId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const initialRec: TransferRecord = {
        id: recId,
        fileName: entry.name,
        sourceName: activeSource?.name || 'Source',
        destinationName: subFolder ? `${dest.name}/${subFolder}` : dest.name,
        size: entry.size,
        bytesTransferred: 0,
        status: 'copying',
        startedAt: Date.now(),
        method: 'direct-write',
      };
      setTransfers((prev) => [initialRec, ...prev]);

      try {
        const file = await resolveActualFile(entry);
        await copyFileToDirectory(file, dest.dirHandle, subSegments, (written, total, speed) => {
          setTransfers((prev) =>
            prev.map((r) =>
              r.id === recId
                ? { ...r, bytesTransferred: written, size: total, speedBytesPerSec: speed }
                : r
            )
          );
        });
        setTransfers((prev) =>
          prev.map((r) =>
            r.id === recId
              ? { ...r, status: 'completed', bytesTransferred: r.size, completedAt: Date.now() }
              : r
          )
        );
      } catch (err) {
        setTransfers((prev) =>
          prev.map((r) =>
            r.id === recId
              ? {
                  ...r,
                  status: 'failed',
                  error: err instanceof Error ? err.message : 'Write failed',
                }
              : r
          )
        );
      }
    }

    showNotice('success', `Finished copying to "${dest.name}"`);
    if (activeSourceId === dest.id) {
      await refreshDirectory();
    }
  };

  // Prev / Next navigation inside Quick Look
  const focusedIdx = focusedEntry ? visibleEntries.findIndex((e) => e.id === focusedEntry.id) : -1;
  const handlePrevPreview =
    focusedIdx > 0
      ? () => setFocusedEntryId(visibleEntries[focusedIdx - 1].id)
      : undefined;
  const handleNextPreview =
    focusedIdx >= 0 && focusedIdx < visibleEntries.length - 1
      ? () => setFocusedEntryId(visibleEntries[focusedIdx + 1].id)
      : undefined;

  const activeTransferCount = transfers.filter((t) => t.status === 'copying' || t.status === 'queued').length;

  return (
    <div
      className="h-screen w-screen overflow-hidden flex bg-[#F5F6F8] dark:bg-[#111318] text-[#111827] dark:text-[#F3F4F6]"
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {/* Hidden native inputs for file / folder import fallback */}
      <input
        ref={mobileFileInputRef}
        type="file"
        multiple
        onChange={handleMobileFilesSelected}
        className="hidden"
      />
      <input
        ref={folderFallbackInputRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={handleFallbackFolderSelected}
        className="hidden"
      />

      <Sidebar
        sources={sources}
        activeSourceId={activeSourceId}
        activeSection={activeSection}
        savedVolumes={savedVolumes}
        usbDevices={usbDevices}
        selectedUsbId={selectedUsbId}
        activeTransferCount={activeTransferCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectSource={(id) => {
          setActiveSourceId(id);
          setSelectedUsbId(null);
          setActiveSection('browser');
          setCurrentPath([]);
        }}
        onEjectSource={handleEjectSource}
        onReopenSaved={handleReopenSaved}
        onRemoveSaved={handleRemoveSaved}
        onSelectUsb={(id) => {
          setSelectedUsbId(id);
          setActiveSection('browser');
        }}
        onScanUsb={handleScanUsb}
        onMountDrive={handleMountDrive}
        onImportMobile={handleImportMobile}
        onNavigateSection={(sec) => {
          setActiveSection(sec);
          if (sec !== 'browser') setPreviewMode('closed');
        }}
        onGoHome={() => {
          setActiveSection('browser');
          setSelectedUsbId(null);
          setActiveSourceId(null);
          setCurrentPath([]);
          setPreviewMode('closed');
        }}
      />

      {/* Right column: TopBar + Content + Optional Inspector */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <TopBar
          activeSection={activeSection}
          activeSource={activeSource}
          selectedUsb={selectedUsb}
          currentPath={currentPath}
          searchQuery={searchQuery}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onSearchChange={setSearchQuery}
          onNavigateBreadcrumb={(idx) => {
            if (idx === -1) setCurrentPath([]);
            else setCurrentPath((prev) => prev.slice(0, idx + 1));
          }}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onMountDrive={handleMountDrive}
        />

        {/* Banner when macOS LaunchAgent detected a newly connected drive */}
        {detectedVolumeParam && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-2.5 bg-[#0071E3]/[0.08] dark:bg-[#0071E3]/20 border-b border-[#0071E3]/20 text-[13px]">
            <div className="flex items-center gap-2 text-[#005BB5] dark:text-[#66B2FF]">
              <FolderOpen size={15} />
              <span>
                macOS detected external volume <strong className="font-semibold">{detectedVolumeParam}</strong>. Select it in the picker to browse files.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleMountDrive}
                className="h-7 px-3 rounded-md bg-[#0071E3] hover:bg-[#0062C4] text-white text-[12px] font-medium"
              >
                Open Volume
              </button>
              <button
                onClick={() => setDetectedVolumeParam(null)}
                aria-label="Dismiss detection banner"
                className="p-1 text-slate-500 hover:text-[#111827] dark:hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Quiet inline notification strip */}
        {notice && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2 border-b border-[#E2E6EC] dark:border-[#262B36] bg-white dark:bg-[#171A21] text-[13px]"
          >
            <span className="flex items-center gap-2 min-w-0">
              {notice.tone === 'success' ? (
                <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : notice.tone === 'error' ? (
                <AlertCircle size={15} className="text-red-600 dark:text-red-400 shrink-0" />
              ) : notice.tone === 'warning' ? (
                <AlertCircle size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <Info size={15} className="text-[#0071E3] dark:text-[#4DA3FF] shrink-0" />
              )}
              <span className="truncate text-[#1F2937] dark:text-slate-200">{notice.text}</span>
            </span>
            <button
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="p-1 text-slate-400 hover:text-[#111827] dark:hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Main Workspace Split */}
        <main className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
          {activeSection === 'transfers' ? (
            <TransferQueueView
              records={transfers}
              onClearHistory={() => setTransfers([])}
              onBackToBrowser={() => setActiveSection('browser')}
            />
          ) : activeSection === 'macos-setup' ? (
            <MacOsSetupView
              directoryPickerSupported={directoryPickerSupported}
              webUsbSupported={webUsbSupported}
            />
          ) : selectedUsb ? (
            <UsbHardwareSheet
              device={selectedUsb}
              onMountDrive={handleMountDrive}
              onScanAgain={handleScanUsb}
            />
          ) : !activeSource ? (
            <WelcomeView
              onMountDrive={handleMountDrive}
              onImportMobile={handleImportMobile}
              onScanUsb={handleScanUsb}
              onOpenMacOsSetup={() => setActiveSection('macos-setup')}
              directoryPickerSupported={directoryPickerSupported}
              webUsbSupported={webUsbSupported}
            />
          ) : (
            <>
              <FileBrowser
                source={activeSource}
                currentPath={currentPath}
                entries={visibleEntries}
                loading={loadingEntries}
                error={entriesError}
                selectedIds={selectedIds}
                focusedEntryId={focusedEntryId}
                viewMode={viewMode}
                filter={filter}
                sortField={sortField}
                sortDirection={sortDirection}
                canCopyToDrive={writableTargets.length > 0 || directoryPickerSupported}
                onViewModeChange={setViewMode}
                onFilterChange={setFilter}
                onSortChange={handleSortChange}
                onToggleSelect={handleToggleSelect}
                onSelectAll={() => setSelectedIds(new Set(visibleEntries.map((e) => e.id)))}
                onClearSelection={() => setSelectedIds(new Set())}
                onFocusEntry={handleFocusEntry}
                onOpenEntry={handleOpenEntry}
                onNavigateUp={() => setCurrentPath((prev) => prev.slice(0, -1))}
                onRefresh={() => void refreshDirectory()}
                onCreateFolder={handleCreateFolder}
                onDeleteSelected={() => setConfirmDeleteEntries(selectedEntries)}
                onDownloadSelected={() => void handleDownloadSelected()}
                onCopySelected={() => setTransferModalFiles(selectedEntries.filter((e) => !e.isDirectory))}
                onQuickLookFocused={() => {
                  if (selectedEntries.length === 1) {
                    setFocusedEntryId(selectedEntries[0].id);
                    setPreviewMode('modal');
                  }
                }}
                onImportMore={handleImportMobile}
              />

              {focusedEntry && previewMode === 'inspector' && (
                <QuickLookPanel
                  entry={focusedEntry}
                  mode="inspector"
                  canCopyToDrive={writableTargets.length > 0 || directoryPickerSupported}
                  onClose={() => setPreviewMode('closed')}
                  onToggleModal={() => setPreviewMode('modal')}
                  onDownload={(e) => void handleDownloadEntry(e)}
                  onCopyToDrive={(e) => setTransferModalFiles([e])}
                  onPrev={handlePrevPreview}
                  onNext={handleNextPreview}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Full Quick Look Modal */}
      {focusedEntry && previewMode === 'modal' && (
        <QuickLookPanel
          entry={focusedEntry}
          mode="modal"
          canCopyToDrive={writableTargets.length > 0 || directoryPickerSupported}
          onClose={() => setPreviewMode('inspector')}
          onToggleModal={() => setPreviewMode('inspector')}
          onDownload={(e) => void handleDownloadEntry(e)}
          onCopyToDrive={(e) => setTransferModalFiles([e])}
          onPrev={handlePrevPreview}
          onNext={handleNextPreview}
        />
      )}

      {/* Copy to Drive Modal */}
      {transferModalFiles && (
        <TransferModal
          files={transferModalFiles}
          writableTargets={writableTargets}
          onClose={() => setTransferModalFiles(null)}
          onConfirmCopy={(destId, sub) => void handleConfirmCopy(destId, sub)}
          onMountNewDestination={() => {
            void handleMountDrive();
          }}
        />
      )}

      {/* Delete confirmation modal (avoids window.confirm) */}
      {confirmDeleteEntries && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          onClick={() => setConfirmDeleteEntries(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#171A21] border border-[#E2E6EC] dark:border-[#2A303C] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 shrink-0">
                <Trash2 size={17} />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  Delete {confirmDeleteEntries.length} {confirmDeleteEntries.length === 1 ? 'item' : 'items'}?
                </h2>
                <p className="mt-1 text-[13px] text-slate-600 dark:text-slate-400">
                  This permanently removes the selected files from the connected volume and cannot be undone.
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setConfirmDeleteEntries(null)}
                className="h-9 px-3.5 rounded-lg text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleConfirmDelete()}
                className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-window drag & drop overlay */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0071E3]/12 dark:bg-[#0071E3]/20 backdrop-blur-[2px] p-6">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#0071E3] bg-white/95 dark:bg-[#171A21]/95 px-10 py-9 shadow-2xl text-center">
            <Upload size={34} className="text-[#0071E3] dark:text-[#4DA3FF]" />
            <p className="text-[16px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
              Drop drive folder or mobile files to open
            </p>
            <p className="text-[13px] text-slate-500 dark:text-slate-400">
              Everything opens locally inside PortBridge without uploading anywhere.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
