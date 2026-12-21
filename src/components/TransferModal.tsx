import { FolderPlus, HardDrive, X } from 'lucide-react';
import { useState } from 'react';
import type { FileEntry, MountedSource } from '../types';
import { formatBytes } from '../utils/format';

interface TransferModalProps {
  files: FileEntry[];
  writableTargets: MountedSource[];
  onClose: () => void;
  onConfirmCopy: (destinationSourceId: string, subFolder: string) => void;
  onMountNewDestination: () => void;
}

export function TransferModal({
  files,
  writableTargets,
  onClose,
  onConfirmCopy,
  onMountNewDestination,
}: TransferModalProps) {
  const [selectedDestId, setSelectedDestId] = useState<string>(writableTargets[0]?.id || '');
  const [subFolder, setSubFolder] = useState('');

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-white dark:bg-[#171A21] border border-[#E2E6EC] dark:border-[#2A303C] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
              Copy to External Drive
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
              {files.length} {files.length === 1 ? 'file' : 'files'} · {formatBytes(totalBytes)}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close copy dialog"
            className="p-1.5 rounded-md text-slate-400 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {writableTargets.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#D1D5DB] dark:border-[#323946] p-5 text-center">
              <p className="text-[13px] text-slate-600 dark:text-slate-400">
                Mount a writable USB drive or folder to copy these files directly.
              </p>
              <button
                onClick={onMountNewDestination}
                className="mt-3 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white text-[12px] font-medium"
              >
                <FolderPlus size={14} />
                <span>Mount Destination Drive</span>
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Destination Volume
                </label>
                <div className="space-y-1.5">
                  {writableTargets.map((target) => {
                    const active = selectedDestId === target.id;
                    return (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => setSelectedDestId(target.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-[#0071E3] bg-[#0071E3]/[0.06] dark:bg-[#0071E3]/15'
                            : 'border-[#E2E6EC] dark:border-[#2A303C] hover:bg-black/[0.02] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <HardDrive
                          size={16}
                          className={active ? 'text-[#0071E3] dark:text-[#4DA3FF]' : 'text-slate-400'}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                            {target.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {target.totalFiles} files · Writable
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="dest-subfolder"
                  className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Optional Subfolder Name
                </label>
                <input
                  id="dest-subfolder"
                  type="text"
                  value={subFolder}
                  onChange={(e) => setSubFolder(e.target.value)}
                  placeholder="e.g. Phone Transfers Dec 2026"
                  className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] dark:border-[#323946] bg-white dark:bg-[#111318] text-[13px] text-[#111827] dark:text-[#F3F4F6] focus:border-[#0071E3] focus:outline-none"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="h-9 px-3.5 rounded-lg text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
          >
            Cancel
          </button>
          {writableTargets.length > 0 && (
            <button
              onClick={() => onConfirmCopy(selectedDestId, subFolder.trim())}
              disabled={!selectedDestId}
              className="h-9 px-4 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] disabled:opacity-50 text-white text-[13px] font-medium transition-colors"
            >
              Start Copy
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
