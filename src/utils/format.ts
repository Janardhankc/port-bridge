import type { FileCategory, FilterCategory } from '../types';

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif', 'heic', 'heif', 'tif', 'tiff']);
const VIDEO_EXTS = new Set(['mp4', 'mov', 'webm', 'm4v', 'mkv', 'avi', 'wmv', 'flv', '3gp']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'aiff', 'wma', 'opus']);
const PDF_EXTS = new Set(['pdf']);
const CODE_EXTS = new Set([
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py', 'rb', 'go', 'rs', 'swift', 'kt', 'java',
  'c', 'cpp', 'h', 'hpp', 'cs', 'php', 'sh', 'zsh', 'bash', 'json', 'yaml', 'yml', 'toml',
  'xml', 'html', 'css', 'scss', 'sql', 'graphql', 'plist', 'env', 'ini', 'cfg',
]);
const TEXT_EXTS = new Set(['txt', 'md', 'markdown', 'csv', 'tsv', 'log', 'rtf', 'srt', 'vtt']);
const ARCHIVE_EXTS = new Set(['zip', 'tar', 'gz', 'tgz', 'bz2', 'xz', '7z', 'rar', 'dmg', 'iso', 'pkg']);
const DOC_EXTS = new Set(['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'pages', 'numbers', 'key', 'odt', 'ods', 'odp']);

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx <= 0 || idx === filename.length - 1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function classifyFile(name: string, mimeType = '', isDirectory = false): FileCategory {
  if (isDirectory) return 'folder';
  const ext = getExtension(name);
  if (IMAGE_EXTS.has(ext) || mimeType.startsWith('image/')) return 'image';
  if (VIDEO_EXTS.has(ext) || mimeType.startsWith('video/')) return 'video';
  if (AUDIO_EXTS.has(ext) || mimeType.startsWith('audio/')) return 'audio';
  if (PDF_EXTS.has(ext) || mimeType === 'application/pdf') return 'pdf';
  if (CODE_EXTS.has(ext)) return 'code';
  if (TEXT_EXTS.has(ext) || mimeType.startsWith('text/')) return 'text';
  if (ARCHIVE_EXTS.has(ext)) return 'archive';
  if (DOC_EXTS.has(ext)) return 'document';
  return 'other';
}

export function matchesFilter(category: FileCategory, filter: FilterCategory): boolean {
  if (filter === 'all') return true;
  if (category === 'folder') return true;
  if (filter === 'document') {
    return category === 'document' || category === 'pdf' || category === 'text' || category === 'code';
  }
  return category === filter;
}

export function getKindLabel(category: FileCategory, ext: string): string {
  if (category === 'folder') return 'Folder';
  const upper = ext ? ext.toUpperCase() : '';
  switch (category) {
    case 'image':
      return upper ? `${upper} image` : 'Image';
    case 'video':
      return upper ? `${upper} video` : 'Video';
    case 'audio':
      return upper ? `${upper} audio` : 'Audio';
    case 'pdf':
      return 'PDF document';
    case 'code':
      return upper ? `${upper} source` : 'Source file';
    case 'text':
      return upper ? `${upper} text` : 'Plain text';
    case 'archive':
      return upper ? `${upper} archive` : 'Archive';
    case 'document':
      return upper ? `${upper} document` : 'Document';
    default:
      return upper ? `${upper} file` : 'Binary file';
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, exp);
  if (exp === 0) return `${Math.round(val)} B`;
  return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)} ${units[exp]}`;
}

export function formatDate(timestamp: number): string {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(timestamp: number): string {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const USB_VENDORS: Record<number, string> = {
  0x05ac: 'Apple Inc.',
  0x0781: 'SanDisk',
  0x0951: 'Kingston',
  0x04e8: 'Samsung',
  0x18d1: 'Google',
  0x1058: 'Western Digital',
  0x0bc2: 'Seagate',
  0x054c: 'Sony',
  0x8564: 'Transcend',
  0x090c: 'Silicon Motion',
  0x13fe: 'Phison Electronics',
  0x0bda: 'Realtek',
  0x21c4: 'Lexar',
  0x0634: 'Micron / Crucial',
  0x0480: 'Toshiba',
  0x058f: 'Alcor Micro',
  0x174c: 'ASMedia',
  0x2a70: 'OnePlus',
  0x2717: 'Xiaomi',
  0x22b8: 'Motorola',
  0x12d1: 'Huawei',
};

const USB_CLASSES: Record<number, string> = {
  0x00: 'Composite / Interface-defined',
  0x02: 'Communications / CDC',
  0x06: 'Still Imaging (PTP / Camera)',
  0x08: 'Mass Storage (USB Drive / SD)',
  0x09: 'USB Hub',
  0x0e: 'Video Device',
  0xef: 'Miscellaneous / MTP',
  0xff: 'Vendor Specific (Phone / Bridge)',
};

export function lookupUsbVendor(vendorId: number): string {
  return USB_VENDORS[vendorId] || 'USB Manufacturer';
}

export function describeUsbClass(deviceClass: number): string {
  return USB_CLASSES[deviceClass] || `USB Class 0x${deviceClass.toString(16).padStart(2, '0').toUpperCase()}`;
}

export function toHex4(num: number): string {
  return `0x${num.toString(16).padStart(4, '0').toUpperCase()}`;
}

export function parseCsvRows(text: string, maxRows = 120): string[][] {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter((l) => l.length > 0);
  const rows: string[][] = [];
  for (let i = 0; i < Math.min(lines.length, maxRows); i++) {
    const line = lines[i];
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (ch === '"') {
        if (inQuotes && line[j + 1] === '"') {
          current += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current);
    rows.push(cells);
  }
  return rows;
}
