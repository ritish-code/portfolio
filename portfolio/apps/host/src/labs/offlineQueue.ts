// Minimal promise wrapper around IndexedDB for the offline lab.
// Same pattern used in production: persist the mutation first, sync later.

export interface QueuedUpload {
  id?: number;
  label: string;
  kb: number;
  createdAt: number;
}

const DB_NAME = 'portfolio-offline-lab';
const STORE = 'queue';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
      }),
  );
}

export const offlineQueue = {
  add: (item: QueuedUpload): Promise<IDBValidKey> => run('readwrite', (s) => s.add(item)),
  all: (): Promise<QueuedUpload[]> => run('readonly', (s) => s.getAll() as IDBRequest<QueuedUpload[]>),
  remove: (id: number): Promise<undefined> => run('readwrite', (s) => s.delete(id)),
};
