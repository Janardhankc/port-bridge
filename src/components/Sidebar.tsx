import {
  ArrowLeftRight,
  FolderOpen,
  HardDrive,
  History,
  Laptop,
  Plus,
  Smartphone,
  Trash2,
  Usb,
  X,
} from 'lucide-react';
import type {
  ActiveSection,
  MountedSource,
  SavedVolumeRef,
  UsbHardwareInfo,
} from '../types';
import { formatBytes } from '../utils/format';

interface SidebarProps {
  sources: MountedSource[];
  activeSourceId: string | null;
  activeSection: ActiveSection;
  savedVolumes: SavedVolumeRef[];
  usbDevices: UsbHardwareInfo[];
  selectedUsbId: string | null;
  activeTransferCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectSource: (sourceId: string) => void;
  onEjectSource: (sourceId: string) => void;
  onReopenSaved: (volume: SavedVolumeRef) => void;
  onRemoveSaved: (id: string) => void;
  onSelectUsb: (deviceId: string) => void;
  onScanUsb: () => void;
  onMountDrive: () => void;
  onImportMobile: () => void;
  onNavigateSection: (section: ActiveSection) => void;
  onGoHome: () => void;
}

export function Sidebar({
  sources,
  activeSourceId,
  activeSection,
  savedVolumes,
  usbDevices,
  selectedUsbId,
  activeTransferCount,
  mobileOpen,
  onCloseMobile,
  onSelectSource,
  onEjectSource,
  onReopenSaved,
  onRemoveSaved,
  onSelectUsb,
  onScanUsb,
  onMountDrive,
  onImportMobile,
  onNavigateSection,
  onGoHome,
}: SidebarProps) {
  const drives = sources.filter((s) => s.kind === 'external-drive' || s.kind === 'folder-drop');
  const mobileBatches = sources.filter((s) => s.kind === 'mobile-transfer');

  const content = (
    <div className="flex h-full flex-col bg-[#F1F3F6] dark:bg-[#171A21] border-r border-[#E2E6EC] dark:border-[#262B36] select-none">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-[#E2E6EC] dark:border-[#262B36] shrink-0">
        <button
          onClick={() => {
            onGoHome();
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] rounded-md"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111827] text-white dark:bg-[#0071E3]">
            <HardDrive size={15} strokeWidth={2.2} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
            PortBridge
          </span>
        </button>
        <button
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X size={18} />
        </button>
      </div>

      {/* Scrollable sidebar sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* External Drives */}
        <section>
          <div className="flex items-center justify-between px-2 mb-1.5">
            <h2 className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              Locations
            </h2>
            <button
              onClick={() => {
                onMountDrive();
                onCloseMobile();
              }}
              title="Mount external drive or folder"
              aria-label="Mount external drive or folder"
              className="p-1 rounded text-slate-500 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
          {drives.length === 0 ? (
            <button
              onClick={() => {
                onMountDrive();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-slate-600 dark:text-slate-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors text-left"
            >
              <FolderOpen size={15} className="shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="truncate">Open drive folder</span>
            </button>
          ) : (
            <ul className="space-y-0.5">
              {drives.map((drive) => {
                const isActive = activeSection === 'browser' && activeSourceId === drive.id && !selectedUsbId;
                return (
                  <li key={drive.id} className="group relative flex items-center">
                    <button
                      onClick={() => {
                        onSelectSource(drive.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 pl-2.5 pr-8 py-2 rounded-lg text-[13px] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                        isActive
                          ? 'bg-[#0071E3] text-white font-medium'
                          : 'text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <HardDrive size={15} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate leading-tight">{drive.name}</div>
                        <div
                          className={`text-[11px] leading-tight mt-0.5 tabular-nums truncate ${
                            isActive ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {drive.totalFiles} files · {formatBytes(drive.totalBytes)}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEjectSource(drive.id);
                      }}
                      title={`Unmount ${drive.name}`}
                      aria-label={`Unmount ${drive.name}`}
                      className={`absolute right-1.5 p-1 rounded transition-opacity focus-visible:opacity-100 ${
                        isActive
                          ? 'text-white/80 hover:text-white hover:bg-white/15 opacity-80 group-hover:opacity-100'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <X size={13} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Mobile Transfers */}
        <section>
          <div className="flex items-center justify-between px-2 mb-1.5">
            <h2 className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              Mobile Transfers
            </h2>
            <button
              onClick={() => {
                onImportMobile();
                onCloseMobile();
              }}
              title="Import files from phone or AirDrop"
              aria-label="Import mobile transfer files"
              className="p-1 rounded text-slate-500 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
          {mobileBatches.length === 0 ? (
            <button
              onClick={() => {
                onImportMobile();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-slate-600 dark:text-slate-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors text-left"
            >
              <Smartphone size={15} className="shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="truncate">Import phone files</span>
            </button>
          ) : (
            <ul className="space-y-0.5">
              {mobileBatches.map((batch) => {
                const isActive = activeSection === 'browser' && activeSourceId === batch.id && !selectedUsbId;
                return (
                  <li key={batch.id} className="group relative flex items-center">
                    <button
                      onClick={() => {
                        onSelectSource(batch.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 pl-2.5 pr-8 py-2 rounded-lg text-[13px] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                        isActive
                          ? 'bg-[#0071E3] text-white font-medium'
                          : 'text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <Smartphone size={15} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate leading-tight">{batch.name}</div>
                        <div
                          className={`text-[11px] leading-tight mt-0.5 tabular-nums truncate ${
                            isActive ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {batch.totalFiles} files · {formatBytes(batch.totalBytes)}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEjectSource(batch.id);
                      }}
                      title={`Remove ${batch.name}`}
                      aria-label={`Remove ${batch.name}`}
                      className={`absolute right-1.5 p-1 rounded transition-opacity focus-visible:opacity-100 ${
                        isActive
                          ? 'text-white/80 hover:text-white hover:bg-white/15 opacity-80 group-hover:opacity-100'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <X size={13} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Detected USB Hardware */}
        <section>
          <div className="flex items-center justify-between px-2 mb-1.5">
            <h2 className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              USB Devices
            </h2>
            <button
              onClick={() => {
                onScanUsb();
                onCloseMobile();
              }}
              title="Scan connected USB hardware"
              aria-label="Scan connected USB hardware"
              className="p-1 rounded text-slate-500 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>
          {usbDevices.length === 0 ? (
            <button
              onClick={() => {
                onScanUsb();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-slate-600 dark:text-slate-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors text-left"
            >
              <Usb size={15} className="shrink-0 text-slate-400 dark:text-slate-500" />
              <span className="truncate">Detect USB device</span>
            </button>
          ) : (
            <ul className="space-y-0.5">
              {usbDevices.map((dev) => {
                const isActive = activeSection === 'browser' && selectedUsbId === dev.id;
                return (
                  <li key={dev.id}>
                    <button
                      onClick={() => {
                        onSelectUsb(dev.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                        isActive
                          ? 'bg-[#0071E3] text-white font-medium'
                          : 'text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <Usb size={15} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate leading-tight">{dev.productName}</div>
                        <div
                          className={`text-[11px] leading-tight mt-0.5 truncate ${
                            isActive ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {dev.vendorGuess} · {dev.connected ? 'Plugged in' : 'Unplugged'}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Recent Saved Volumes */}
        {savedVolumes.length > 0 && (
          <section>
            <h2 className="px-2 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              Recent Volumes
            </h2>
            <ul className="space-y-0.5">
              {savedVolumes.map((vol) => (
                <li key={vol.id} className="group relative flex items-center">
                  <button
                    onClick={() => {
                      onReopenSaved(vol);
                      onCloseMobile();
                    }}
                    className="w-full flex items-center gap-2.5 pl-2.5 pr-8 py-1.5 rounded-lg text-[13px] text-slate-600 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors text-left"
                  >
                    <History size={14} className="shrink-0 text-slate-400" />
                    <span className="truncate">{vol.name}</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveSaved(vol.id);
                    }}
                    title="Forget recent volume"
                    aria-label={`Forget ${vol.name}`}
                    className="absolute right-1.5 p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Workspace Views */}
        <section className="pt-3 border-t border-[#E2E6EC] dark:border-[#262B36]">
          <h2 className="px-2 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Tools
          </h2>
          <ul className="space-y-0.5">
            <li>
              <button
                onClick={() => {
                  onNavigateSection('transfers');
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                  activeSection === 'transfers'
                    ? 'bg-[#0071E3] text-white font-medium'
                    : 'text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ArrowLeftRight size={15} className="shrink-0" />
                  <span className="truncate">Transfer Queue</span>
                </span>
                {activeTransferCount > 0 && (
                  <span
                    className={`text-[12px] font-mono tabular-nums ${
                      activeSection === 'transfers' ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {activeTransferCount}
                  </span>
                )}
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onNavigateSection('macos-setup');
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] ${
                  activeSection === 'macos-setup'
                    ? 'bg-[#0071E3] text-white font-medium'
                    : 'text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]'
                }`}
              >
                <Laptop size={15} className="shrink-0" />
                <span className="truncate">macOS Auto-Open</span>
              </button>
            </li>
          </ul>
        </section>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 h-full">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}
