// Chiffrement de bout en bout des messages privés (WebCrypto, aucune dépendance).
//
//  - Chaque utilisateur a une paire de clés ECDH P-256. La clé PRIVÉE ne quitte jamais l'appareil.
//  - Clé secrète partagée = ECDH(ma clé privée, clé publique du correspondant) -> AES-GCM 256 bits.
//  - Chaque message a son propre IV aléatoire ; l'expéditeur/destinataire sont liés au message (données authentifiées),
//    donc un message ne peut pas être rejoué dans une autre conversation.
//  - Limites assumées : pas de "forward secrecy" (clé statique), et le serveur pourrait en théorie remplacer une clé
//    publique : d'où le CODE DE SÉCURITÉ à comparer en personne.

const subtle = () => globalThis.crypto.subtle
const ECDH = { name: "ECDH", namedCurve: "P-256" } as const

export const b64 = {
  enc(buf: ArrayBuffer | Uint8Array): string {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
    let s = ""
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(s)
  },
  dec(str: string) {
    const s = atob(str)
    const out = new Uint8Array(s.length)
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
    return out
  },
}

export interface KeyPairJwk {
  publicKey: JsonWebKey
  privateKey: JsonWebKey
}

export async function generateKeyPair(): Promise<KeyPairJwk> {
  const pair = await subtle().generateKey(ECDH, true, ["deriveKey"])
  return {
    publicKey: await subtle().exportKey("jwk", pair.publicKey),
    privateKey: await subtle().exportKey("jwk", pair.privateKey),
  }
}

/** Ne garde que les champs utiles d'une clé publique (évite d'envoyer/stocker autre chose). */
export function cleanPublicJwk(jwk: JsonWebKey): JsonWebKey {
  return { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true, key_ops: [] }
}

export function isValidPublicJwk(jwk: unknown): jwk is JsonWebKey {
  const k = jwk as JsonWebKey | null
  return Boolean(k && k.kty === "EC" && k.crv === "P-256" && typeof k.x === "string" && typeof k.y === "string" && k.x.length < 100 && k.y.length < 100)
}

async function deriveAesKey(myPrivate: JsonWebKey, theirPublic: JsonWebKey): Promise<CryptoKey> {
  const priv = await subtle().importKey("jwk", myPrivate, ECDH, false, ["deriveKey"])
  const pub = await subtle().importKey("jwk", cleanPublicJwk(theirPublic), ECDH, false, [])
  return subtle().deriveKey({ name: "ECDH", public: pub }, priv, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])
}

const aad = (fromUid: string, toUid: string) => new TextEncoder().encode(`${fromUid}>${toUid}`)

export async function encryptMessage(
  payload: unknown,
  ctx: { myPrivate: JsonWebKey; theirPublic: JsonWebKey; fromUid: string; toUid: string },
): Promise<{ iv: string; ct: string }> {
  const key = await deriveAesKey(ctx.myPrivate, ctx.theirPublic)
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const data = new TextEncoder().encode(JSON.stringify(payload))
  const ct = await subtle().encrypt({ name: "AES-GCM", iv, additionalData: aad(ctx.fromUid, ctx.toUid) }, key, data)
  return { iv: b64.enc(iv), ct: b64.enc(ct) }
}

/** Renvoie le contenu clair, ou null si le message est illisible (mauvaise clé, falsifié, rejoué ailleurs). */
export async function decryptMessage<T = unknown>(
  msg: { iv: string; ct: string; fromUid: string; toUid: string },
  ctx: { myPrivate: JsonWebKey; theirPublic: JsonWebKey },
): Promise<T | null> {
  try {
    const key = await deriveAesKey(ctx.myPrivate, ctx.theirPublic)
    const plain = await subtle().decrypt(
      { name: "AES-GCM", iv: b64.dec(msg.iv), additionalData: aad(msg.fromUid, msg.toUid) },
      key,
      b64.dec(msg.ct),
    )
    return JSON.parse(new TextDecoder().decode(plain)) as T
  } catch {
    return null
  }
}

/**
 * Code de sécurité : empreinte des DEUX clés publiques (ordre indépendant). Les deux personnes doivent voir
 * exactement le même code ; sinon quelqu'un s'est interposé. 12 groupes de 5 chiffres.
 */
export async function safetyNumber(a: JsonWebKey, b: JsonWebKey): Promise<string> {
  const canon = (k: JsonWebKey) => `${k.crv}.${k.x}.${k.y}`
  const [first, second] = [canon(a), canon(b)].sort()
  const digest = new Uint8Array(await subtle().digest("SHA-256", new TextEncoder().encode(`${first}|${second}`)))
  const groups: string[] = []
  for (let i = 0; i < 12; i++) {
    const n = ((digest[i * 2] << 8) | digest[i * 2 + 1]) % 100000
    groups.push(n.toString().padStart(5, "0"))
  }
  return groups.join(" ")
}

// ---- Sauvegarde de la clé privée, protégée par une phrase secrète (PBKDF2 + AES-GCM) ----

const BACKUP_PREFIX = "symphokey1."
const PBKDF2_ITERATIONS = 600_000

async function passphraseKey(passphrase: string, salt: BufferSource, usage: KeyUsage[]) {
  const base = await subtle().importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"])
  return subtle().deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    usage,
  )
}

export async function exportKeyBackup(pair: KeyPairJwk, passphrase: string): Promise<string> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const key = await passphraseKey(passphrase, salt, ["encrypt"])
  const ct = await subtle().encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(pair)))
  return BACKUP_PREFIX + b64.enc(new TextEncoder().encode(JSON.stringify({ s: b64.enc(salt), i: b64.enc(iv), c: b64.enc(ct) })))
}

export async function importKeyBackup(backup: string, passphrase: string): Promise<KeyPairJwk | null> {
  try {
    if (!backup.startsWith(BACKUP_PREFIX)) return null
    const { s, i, c } = JSON.parse(new TextDecoder().decode(b64.dec(backup.slice(BACKUP_PREFIX.length))))
    const key = await passphraseKey(passphrase, b64.dec(s), ["decrypt"])
    const plain = await subtle().decrypt({ name: "AES-GCM", iv: b64.dec(i) }, key, b64.dec(c))
    const pair = JSON.parse(new TextDecoder().decode(plain)) as KeyPairJwk
    return isValidPublicJwk(pair.publicKey) && pair.privateKey?.d ? pair : null
  } catch {
    return null
  }
}
