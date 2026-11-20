import { openDB, type IDBPDatabase } from 'idb'
import type { AppData } from '../types'

const DB_NAME = 'prime-db'
const STORE = 'kv'
const KEY = 'app-data'
const LS_KEY = 'prime-data-fallback'

let dbPromise: Promise<IDBPDatabase> | null = null

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
      },
    })
  }
  return dbPromise
}

export type StorageMode = 'indexeddb' | 'localstorage'
let mode: StorageMode = 'indexeddb'
export const getStorageMode = () => mode

export async function loadData(): Promise<unknown | null> {
  try {
    const db = await getDb()
    const v = await db.get(STORE, KEY)
    return v ?? null
  } catch {
    mode = 'localstorage'
    try {
      const raw = localStorage.getItem(LS_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }
}

export async function saveData(data: AppData): Promise<void> {
  if (mode === 'indexeddb') {
    try {
      const db = await getDb()
      await db.put(STORE, JSON.parse(JSON.stringify(data)), KEY)
      return
    } catch {
      mode = 'localstorage'
    }
  }
  localStorage.setItem(LS_KEY, JSON.stringify(data))
}

export async function clearData(): Promise<void> {
  try {
    const db = await getDb()
    await db.delete(STORE, KEY)
  } catch {
    /* ignore */
  }
  try {
    localStorage.removeItem(LS_KEY)
  } catch {
    /* ignore */
  }
}

export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist()
  } catch {
    /* ignore */
  }
  return false
}
