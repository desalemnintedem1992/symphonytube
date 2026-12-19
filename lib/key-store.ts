"use client"

import type { KeyPairJwk } from "./e2ee"

// La clé PRIVÉE de messagerie reste sur l'appareil (IndexedDB, repli localStorage). Elle n'est jamais envoyée au serveur.

const DB_NAME = "symphonytube-keys"
const STORE = "keys"
const LS_PREFIX = "symphonytube-key:"

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB indisponible"))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idb<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
  })
}

export async function loadKeyPair(uid: string): Promise<KeyPairJwk | null> {
  try {
    const v = await idb<KeyPairJwk | undefined>("readonly", (s) => s.get(uid))
    if (v) return v
  } catch {
    // repli
  }
  try {
    const raw = localStorage.getItem(LS_PREFIX + uid)
    return raw ? (JSON.parse(raw) as KeyPairJwk) : null
  } catch {
    return null
  }
}

export async function saveKeyPair(uid: string, pair: KeyPairJwk): Promise<void> {
  try {
    await idb("readwrite", (s) => s.put(pair, uid))
  } catch {
    localStorage.setItem(LS_PREFIX + uid, JSON.stringify(pair))
  }
}

export async function deleteKeyPair(uid: string): Promise<void> {
  try {
    await idb("readwrite", (s) => s.delete(uid))
  } catch {}
  try {
    localStorage.removeItem(LS_PREFIX + uid)
  } catch {}
}
