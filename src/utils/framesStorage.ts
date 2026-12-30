export type SavedFrameTheme = 'ramadan' | 'eid' | 'newyear';

export interface SavedFrameRecord {
  id: string;
  theme: SavedFrameTheme;
  dataUrl: string;
  createdAt: number;
}

const DB_NAME = 'daleelak_frames_db';
const DB_VERSION = 1;
const STORE_GALLERY = 'gallery';
const STORE_DRAFT = 'draft';
const DRAFT_PHOTO_KEY = 'current_photo';
const FALLBACK_GALLERY_KEY = 'daleelak_saved_frames_v1';
const FALLBACK_DRAFT_KEY = 'saved_user_image_v1';

function openFramesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GALLERY)) {
        db.createObjectStore(STORE_GALLERY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DRAFT)) {
        db.createObjectStore(STORE_DRAFT);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFallbackGallery(): SavedFrameRecord[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_GALLERY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackGallery(items: SavedFrameRecord[]) {
  try {
    window.localStorage.setItem(FALLBACK_GALLERY_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors on fallback
  }
}

export async function listSavedFrames(): Promise<SavedFrameRecord[]> {
  try {
    const db = await openFramesDb();
    return await new Promise<SavedFrameRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_GALLERY, 'readonly');
      const store = tx.objectStore(STORE_GALLERY);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (Array.isArray(req.result) ? req.result : []) as SavedFrameRecord[];
        rows.sort((a, b) => b.createdAt - a.createdAt);
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return readFallbackGallery().sort((a, b) => b.createdAt - a.createdAt);
  }
}

export async function saveFrameRecord(record: SavedFrameRecord): Promise<void> {
  try {
    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GALLERY, 'readwrite');
      const store = tx.objectStore(STORE_GALLERY);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const current = readFallbackGallery().filter((item) => item.id !== record.id);
    writeFallbackGallery([record, ...current]);
  }
}

export async function deleteFrameRecord(id: string): Promise<void> {
  try {
    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GALLERY, 'readwrite');
      tx.objectStore(STORE_GALLERY).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    writeFallbackGallery(readFallbackGallery().filter((item) => item.id !== id));
  }
}

export async function clearAllFrameRecords(): Promise<void> {
  try {
    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GALLERY, 'readwrite');
      tx.objectStore(STORE_GALLERY).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    try {
      window.localStorage.removeItem(FALLBACK_GALLERY_KEY);
    } catch {
      // ignore
    }
  }
}

export async function saveDraftPhoto(dataUrl: string): Promise<void> {
  try {
    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFT, 'readwrite');
      tx.objectStore(STORE_DRAFT).put(dataUrl, DRAFT_PHOTO_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    try {
      window.localStorage.setItem(FALLBACK_DRAFT_KEY, dataUrl);
    } catch {
      // ignore quota errors
    }
  }
}

export async function loadDraftPhoto(): Promise<string | null> {
  try {
    const db = await openFramesDb();
    const fromDb = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFT, 'readonly');
      const req = tx.objectStore(STORE_DRAFT).get(DRAFT_PHOTO_KEY);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
    if (fromDb) return fromDb;
  } catch {
    // fall through to localStorage check
  }
  try {
    return window.localStorage.getItem(FALLBACK_DRAFT_KEY);
  } catch {
    return null;
  }
}

export async function clearDraftPhoto(): Promise<void> {
  try {
    const db = await openFramesDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFT, 'readwrite');
      tx.objectStore(STORE_DRAFT).delete(DRAFT_PHOTO_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(FALLBACK_DRAFT_KEY);
  } catch {
    // ignore
  }
}
