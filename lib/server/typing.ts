// Indicateur « est en train d'écrire » : purement éphémère, en mémoire, 5 secondes.
const typing = new Map<string, number>()

export function setTyping(fromUid: string, toUid: string) {
  typing.set(`${fromUid}>${toUid}`, Date.now() + 5000)
  if (typing.size > 20_000) typing.clear()
}

export const typingUntil = (fromUid: string, toUid: string) => typing.get(`${fromUid}>${toUid}`) ?? 0
