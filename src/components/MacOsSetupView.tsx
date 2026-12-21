import { Check, Copy, Download, Laptop, Terminal } from 'lucide-react';
import { useState } from 'react';
import {
  buildLauncherCommand,
  buildLaunchAgentPlist,
  buildOneLineInstaller,
  buildWatcherScript,
  downloadTextFile,
} from '../utils/macosScripts';

interface MacOsSetupViewProps {
  directoryPickerSupported: boolean;
  webUsbSupported: boolean;
}

export function MacOsSetupView({
  directoryPickerSupported,
  webUsbSupported,
}: MacOsSetupViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://portbridge.local';

  const installerCmd = buildOneLineInstaller(appUrl);
  const watcherScript = buildWatcherScript(appUrl);
  const plistXml = buildLaunchAgentPlist('~');
  const launcherCmd = buildLauncherCommand(appUrl);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Header */}
        <div className="pb-5 border-b border-[#E2E6EC] dark:border-[#262B36]">
          <div className="flex items-center gap-2.5 text-[#111827] dark:text-[#F3F4F6]">
            <Laptop size={22} className="text-[#0071E3] dark:text-[#4DA3FF]" />
            <h2 className="text-[22px] font-semibold tracking-tight">
              Open Automatically on macOS
            </h2>
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
            Web browsers cannot silently launch themselves before a window is open. Install this lightweight macOS <span className="font-mono text-[13px] text-[#111827] dark:text-slate-200">LaunchAgent</span> so plugging in a USB pen drive or saving a mobile transfer to <span className="font-mono text-[13px] text-[#111827] dark:text-slate-200">~/Downloads/MobileTransfers</span> automatically opens PortBridge as a dedicated desktop window.
          </p>
        </div>

        {/* Browser capability readout */}
        <section>
          <h3 className="text-[13px] font-semibold text-[#111827] dark:text-[#F3F4F6] mb-2">
            Current Browser Support
          </h3>
          <dl className="divide-y divide-[#EEF0F4] dark:divide-[#232732] border-t border-b border-[#E2E6EC] dark:border-[#262B36] text-[13px]">
            <div className="flex items-center justify-between py-2.5 gap-4">
              <dt className="text-slate-600 dark:text-slate-400">Direct USB / Folder Mounting</dt>
              <dd className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                {directoryPickerSupported ? 'Supported' : 'Use Chrome / Edge / Arc (or Drag & Drop)'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5 gap-4">
              <dt className="text-slate-600 dark:text-slate-400">Live WebUSB Plug-In Detection</dt>
              <dd className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                {webUsbSupported ? 'Supported' : 'Available in Chrome / Edge / Arc'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5 gap-4">
              <dt className="text-slate-600 dark:text-slate-400">Drag &amp; Drop + File Previews</dt>
              <dd className="font-medium text-[#111827] dark:text-[#F3F4F6]">Supported</dd>
            </div>
          </dl>
        </section>

        {/* Quick 1-command install */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F4F6] flex items-center gap-2">
              <Terminal size={16} className="text-slate-500" />
              <span>One-Step Terminal Install</span>
            </h3>
            <button
              onClick={() => handleCopy('installer', installerCmd)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            >
              {copiedId === 'installer' ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedId === 'installer' ? 'Copied' : 'Copy Command'}</span>
            </button>
          </div>
          <p className="text-[13px] text-slate-600 dark:text-slate-400">
            Open Terminal on your Mac and paste this command. It installs the native macOS watcher using <span className="font-mono text-[12.5px]">launchd</span> with zero background CPU polling.
          </p>
          <pre className="rounded-xl bg-[#0F131A] text-slate-200 p-4 text-[12px] leading-relaxed font-mono overflow-x-auto max-h-60">
            {installerCmd}
          </pre>
        </section>

        {/* Individual downloadable scripts */}
        <section className="space-y-3">
          <h3 className="text-[15px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Download Individual macOS Files
          </h3>
          <div className="divide-y divide-[#E2E6EC] dark:divide-[#262B36] border-t border-b border-[#E2E6EC] dark:border-[#262B36]">
            <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-medium font-mono text-[#111827] dark:text-[#F3F4F6]">
                  Open PortBridge.command
                </div>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Double-click launcher that opens PortBridge as a clean standalone macOS app window.
                </p>
              </div>
              <button
                onClick={() => downloadTextFile('Open PortBridge.command', launcherCmd, 'application/x-sh')}
                className="h-8 px-3 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
              >
                <Download size={13} />
                <span>Download</span>
              </button>
            </div>

            <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-medium font-mono text-[#111827] dark:text-[#F3F4F6]">
                  portbridge-watcher.sh
                </div>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Shell script comparing <span className="font-mono text-[12px]">/Volumes</span> snapshots and sending a macOS notification when a new drive appears.
                </p>
              </div>
              <button
                onClick={() => downloadTextFile('portbridge-watcher.sh', watcherScript, 'application/x-sh')}
                className="h-8 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] inline-flex items-center gap-1.5"
              >
                <Download size={13} />
                <span>Download</span>
              </button>
            </div>

            <div className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-medium font-mono text-[#111827] dark:text-[#F3F4F6]">
                  com.portbridge.watcher.plist
                </div>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  macOS <span className="font-mono text-[12px]">LaunchAgent</span> definition watching <span className="font-mono text-[12px]">/Volumes</span> and <span className="font-mono text-[12px]">~/Downloads/MobileTransfers</span>.
                </p>
              </div>
              <button
                onClick={() => downloadTextFile('com.portbridge.watcher.plist', plistXml, 'application/xml')}
                className="h-8 px-3 rounded-lg border border-[#E2E6EC] dark:border-[#2A303C] text-[12px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] inline-flex items-center gap-1.5"
              >
                <Download size={13} />
                <span>Download</span>
              </button>
            </div>
          </div>
        </section>

        {/* Uninstall note */}
        <section className="space-y-2 pb-4">
          <h3 className="text-[13px] font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Remove Watcher Anytime
          </h3>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-[#F5F6F8] dark:bg-[#1B1F27] px-3.5 py-2.5">
            <code className="text-[12px] font-mono text-[#1F2937] dark:text-slate-300 overflow-x-auto">
              launchctl unload ~/Library/LaunchAgents/com.portbridge.watcher.plist &amp;&amp; rm -f ~/.local/bin/portbridge-watcher.sh ~/Library/LaunchAgents/com.portbridge.watcher.plist
            </code>
            <button
              onClick={() =>
                handleCopy(
                  'uninstall',
                  'launchctl unload ~/Library/LaunchAgents/com.portbridge.watcher.plist && rm -f ~/.local/bin/portbridge-watcher.sh ~/Library/LaunchAgents/com.portbridge.watcher.plist'
                )
              }
              aria-label="Copy uninstall command"
              className="p-1.5 rounded text-slate-500 hover:text-[#111827] dark:hover:text-white shrink-0"
            >
              {copiedId === 'uninstall' ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
