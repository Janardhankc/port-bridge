import { ArrowLeftRight, CheckCircle2, Trash2, XCircle } from 'lucide-react';
import type { TransferRecord } from '../types';
import { formatBytes, formatDateTime } from '../utils/format';

interface TransferQueueViewProps {
  records: TransferRecord[];
  onClearHistory: () => void;
  onBackToBrowser: () => void;
}

export function TransferQueueView({
  records,
  onClearHistory,
  onBackToBrowser,
}: TransferQueueViewProps) {
  const totalCompletedBytes = records
    .filter((r) => r.status === 'completed')
    .reduce((sum, r) => sum + r.size, 0);

  return (
    <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2E6EC] dark:border-[#262B36]">
          <div>
            <h2 className="text-[22px] font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
              Transfer Queue
            </h2>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
              {records.length === 0
                ? 'No file copies logged yet'
                : `${records.length} ${records.length === 1 ? 'record' : 'records'} · ${formatBytes(totalCompletedBytes)} transferred`}
            </p>
          </div>
          {records.length > 0 && (
            <button
              onClick={onClearHistory}
              className="h-8 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] inline-flex items-center gap-1.5"
            >
              <Trash2 size={13} />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <ArrowLeftRight size={36} className="text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-[14px] font-medium text-[#111827] dark:text-[#F3F4F6]">
              No active or recent transfers
            </p>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400 max-w-sm">
              When you copy files between a USB pen drive and a mobile transfer batch, live progress and speed appear here.
            </p>
            <button
              onClick={onBackToBrowser}
              className="mt-4 h-9 px-4 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white text-[13px] font-medium"
            >
              Browse Drives
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF0F4] dark:divide-[#20242E]">
            {records.map((rec) => {
              const pct = rec.size > 0 ? Math.min(100, Math.round((rec.bytesTransferred / rec.size) * 100)) : rec.status === 'completed' ? 100 : 0;
              return (
                <div key={rec.id} className="py-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                        {rec.fileName}
                      </div>
                      <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
                        {rec.sourceName} → {rec.destinationName} · {formatBytes(rec.size)} · {formatDateTime(rec.startedAt)}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5 text-[12px] font-medium tabular-nums">
                      {rec.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 size={14} />
                          <span>Completed</span>
                        </span>
                      ) : rec.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                          <XCircle size={14} />
                          <span>Failed</span>
                        </span>
                      ) : (
                        <span className="text-[#0071E3] dark:text-[#4DA3FF] font-mono">
                          {pct}%
                          {rec.speedBytesPerSec ? ` · ${formatBytes(rec.speedBytesPerSec)}/s` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {(rec.status === 'copying' || rec.status === 'queued') && (
                    <div className="h-1.5 w-full rounded-full bg-[#EEF0F4] dark:bg-[#232833] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0071E3] transition-all duration-150"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}

                  {rec.error && (
                    <p className="text-[12px] text-red-600 dark:text-red-400">{rec.error}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
