import {
  ChevronRight,
  FolderPlus,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ActiveSection, MountedSource, UsbHardwareInfo } from '../types';

interface TopBarProps {
  activeSection: ActiveSection;
  activeSource: MountedSource | null;
  selectedUsb: UsbHardwareInfo | null;
  currentPath: string[];
  searchQuery: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSearchChange: (q: string) => void;
  onNavigateBreadcrumb: (index: number) => void;
  onOpenMobileSidebar: () => void;
  onMountDrive: () => void;
}

export function TopBar({
  activeSection,
  activeSource,
  selectedUsb,
  currentPath,
  searchQuery,
  theme,
  onToggleTheme,
  onSearchChange,
  onNavigateBreadcrumb,
  onOpenMobileSidebar,
  onMountDrive,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const titleLabel =
    activeSection === 'transfers'
      ? 'Transfer Queue'
      : activeSection === 'macos-setup'
      ? 'macOS Auto-Open'
      : selectedUsb
      ? selectedUsb.productName
      : activeSource
      ? activeSource.name
      : 'External Drives & Transfers';

  return (
    <header className="flex h-14 items-center justify-between gap-4 px-4 sm:px-5 border-b border-[#E2E6EC] dark:border-[#262B36] bg-white/95 dark:bg-[#14171D]/95 backdrop-blur shrink-0">
      {/* Left: Mobile menu + single-line breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation sidebar"
          className="lg:hidden p-2 -ml-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10"
        >
          <Menu size={18} />
        </button>

        {activeSection === 'browser' && activeSource && !selectedUsb ? (
          <nav aria-label="Path" className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar">
            <button
              onClick={() => onNavigateBreadcrumb(-1)}
              className={`text-[14px] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] rounded px-1 py-0.5 ${
                currentPath.length === 0
                  ? 'font-semibold text-[#111827] dark:text-[#F3F4F6]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              {activeSource.name}
            </button>
            {currentPath.map((seg, idx) => {
              const isLast = idx === currentPath.length - 1;
              return (
                <div key={`${seg}-${idx}`} className="flex items-center gap-1 shrink-0">
                  <ChevronRight size={14} className="text-slate-400 shrink-0" />
                  <button
                    onClick={() => onNavigateBreadcrumb(idx)}
                    className={`text-[14px] whitespace-nowrap max-w-[180px] truncate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] rounded px-1 py-0.5 ${
                      isLast
                        ? 'font-semibold text-[#111827] dark:text-[#F3F4F6]'
                        : 'text-slate-500 dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    {seg}
                  </button>
                </div>
              );
            })}
          </nav>
        ) : (
          <h1 className="text-[14px] sm:text-[15px] font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6] truncate">
            {titleLabel}
          </h1>
        )}
      </div>

      {/* Right: Search + Theme + Primary Action */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {activeSection === 'browser' && activeSource && !selectedUsb && (
          <div className="relative hidden md:block w-52 lg:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search files (⌘K)"
              aria-label="Search files"
              className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#F1F3F6] dark:bg-[#1E222B] text-[13px] text-[#111827] dark:text-[#F3F4F6] placeholder:text-slate-400 border border-transparent focus:border-[#0071E3] focus:bg-white dark:focus:bg-[#181B22] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={13} />
              </button>
            )}
          </div>
        )}

        <button
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          onClick={onMountDrive}
          className="flex h-8 items-center gap-1.5 rounded-lg bg-[#0071E3] hover:bg-[#0062C4] active:bg-[#0055AB] text-white px-3.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#14171D]"
        >
          <FolderPlus size={14} />
          <span>Connect Drive</span>
        </button>
      </div>
    </header>
  );
}
