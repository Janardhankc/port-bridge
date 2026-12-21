import {
  ArrowLeft,
  ArrowUpDown,
  Download,
  Eye,
  FolderOpen,
  FolderPlus,
  Grid,
  HardDrive,
  List,
  RefreshCw,
  Send,
  Smartphone,
  Trash2,
  Upload,
  Usb,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  FileEntry,
  FilterCategory,
  MountedSource,
  SortDirection,
  SortField,
  ViewMode,
} from '../types';
import { resolveActualFile } from '../utils/driveEngine';
import {
  formatBytes,
  formatDate,
  getKindLabel,
} from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

const HERO_IMAGE = '/src/assets/images/usb_drive_studio_1797851305585.jpg';

const FILTER_OPTIONS: { id: FilterCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'image', label: 'Photos' },
  { id: 'video', label: 'Videos' },
  { id: 'audio', label: 'Audio' },
  { id: 'document', label: 'Documents' },
  { id: 'archive', label: 'Archives' },
];

interface GridThumbnailProps {
  entry: FileEntry;
}

function GridThumbnail({ entry }: GridThumbnailProps) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);

  useEffect(() => {
    if (entry.category !== 'image' || entry.size > 12 * 1024 * 1024) return;
    let active = true;
    let url: string | null = null;
    resolveActualFile(entry)
      .then((file) => {
        if (!active) return;
        url = URL.createObjectURL(file);
        setThumbUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [entry]);

  if (thumbUrl) {
    return (
      <img
        src={thumbUrl}
        alt={entry.name}
        loading="lazy"
        className="w-full h-full object-cover rounded-md"
      />
    );
  }
  return <FileTypeIcon category={entry.category} extension={entry.extension} size={32} />;
}

interface WelcomeViewProps {
  onMountDrive: () => void;
  onImportMobile: () => void;
  onScanUsb: () => void;
  onOpenMacOsSetup: () => void;
  directoryPickerSupported: boolean;
  webUsbSupported: boolean;
}

export function WelcomeView({
  onMountDrive,
  onImportMobile,
  onScanUsb,
  onOpenMacOsSetup,
  directoryPickerSupported,
  webUsbSupported,
}: WelcomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-10 sm:py-12">
      <div className="mx-auto max-w-4xl">
        {/* Main split hero card */}
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch rounded-2xl border border-[#E2E6EC] dark:border-[#262B36] bg-white dark:bg-[#171A21] overflow-hidden">
          <div className="md:col-span-6 p-7 sm:p-9 flex flex-col justify-between gap-6">
            <div>
              <h2 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#111827] dark:text-[#F3F4F6] text-balance">
                Connect drives and open transferred files
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                Mount USB pen drives, SD cards, or external SSDs from macOS <span className="font-mono text-[13px] text-[#111827] dark:text-slate-200">/Volumes</span>, or drop phone transfers straight into this window to browse, preview, and copy files.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={onMountDrive}
                className="w-full h-11 px-4 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] active:bg-[#0055AB] text-white text-[14px] font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <HardDrive size={16} />
                <span>{directoryPickerSupported ? 'Open External Drive Folder' : 'Import Drive Folder'}</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={onImportMobile}
                  className="h-10 px-3.5 rounded-lg border border-[#E2E6EC] dark:border-[#2D3340] bg-white dark:bg-[#1C2029] hover:bg-[#F5F6F8] dark:hover:bg-[#232833] text-[#111827] dark:text-[#F3F4F6] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Smartphone size={15} />
                  <span>Mobile Files</span>
                </button>
                <button
                  onClick={onScanUsb}
                  className="h-10 px-3.5 rounded-lg border border-[#E2E6EC] dark:border-[#2D3340] bg-white dark:bg-[#1C2029] hover:bg-[#F5F6F8] dark:hover:bg-[#232833] text-[#111827] dark:text-[#F3F4F6] text-[13px] font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Usb size={15} />
                  <span>Scan USB</span>
                </button>
              </div>
            </div>
          </div>

          <div className="md:col-span-6 relative min-h-[220px] bg-[#E8ECF1] dark:bg-[#1E222B]">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Anodized aluminum USB-C flash drive connected alongside a graphite smartphone"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover md:absolute md:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-4">
                  <HardDrive size={40} strokeWidth={1.5} />
                  <Smartphone size={40} strokeWidth={1.5} />
                </div>
                <span className="text-[13px]">External storage and mobile bridge</span>
              </div>
            )}
          </div>
        </div>

        {/* Quiet 3-column capability strip below hero */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 px-1">
          <div className="pt-4 border-t border-[#E2E6EC] dark:border-[#262B36]">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
              <FolderOpen size={16} className="text-[#0071E3] dark:text-[#4DA3FF]" />
              <span>USB Drives &amp; SD Cards</span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              {directoryPickerSupported
                ? 'Choose any mounted pen drive or external SSD with full folder reading and direct file writing.'
                : 'Drag a drive folder onto this window or click Import to inspect every file locally.'}
            </p>
          </div>

          <div className="pt-4 border-t border-[#E2E6EC] dark:border-[#262B36]">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
              <Upload size={16} className="text-[#0071E3] dark:text-[#4DA3FF]" />
              <span>Drop to Open Instantly</span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              Drag photos, videos, PDFs, audio, CSVs, or code files transferred from iPhone or Android anywhere on this screen.
            </p>
          </div>

          <div className="pt-4 border-t border-[#E2E6EC] dark:border-[#262B36]">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
              <Usb size={16} className="text-[#0071E3] dark:text-[#4DA3FF]" />
              <span>Auto-Open on Plug-In</span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              {webUsbSupported
                ? 'Detects live USB plug events or '
                : 'Install the lightweight macOS watcher to launch automatically when a drive mounts. '}
              <button
                onClick={onOpenMacOsSetup}
                className="text-[#0071E3] dark:text-[#4DA3FF] font-medium hover:underline"
              >
                Get macOS watcher
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FileBrowserProps {
  source: MountedSource;
  currentPath: string[];
  entries: FileEntry[];
  loading: boolean;
  error: string | null;
  selectedIds: Set<string>;
  focusedEntryId: string | null;
  viewMode: ViewMode;
  filter: FilterCategory;
  sortField: SortField;
  sortDirection: SortDirection;
  canCopyToDrive: boolean;
  onViewModeChange: (mode: ViewMode) => void;
  onFilterChange: (filter: FilterCategory) => void;
  onSortChange: (field: SortField) => void;
  onToggleSelect: (id: string, multi: boolean) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onFocusEntry: (entry: FileEntry) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onNavigateUp: () => void;
  onRefresh: () => void;
  onCreateFolder: (name: string) => Promise<void>;
  onDeleteSelected: () => void;
  onDownloadSelected: () => void;
  onCopySelected: () => void;
  onQuickLookFocused: () => void;
  onImportMore: () => void;
}

export function FileBrowser({
  source,
  currentPath,
  entries,
  loading,
  error,
  selectedIds,
  focusedEntryId,
  viewMode,
  filter,
  sortField,
  sortDirection,
  canCopyToDrive,
  onViewModeChange,
  onFilterChange,
  onSortChange,
  onToggleSelect,
  onSelectAll,
  onClearSelection,
  onFocusEntry,
  onOpenEntry,
  onNavigateUp,
  onRefresh,
  onCreateFolder,
  onDeleteSelected,
  onDownloadSelected,
  onCopySelected,
  onQuickLookFocused,
  onImportMore,
}: FileBrowserProps) {
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const selectedCount = selectedIds.size;
  const allSelected = entries.length > 0 && selectedCount === entries.length;

  const submitNewFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      await onCreateFolder(newFolderName.trim());
      setNewFolderName('');
      setNewFolderOpen(false);
    } finally {
      setCreatingFolder(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-[#14171D]">
      {/* Workspace controls toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-2.5 border-b border-[#E2E6EC] dark:border-[#262B36] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {currentPath.length > 0 && (
            <button
              onClick={onNavigateUp}
              title="Up one folder"
              aria-label="Go to parent folder"
              className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#E2E6EC] dark:border-[#262B36] text-slate-600 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors shrink-0"
            >
              <ArrowLeft size={14} />
            </button>
          )}

          {/* Interactive segmented filter tabs */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F1F3F6] dark:bg-[#1E222B] overflow-x-auto max-w-full">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onFilterChange(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#2A303C] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-[12px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap mr-1">
            {entries.length} {entries.length === 1 ? 'item' : 'items'}
            {source.writable ? ' · Writable' : ' · Read-only'}
          </span>

          {source.hasDirectoryHandle && source.writable && (
            <button
              onClick={() => setNewFolderOpen((o) => !o)}
              title="Create new folder"
              aria-label="Create new folder"
              className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#E2E6EC] dark:border-[#262B36] text-slate-600 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
            >
              <FolderPlus size={14} />
            </button>
          )}

          {!source.hasDirectoryHandle && (
            <button
              onClick={onImportMore}
              className="h-8 px-2.5 flex items-center gap-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#262B36] text-[12px] font-medium text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap"
            >
              <Upload size={13} />
              <span>Add Files</span>
            </button>
          )}

          {source.hasDirectoryHandle && (
            <button
              onClick={onRefresh}
              title="Refresh folder"
              aria-label="Refresh folder"
              className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#E2E6EC] dark:border-[#262B36] text-slate-600 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          )}

          <div className="flex items-center p-0.5 rounded-lg bg-[#F1F3F6] dark:bg-[#1E222B]">
            <button
              onClick={() => onViewModeChange('list')}
              title="List view"
              aria-label="List view"
              className={`h-7 w-7 flex items-center justify-center rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#2A303C] text-[#111827] dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <List size={14} />
            </button>
            <button
              onClick={() => onViewModeChange('grid')}
              title="Icon grid view"
              aria-label="Icon grid view"
              className={`h-7 w-7 flex items-center justify-center rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#2A303C] text-[#111827] dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Grid size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Inline New Folder input row */}
      {newFolderOpen && (
        <form
          onSubmit={submitNewFolder}
          className="flex items-center gap-2 px-4 sm:px-5 py-2.5 bg-[#F8FAFC] dark:bg-[#191D25] border-b border-[#E2E6EC] dark:border-[#262B36]"
        >
          <FolderPlus size={15} className="text-[#0071E3] shrink-0" />
          <input
            type="text"
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="New folder name"
            className="flex-1 max-w-xs h-8 px-2.5 rounded-md border border-[#D1D5DB] dark:border-[#323946] bg-white dark:bg-[#111318] text-[13px] text-[#111827] dark:text-[#F3F4F6] focus:border-[#0071E3] focus:outline-none"
          />
          <button
            type="submit"
            disabled={creatingFolder || !newFolderName.trim()}
            className="h-8 px-3 rounded-md bg-[#0071E3] hover:bg-[#0062C4] disabled:opacity-50 text-white text-[12px] font-medium"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => {
              setNewFolderOpen(false);
              setNewFolderName('');
            }}
            className="h-8 px-2.5 rounded-md text-[12px] text-slate-600 dark:text-slate-400 hover:text-[#111827] dark:hover:text-white"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Contextual selection bar */}
      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2 bg-[#0071E3]/[0.07] dark:bg-[#0071E3]/15 border-b border-[#0071E3]/20 text-[13px]">
          <div className="flex items-center gap-3">
            <span className="font-medium text-[#005BB5] dark:text-[#66B2FF] tabular-nums">
              {selectedCount} selected
            </span>
            <button
              onClick={onClearSelection}
              className="text-[12px] text-slate-600 dark:text-slate-300 hover:underline"
            >
              Clear
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {selectedCount === 1 && (
              <button
                onClick={onQuickLookFocused}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-white dark:bg-[#1E222B] border border-[#E2E6EC] dark:border-[#2E3442] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F5F6F8] dark:hover:bg-[#272C38]"
              >
                <Eye size={13} />
                <span>Quick Look</span>
              </button>
            )}
            {canCopyToDrive && (
              <button
                onClick={onCopySelected}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-white dark:bg-[#1E222B] border border-[#E2E6EC] dark:border-[#2E3442] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F5F6F8] dark:hover:bg-[#272C38]"
              >
                <Send size={13} />
                <span>Copy to Drive</span>
              </button>
            )}
            <button
              onClick={onDownloadSelected}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-white dark:bg-[#1E222B] border border-[#E2E6EC] dark:border-[#2E3442] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F5F6F8] dark:hover:bg-[#272C38]"
            >
              <Download size={13} />
              <span>Save Copy</span>
            </button>
            {source.hasDirectoryHandle && source.writable && (
              <button
                onClick={onDeleteSelected}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-white dark:bg-[#1E222B] border border-red-200 dark:border-red-900/60 text-[12px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main listing viewport */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="divide-y divide-[#EEF0F4] dark:divide-[#1F232C] px-4 sm:px-5 py-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 h-10 animate-pulse">
                <div className="h-4 w-4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="ml-auto h-3.5 w-20 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <p className="text-[14px] font-medium text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={onRefresh}
              className="mt-3 h-8 px-3.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-black/5 dark:hover:bg-white/10"
            >
              Try Again
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
            <FolderOpen size={36} className="text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-[14px] font-medium text-[#111827] dark:text-[#F3F4F6]">
              No matching items in this folder
            </p>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
              Adjust your search or category filter, or drop new files into the window.
            </p>
          </div>
        ) : viewMode === 'list' ? (
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#14171D]/95 backdrop-blur border-b border-[#E2E6EC] dark:border-[#262B36] text-[12px] font-medium text-slate-500 dark:text-slate-400 select-none">
              <tr>
                <th className="w-10 pl-4 sm:pl-5 py-2">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={allSelected ? onClearSelection : onSelectAll}
                    aria-label="Select all items"
                    className="h-3.5 w-3.5 rounded accent-[#0071E3] cursor-pointer"
                  />
                </th>
                <th className="py-2 pr-3">
                  <button
                    onClick={() => onSortChange('name')}
                    className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white transition-colors"
                  >
                    <span>Name</span>
                    {sortField === 'name' && (
                      <ArrowUpDown size={11} className={sortDirection === 'desc' ? 'rotate-180' : ''} />
                    )}
                  </button>
                </th>
                <th className="hidden md:table-cell py-2 px-3 w-40">
                  <button
                    onClick={() => onSortChange('modified')}
                    className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white transition-colors"
                  >
                    <span>Date Modified</span>
                    {sortField === 'modified' && (
                      <ArrowUpDown size={11} className={sortDirection === 'desc' ? 'rotate-180' : ''} />
                    )}
                  </button>
                </th>
                <th className="hidden sm:table-cell py-2 px-3 w-36">
                  <button
                    onClick={() => onSortChange('kind')}
                    className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white transition-colors"
                  >
                    <span>Kind</span>
                    {sortField === 'kind' && (
                      <ArrowUpDown size={11} className={sortDirection === 'desc' ? 'rotate-180' : ''} />
                    )}
                  </button>
                </th>
                <th className="py-2 pl-3 pr-4 sm:pr-5 text-right w-28">
                  <button
                    onClick={() => onSortChange('size')}
                    className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-white transition-colors ml-auto"
                  >
                    <span>Size</span>
                    {sortField === 'size' && (
                      <ArrowUpDown size={11} className={sortDirection === 'desc' ? 'rotate-180' : ''} />
                    )}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F2F5] dark:divide-[#1D212A] text-[13px]">
              {entries.map((entry) => {
                const isSelected = selectedIds.has(entry.id);
                const isFocused = focusedEntryId === entry.id;
                return (
                  <tr
                    key={entry.id}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey) {
                        onToggleSelect(entry.id, true);
                      } else {
                        onFocusEntry(entry);
                      }
                    }}
                    onDoubleClick={() => onOpenEntry(entry)}
                    className={`h-10 transition-colors cursor-default select-none ${
                      isFocused || isSelected
                        ? 'bg-[#0071E3]/[0.08] dark:bg-[#0071E3]/20'
                        : 'hover:bg-[#F5F7FA] dark:hover:bg-[#1B1F27]'
                    }`}
                  >
                    <td
                      className="pl-4 sm:pl-5 py-1.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(entry.id, true);
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        aria-label={`Select ${entry.name}`}
                        className="h-3.5 w-3.5 rounded accent-[#0071E3] cursor-pointer"
                      />
                    </td>
                    <td className="py-1.5 pr-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileTypeIcon category={entry.category} extension={entry.extension} size={17} />
                        <span className="truncate font-medium text-[#111827] dark:text-[#F3F4F6] max-w-[340px] lg:max-w-[440px]">
                          {entry.name}
                        </span>
                      </div>
                    </td>
                    <td className="hidden md:table-cell py-1.5 px-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {entry.isDirectory ? '—' : formatDate(entry.lastModified)}
                    </td>
                    <td className="hidden sm:table-cell py-1.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap truncate max-w-[144px]">
                      {getKindLabel(entry.category, entry.extension)}
                    </td>
                    <td className="py-1.5 pl-3 pr-4 sm:pr-5 text-right font-mono text-[12px] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {entry.isDirectory ? '—' : formatBytes(entry.size)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {entries.map((entry) => {
              const isSelected = selectedIds.has(entry.id);
              const isFocused = focusedEntryId === entry.id;
              return (
                <div
                  key={entry.id}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey) {
                      onToggleSelect(entry.id, true);
                    } else {
                      onFocusEntry(entry);
                    }
                  }}
                  onDoubleClick={() => onOpenEntry(entry)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onOpenEntry(entry);
                  }}
                  className={`group relative flex flex-col rounded-xl p-2.5 border transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                    isFocused || isSelected
                      ? 'border-[#0071E3]/60 bg-[#0071E3]/[0.07] dark:bg-[#0071E3]/15'
                      : 'border-transparent hover:border-[#E2E6EC] dark:hover:border-[#2A303C] hover:bg-[#F5F7FA] dark:hover:bg-[#1B1F27]'
                  }`}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(entry.id, true);
                    }}
                    aria-label={`Select ${entry.name}`}
                    className={`absolute top-2 left-2 z-10 p-0.5 rounded bg-white/85 dark:bg-[#14171D]/85 transition-opacity ${
                      isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="h-3.5 w-3.5 rounded accent-[#0071E3] block pointer-events-none"
                    />
                  </button>

                  <div className="aspect-[4/3] w-full rounded-lg bg-[#F5F6F8] dark:bg-[#1C2029] flex items-center justify-center overflow-hidden mb-2">
                    <GridThumbnail entry={entry} />
                  </div>
                  <div className="text-[12.5px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate text-center">
                    {entry.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums text-center mt-0.5 truncate">
                    {entry.isDirectory ? 'Folder' : formatBytes(entry.size)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
