import {
  File,
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
} from 'lucide-react';
import type { FileCategory } from '../types';

interface FileTypeIconProps {
  category: FileCategory;
  extension?: string;
  size?: number;
  className?: string;
}

export function FileTypeIcon({ category, extension = '', size = 18, className = '' }: FileTypeIconProps) {
  const ext = extension.toLowerCase();

  if (category === 'folder') {
    return (
      <Folder
        size={size}
        className={`text-[#0071E3] dark:text-[#4DA3FF] fill-[#0071E3]/15 dark:fill-[#4DA3FF]/15 shrink-0 ${className}`}
      />
    );
  }
  if (category === 'image') {
    return <FileImage size={size} className={`text-rose-600 dark:text-rose-400 shrink-0 ${className}`} />;
  }
  if (category === 'video') {
    return <FileVideo size={size} className={`text-violet-600 dark:text-violet-400 shrink-0 ${className}`} />;
  }
  if (category === 'audio') {
    return <FileAudio size={size} className={`text-amber-600 dark:text-amber-400 shrink-0 ${className}`} />;
  }
  if (category === 'pdf') {
    return <FileText size={size} className={`text-red-600 dark:text-red-400 shrink-0 ${className}`} />;
  }
  if (category === 'code') {
    return <FileCode2 size={size} className={`text-emerald-600 dark:text-emerald-400 shrink-0 ${className}`} />;
  }
  if (ext === 'csv' || ext === 'tsv' || ext === 'xls' || ext === 'xlsx' || ext === 'numbers') {
    return <FileSpreadsheet size={size} className={`text-teal-600 dark:text-teal-400 shrink-0 ${className}`} />;
  }
  if (category === 'archive') {
    return <FileArchive size={size} className={`text-slate-600 dark:text-slate-300 shrink-0 ${className}`} />;
  }
  if (category === 'text' || category === 'document') {
    return <FileText size={size} className={`text-sky-600 dark:text-sky-400 shrink-0 ${className}`} />;
  }
  return <File size={size} className={`text-slate-500 dark:text-slate-400 shrink-0 ${className}`} />;
}
