/**
 * 外观/订制备份的 IndexedDB 存储（按账号 MemberNumber 隔离）。
 * 只保存插件自己的备份数据，不写入 Account ExtensionSettings。
 */
const DB_NAME = "ShuangCustomAssetsBackups";
const DB_VERSION = 1;
const STORE_NAME = "backups";

let dbPromise = null;

function openDatabase() {
    if (typeof indexedDB === "undefined") {
        return Promise.reject(new Error("IndexedDB unavailable"));
    }
    if (dbPromise) return dbPromise;
    const pending = new Promise((resolve, reject) => {
        let request;
        try {
            request = indexedDB.open(DB_NAME, DB_VERSION);
        } catch (error) {
            reject(error);
            return;
        }
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "member" });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Cannot open backup database"));
    });
    dbPromise = pending;
    pending.catch(() => { if (dbPromise === pending) dbPromise = null; });
    return pending;
}

function runTransaction(mode, operate) {
    return openDatabase().then(db => new Promise((resolve, reject) => {
        let request;
        let result;
        try {
            const tx = db.transaction(STORE_NAME, mode);
            request = operate(tx.objectStore(STORE_NAME));
            if (request) request.onsuccess = () => { result = request.result; };
            tx.oncomplete = () => resolve(result);
            tx.onerror = () => reject(tx.error || request?.error || new Error("Backup database error"));
            tx.onabort = () => reject(tx.error || new Error("Backup transaction aborted"));
        } catch (error) {
            reject(error);
        }
    }));
}

export function readBackupRecord(member) {
    return runTransaction("readonly", store => store.get(member));
}

export function writeBackupRecord(member, backup) {
    const record = {
        member,
        version: 1,
        appearance: backup?.appearance ?? [],
        crafts: backup?.crafts ?? {},
    };
    return runTransaction("readwrite", store => store.put(record)).then(() => record);
}
