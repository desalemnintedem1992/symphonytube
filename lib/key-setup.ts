"use client"

import { apiFetch } from "./client-api"
import { cleanPublicJwk, generateKeyPair, importKeyBackup, type KeyPairJwk } from "./e2ee"
import { deleteKeyPair, loadKeyPair, saveKeyPair } from "./key-store"

export type InitResult = { status: "ready"; pair: KeyPairJwk } | { status: "needs-restore" }

const sameKey = (a?: JsonWebKey | null, b?: JsonWebKey | null) => Boolean(a && b && a.x === b.x && a.y === b.y)

const putPublicKey = (token: string, pair: KeyPairJwk, force = false) =>
  apiFetch("/api/me/key", { method: "PUT", token, body: JSON.stringify({ publicKey: cleanPublicJwk(pair.publicKey), force }) })

/**
 * Prépare la messagerie chiffrée de cet appareil :
 *  - clé locale + clé serveur identiques  -> prêt
 *  - clé locale seulement                 -> on publie la clé publique
 *  - aucune clé nulle part                -> on génère la paire (la clé privée reste ici) et on publie la publique
 *  - clé serveur mais pas (ou une autre) locale -> « nouvel appareil » : restauration nécessaire
 */
export async function initMessagingKeys(token: string, uid: string): Promise<InitResult> {
  const local = await loadKeyPair(uid)
  const server = await apiFetch<{ publicKey: JsonWebKey | null }>("/api/me/key", { token })

  if (local && sameKey(local.publicKey, server.publicKey)) return { status: "ready", pair: local }
  if (local && !server.publicKey) {
    await putPublicKey(token, local)
    return { status: "ready", pair: local }
  }
  if (!local && !server.publicKey) {
    const pair = await generateKeyPair()
    await saveKeyPair(uid, pair)
    await putPublicKey(token, pair)
    return { status: "ready", pair }
  }
  return { status: "needs-restore" }
}

/** Restaure la clé depuis une sauvegarde chiffrée. Renvoie null si phrase secrète fausse ou sauvegarde d'une ancienne clé. */
export async function restoreKeyFromBackup(token: string, uid: string, backup: string, passphrase: string): Promise<KeyPairJwk | null> {
  const pair = await importKeyBackup(backup.trim(), passphrase)
  if (!pair) return null
  const server = await apiFetch<{ publicKey: JsonWebKey | null }>("/api/me/key", { token })
  if (server.publicKey && !sameKey(pair.publicKey, server.publicKey)) return null
  await saveKeyPair(uid, pair)
  return pair
}

/** Nouvelle clé : l'ancien historique devient illisible (confirmation à demander à l'utilisateur avant). */
export async function resetMessagingKey(token: string, uid: string): Promise<KeyPairJwk> {
  const pair = await generateKeyPair()
  await putPublicKey(token, pair, true)
  await deleteKeyPair(uid)
  await saveKeyPair(uid, pair)
  return pair
}
