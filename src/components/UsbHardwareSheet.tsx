import { FolderOpen, RefreshCw, Usb } from 'lucide-react';
import type { UsbHardwareInfo } from '../types';
import { formatDateTime } from '../utils/format';

interface UsbHardwareSheetProps {
  device: UsbHardwareInfo;
  onMountDrive: () => void;
  onScanAgain: () => void;
}

export function UsbHardwareSheet({
  device,
  onMountDrive,
  onScanAgain,
}: UsbHardwareSheetProps) {
  return (
    <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E2E6EC] dark:border-[#262B36]">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1F3F6] dark:bg-[#1E222B] text-[#0071E3] dark:text-[#4DA3FF] shrink-0">
              <Usb size={24} />
            </div>
            <div>
              <h2 className="text-[22px] font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
                {device.productName}
              </h2>
              <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
                {device.manufacturerName} · {device.connected ? 'Connected' : 'Disconnected'} · {device.usbVersion}
              </p>
            </div>
          </div>

          <button
            onClick={onMountDrive}
            className="h-9 px-4 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <FolderOpen size={15} />
            <span>Open Drive Folder</span>
          </button>
        </div>

        <p className="mt-5 text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
          Hardware metadata read directly from WebUSB. For USB flash drives, SD cards, and external SSDs, click <strong className="font-medium text-[#111827] dark:text-slate-200">Open Drive Folder</strong> to mount its volume from macOS <span className="font-mono text-[13px]">/Volumes</span> and browse every file inside PortBridge.
        </p>

        <dl className="mt-6 divide-y divide-[#E2E6EC] dark:divide-[#262B36] border-t border-b border-[#E2E6EC] dark:border-[#262B36] text-[13.5px]">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Vendor</dt>
            <dd className="text-[#111827] dark:text-[#F3F4F6] text-right">
              {device.vendorGuess} <span className="font-mono text-[12px] text-slate-500">({device.vendorHex})</span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Product ID</dt>
            <dd className="font-mono text-[13px] text-[#111827] dark:text-[#F3F4F6] tabular-nums">
              {device.productHex}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Device Class</dt>
            <dd className="text-[#111827] dark:text-[#F3F4F6] text-right">{device.deviceClassLabel}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Serial Number</dt>
            <dd className="font-mono text-[13px] text-[#111827] dark:text-[#F3F4F6]">{device.serialNumber}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Detected</dt>
            <dd className="text-[#111827] dark:text-[#F3F4F6] tabular-nums">{formatDateTime(device.detectedAt)}</dd>
          </div>
        </dl>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={onScanAgain}
            className="h-9 px-3.5 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[13px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-black/[0.03] dark:hover:bg-white/[0.05] inline-flex items-center gap-2 transition-colors"
          >
            <RefreshCw size={14} />
            <span>Scan Another Device</span>
          </button>
        </div>
      </div>
    </div>
  );
}
