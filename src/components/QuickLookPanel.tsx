import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  Send,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FileEntry } from '../types';
import { resolveActualFile } from '../utils/driveEngine';
import {
  formatBytes,
  formatDateTime,
  getKindLabel,
  parseCsvRows,
} from '../utils/format';
import { FileTypeIcon } from './FileTypeIcon';

interface QuickLookPanelProps {
  entry: FileEntry;
  mode: 'inspector' | 'modal';
  canCopyToDrive: boolean;
  onClose: () => void;
  onToggleModal: () => void;
  onDownload: (entry: FileEntry) => void;
  onCopyToDrive: (entry: FileEntry) => void;
  onPrev?: () => void;
  onNext?: () => void;
}

const MAX_TEXT_PREVIEW_BYTES = 512 * 1024; // 512 KB safe inline preview cap

export function QuickLookPanel({
  entry,
  mode,
  canCopyToDrive,
  onClose,
  onToggleModal,
  onDownload,
  onCopyToDrive,
  onPrev,
  onNext,
}: QuickLookPanelProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textTruncated, setTextTruncated] = useState(false);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);

  const isCsv = entry.extension === 'csv' || entry.extension === 'tsv';

  useEffect(() => {
    let active = true;
    let urlToRevoke: string | null = null;

    setObjectUrl(null);
    setTextContent(null);
    setTextTruncated(false);
    setImageDims(null);
    setError(null);
    setZoomed(false);
    setCopied(false);

    if (entry.isDirectory) return;

    const loadPreview = async () => {
      setLoading(true);
      try {
        const file = await resolveActualFile(entry);
        if (!active) return;

        if (
          entry.category === 'image' ||
          entry.category === 'video' ||
          entry.category === 'audio' ||
          entry.category === 'pdf'
        ) {
          urlToRevoke = URL.createObjectURL(file);
          setObjectUrl(urlToRevoke);
        } else if (entry.category === 'text' || entry.category === 'code') {
          const slice = file.size > MAX_TEXT_PREVIEW_BYTES ? file.slice(0, MAX_TEXT_PREVIEW_BYTES) : file;
          const raw = await slice.text();
          if (!active) return;
          setTextContent(raw);
          setTextTruncated(file.size > MAX_TEXT_PREVIEW_BYTES);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to preview this file.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPreview();

    return () => {
      active = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [entry]);

  useEffect(() => {
    if (mode !== 'modal') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && onPrev) onPrev();
      else if (e.key === 'ArrowRight' && onNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onClose, onPrev, onNext]);

  const csvRows = useMemo(() => {
    if (!isCsv || !textContent) return [];
    return parseCsvRows(textContent, 80);
  }, [isCsv, textContent]);

  const handleCopyText = async () => {
    if (!textContent) return;
    try {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const lineCount = textContent ? textContent.split(/\r\n|\r|\n/).length : 0;

  const previewStage = (
    <div
      className={`relative flex items-center justify-center overflow-auto bg-[#F5F6F8] dark:bg-[#0E1015] rounded-lg border border-[#E2E6EC] dark:border-[#262B36] ${
        mode === 'modal' ? 'flex-1 min-h-[340px] max-h-[68vh] p-4' : 'min-h-[210px] max-h-[320px] p-3'
      }`}
    >
      {entry.isDirectory ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <FileTypeIcon category="folder" size={48} />
          <p className="text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6]">{entry.name}</p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">Double-click folder to open contents</p>
        </div>
      ) : loading ? (
        <div className="flex flex-col items-center gap-2 py-10">
          <div className="h-5 w-5 rounded-full border-2 border-[#0071E3] border-t-transparent animate-spin" />
          <span className="text-[12px] text-slate-500 dark:text-slate-400">Loading preview…</span>
        </div>
      ) : error ? (
        <div className="p-4 text-center text-[13px] text-red-600 dark:text-red-400">{error}</div>
      ) : entry.category === 'image' && objectUrl ? (
        <div className="flex items-center justify-center w-full h-full overflow-auto">
          <img
            src={objectUrl}
            alt={entry.name}
            onLoad={(e) => {
              const img = e.currentTarget;
              setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
            }}
            onClick={() => setZoomed((z) => !z)}
            className={`rounded transition-transform duration-200 cursor-zoom-in ${
              zoomed
                ? 'max-w-none w-[160%] cursor-zoom-out'
                : mode === 'modal'
                ? 'max-h-[62vh] max-w-full object-contain'
                : 'max-h-[280px] max-w-full object-contain'
            }`}
          />
        </div>
      ) : entry.category === 'video' && objectUrl ? (
        <video
          src={objectUrl}
          controls
          playsInline
          className={`w-full rounded bg-black ${mode === 'modal' ? 'max-h-[62vh]' : 'max-h-[260px]'}`}
        />
      ) : entry.category === 'audio' && objectUrl ? (
        <div className="w-full px-3 py-8 flex flex-col items-center gap-5">
          <FileTypeIcon category="audio" size={44} />
          <div className="text-center max-w-xs">
            <p className="text-[14px] font-medium text-[#111827] dark:text-[#F3F4F6] truncate">{entry.name}</p>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {formatBytes(entry.size)}
            </p>
          </div>
          <audio src={objectUrl} controls className="w-full max-w-md" />
        </div>
      ) : entry.category === 'pdf' && objectUrl ? (
        <iframe
          src={objectUrl}
          title={entry.name}
          className={`w-full rounded bg-white ${mode === 'modal' ? 'h-[62vh]' : 'h-[280px]'}`}
        />
      ) : (entry.category === 'text' || entry.category === 'code') && textContent !== null ? (
        <div className="w-full self-start">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E2E6EC] dark:border-[#262B36] text-[12px] text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              {lineCount} lines{textTruncated ? ' (first 512 KB shown)' : ''}
            </span>
            <button
              onClick={handleCopyText}
              className="flex items-center gap-1 text-[#0071E3] dark:text-[#4DA3FF] hover:underline font-medium"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          {isCsv && csvRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px] font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[#E2E6EC] dark:border-[#262B36] text-slate-600 dark:text-slate-300">
                    {csvRows[0].map((cell, idx) => (
                      <th key={idx} className="py-1.5 pr-3 font-semibold whitespace-nowrap">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvRows.slice(1).map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="border-b border-[#EEF0F4] dark:border-[#1E222B] text-slate-700 dark:text-slate-300"
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-1 pr-3 whitespace-nowrap max-w-[200px] truncate">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="text-[12px] leading-relaxed font-mono text-[#1F2937] dark:text-slate-200 whitespace-pre-wrap break-words">
              {textContent}
            </pre>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2.5 py-8 text-center">
          <FileTypeIcon category={entry.category} extension={entry.extension} size={44} />
          <p className="text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] max-w-[220px] truncate">
            {entry.name}
          </p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            No inline preview for {entry.extension ? `.${entry.extension}` : 'this file type'}.
          </p>
          <button
            onClick={() => onDownload(entry)}
            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white px-3.5 py-1.5 text-[12px] font-medium transition-colors"
          >
            <Download size={13} />
            <span>Save Copy</span>
          </button>
        </div>
      )}
    </div>
  );

  const metaSection = (
    <dl className="divide-y divide-[#EEF0F4] dark:divide-[#232732] text-[13px]">
      <div className="flex items-center justify-between gap-4 py-2">
        <dt className="text-slate-500 dark:text-slate-400 shrink-0">Kind</dt>
        <dd className="text-[#111827] dark:text-[#F3F4F6] text-right truncate">
          {getKindLabel(entry.category, entry.extension)}
        </dd>
      </div>
      {!entry.isDirectory && (
        <div className="flex items-center justify-between gap-4 py-2">
          <dt className="text-slate-500 dark:text-slate-400 shrink-0">Size</dt>
          <dd className="text-[#111827] dark:text-[#F3F4F6] font-mono tabular-nums text-right">
            {formatBytes(entry.size)}
          </dd>
        </div>
      )}
      {imageDims && (
        <div className="flex items-center justify-between gap-4 py-2">
          <dt className="text-slate-500 dark:text-slate-400 shrink-0">Dimensions</dt>
          <dd className="text-[#111827] dark:text-[#F3F4F6] font-mono tabular-nums text-right">
            {imageDims.w} × {imageDims.h} px
          </dd>
        </div>
      )}
      <div className="flex items-center justify-between gap-4 py-2">
        <dt className="text-slate-500 dark:text-slate-400 shrink-0">Modified</dt>
        <dd className="text-[#111827] dark:text-[#F3F4F6] tabular-nums text-right">
          {formatDateTime(entry.lastModified)}
        </dd>
      </div>
      <div className="flex items-start justify-between gap-4 py-2">
        <dt className="text-slate-500 dark:text-slate-400 shrink-0">Path</dt>
        <dd className="text-[#111827] dark:text-[#F3F4F6] font-mono text-[12px] text-right break-all">
          /{entry.path}
        </dd>
      </div>
    </dl>
  );

  const toolbarActions = (
    <div className="flex items-center gap-1 shrink-0">
      {entry.category === 'image' && objectUrl && (
        <button
          onClick={() => setZoomed((z) => !z)}
          title={zoomed ? 'Fit to view' : 'Zoom in'}
          aria-label={zoomed ? 'Fit to view' : 'Zoom in'}
          className="p-1.5 rounded-md text-slate-500 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          {zoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
        </button>
      )}
      <button
        onClick={onToggleModal}
        title={mode === 'modal' ? 'Dock to inspector' : 'Expand Quick Look (Space)'}
        aria-label={mode === 'modal' ? 'Dock to inspector' : 'Expand Quick Look'}
        className="p-1.5 rounded-md text-slate-500 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
      >
        {mode === 'modal' ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
      </button>
      <button
        onClick={onClose}
        title="Close preview"
        aria-label="Close preview"
        className="p-1.5 rounded-md text-slate-500 hover:text-[#111827] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
      >
        <X size={15} />
      </button>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 sm:p-6"
        onClick={onClose}
      >
        <div
          className="w-full max-w-4xl max-h-[90vh] flex flex-col gap-4 rounded-xl bg-white dark:bg-[#171A21] border border-[#E2E6EC] dark:border-[#2A303C] p-5 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal header */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileTypeIcon category={entry.category} extension={entry.extension} size={20} />
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
                  {entry.name}
                </h2>
                <p className="text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {getKindLabel(entry.category, entry.extension)}
                  {!entry.isDirectory && ` · ${formatBytes(entry.size)}`}
                  {imageDims && ` · ${imageDims.w}×${imageDims.h}`}
                </p>
              </div>
            </div>
            {toolbarActions}
          </div>

          {previewStage}

          {/* Modal footer controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5">
              <button
                onClick={onPrev}
                disabled={!onPrev}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ArrowLeft size={13} />
                <span>Previous</span>
              </button>
              <button
                onClick={onNext}
                disabled={!onNext}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <span>Next</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {!entry.isDirectory && (
              <div className="flex items-center gap-2">
                {canCopyToDrive && (
                  <button
                    onClick={() => onCopyToDrive(entry)}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors"
                  >
                    <Send size={13} />
                    <span>Copy to Drive</span>
                  </button>
                )}
                <button
                  onClick={() => onDownload(entry)}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white text-[12px] font-medium transition-colors"
                >
                  <Download size={13} />
                  <span>Save Copy</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <aside className="hidden xl:flex w-[340px] shrink-0 flex-col border-l border-[#E2E6EC] dark:border-[#262B36] bg-white dark:bg-[#14171D] overflow-y-auto">
      <div className="p-4 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileTypeIcon category={entry.category} extension={entry.extension} size={18} />
            <h2 className="text-[14px] font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
              {entry.name}
            </h2>
          </div>
          {toolbarActions}
        </div>

        {previewStage}

        {!entry.isDirectory && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onDownload(entry)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white text-[13px] font-medium transition-colors whitespace-nowrap"
            >
              <Download size={14} />
              <span>Save Copy</span>
            </button>
            {canCopyToDrive && (
              <button
                onClick={() => onCopyToDrive(entry)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[#1F2937] dark:text-slate-200 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] text-[13px] font-medium transition-colors whitespace-nowrap"
              >
                <Send size={14} />
                <span>Copy to Drive</span>
              </button>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#262B36]">
          <h3 className="text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-1">
            Information
          </h3>
          {metaSection}
        </div>
      </div>
    </aside>
  );
}
