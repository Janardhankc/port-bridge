import type { SavedVolumeRef, SourceKind, TransferRecord } from '../types';

const DB_NAME = 'portbridge_handles_v1';
const STORE_NAME = 'directory_handles';
const TRANSFER_KEY = 'portbridge_transfer_history_v1';
const THEME_KEY = 'portbridge_theme_v1';

interface StoredHandleRecord {
  id: string;
  name: string;
  kind: SourceKind;
  lastOpenedAt: number;
  writable: boolean;
  handle: FileSystemDirectoryHandle;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDirectoryHandle(
  id: string,
  name: string,
  kind: SourceKind,
  writable: boolean,
  handle: FileSystemDirectoryHandle
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const record: StoredHandleRecord = {
        id,
        name,
        kind,
        lastOpenedAt: Date.now(),
        writable,
        handle,
      };
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // IndexedDB may be restricted in private/sandboxed browsing contexts
  }
}

export async function listSavedVolumes(): Promise<SavedVolumeRef[]> {
  try {
    const db = await openDb();
    const records = await new Promise<StoredHandleRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredHandleRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records
      .sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
      .slice(0, 8)
      .map(({ id, name, kind, lastOpenedAt, writable }) => ({
        id,
        name,
        kind,
        lastOpenedAt,
        writable,
      }));
  } catch {
    return [];
  }
}

export async function loadDirectoryHandle(id: string): Promise<StoredHandleRecord | null> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredHandleRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredHandleRecord) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function removeSavedVolume(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage restriction errors
  }
}

export function loadTransferHistory(): TransferRecord[] {
  try {
    const raw = localStorage.getItem(TRANSFER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 100);
  } catch {
    return [];
  }
}

export function saveTransferHistory(records: TransferRecord[]): void {
  try {
    localStorage.setItem(TRANSFER_KEY, JSON.stringify(records.slice(0, 100)));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedTheme(): 'light' | 'dark' | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function persistTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}
