// Unsubmitted certificates, kept on this device so they survive a refresh or leaving the flow. One draft per account.
import { Certificate, CertFile } from './certModel';

export interface Draft {
  files: CertFile[];
  certificates: Record<string, Certificate>;
  step: 'upload' | 'review';
  openId: string | null;
  savedAt: number;
}

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('mycpe', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('drafts');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const run = async <T,>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('drafts', mode);
      const req = work(tx.objectStore('drafts'));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

export const loadDraft = async (account: string): Promise<Draft | null> => {
  try {
    const d = await run('readonly', (s) => s.get(account) as IDBRequest<Draft | undefined>);
    return d?.files.length ? d : null;
  } catch {
    return null;
  }
};
/** False when this device can't keep it (private window, no space) */
export const saveDraft = async (account: string, draft: Draft): Promise<boolean> => {
  try {
    // Preview links only work until the page closes
    await run('readwrite', (s) => s.put({ ...draft, files: draft.files.map(({ url: _url, ...f }) => f) }, account));
    return true;
  } catch {
    return false;
  }
};
export const clearDraft = async (account: string) => {
  try {
    await run('readwrite', (s) => s.delete(account));
  } catch {
    // Nothing was kept
  }
};

/** Same content gives the same text, whatever the file is called */
export const contentHash = async (blob: Blob, name: string): Promise<string> => {
  // Only available on https and localhost
  if (!crypto.subtle) return `${blob.size}:${name.toLowerCase()}`;
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
};
