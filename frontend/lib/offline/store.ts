// Tiny IndexedDB key-value store on the phone: `cache` keeps the last answers the app read,
// `outbox` keeps saves waiting for a connection. Survives closing the browser.
const DB = 'zaroda-offline';
type StoreName = 'cache' | 'outbox';

let dbPromise: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('cache');
        req.result.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error); };
    });
  }
  return dbPromise;
}

async function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<any>): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = fn(d.transaction(store, mode).objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idbGet = <T = any>(store: StoreName, key: IDBValidKey) => run<T | undefined>(store, 'readonly', s => s.get(key));
export const idbPut = (store: StoreName, value: any, key?: IDBValidKey) => run<IDBValidKey>(store, 'readwrite', s => s.put(value, key));
export const idbDel = (store: StoreName, key: IDBValidKey) => run<void>(store, 'readwrite', s => s.delete(key));
export const idbAll = <T = any>(store: StoreName) => run<T[]>(store, 'readonly', s => s.getAll());
