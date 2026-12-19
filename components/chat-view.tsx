"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Ban, Check, CheckCheck, Clock, Flag, Lock, MoreVertical, Send, ShieldCheck, Trash2, TriangleAlert } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { KeyRestoreCard } from "@/components/key-restore-card"
import { ReportDialog } from "@/components/report-dialog"
import { useSocial } from "@/contexts/social-context"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch } from "@/lib/client-api"
import { safetyNumber } from "@/lib/e2ee"
import { decryptFor, rememberPeerKey, sendEncrypted } from "@/lib/messaging-client"
import { MESSAGE_TTL_OPTIONS, type MessageDTO, type MessagePayload } from "@/lib/social-types"

interface ThreadData {
  peer: { uid: string; username: string; publicKey: JsonWebKey | null }
  canSend: boolean
  peerTyping: boolean
  messages: MessageDTO[]
}

const QUICK = ["🙏", "❤️", "😊", "🙌"]
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
const fp = (k: JsonWebKey | null) => (k ? `${k.x}.${k.y}` : "")

export function ChatView({ peerUid }: { peerUid: string }) {
  const { piAccessToken, piUid } = usePiAuth()
  const { keys, refreshBadges } = useSocial()
  const { toast } = useToast()

  const [thread, setThread] = useState<ThreadData | null>(null)
  const [missing, setMissing] = useState(false)
  const [plain, setPlain] = useState<Record<string, MessagePayload | null>>({})
  const [text, setText] = useState("")
  const [ttl, setTtl] = useState(0)
  const [sending, setSending] = useState(false)
  const [safety, setSafety] = useState<string | null>(null)
  const [showSafety, setShowSafety] = useState(false)
  const [keyChanged, setKeyChanged] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)

  const bottomRef = useRef<HTMLDivElement>(null)
  const lastTyping = useRef(0)
  const decrypting = useRef(new Set<string>())

  const ready = keys.status === "ready" && piAccessToken && piUid

  useEffect(() => {
    if (!piAccessToken) return
    apiFetch<{ user: { isBlocked: boolean } }>(`/api/users/${peerUid}`, { token: piAccessToken })
      .then((d) => setIsBlocked(d.user.isBlocked))
      .catch(() => undefined)
  }, [peerUid, piAccessToken])

  // Durée des messages éphémères mémorisée par conversation.
  useEffect(() => {
    try {
      setTtl(Number(localStorage.getItem(`ttl:${peerUid}`)) || 0)
    } catch {}
  }, [peerUid])

  const load = useCallback(async () => {
    if (!ready) return
    try {
      const data = await apiFetch<ThreadData>(`/api/messages/${peerUid}`, { token: piAccessToken })
      rememberPeerKey(peerUid, data.peer.publicKey)
      setThread(data)
      setMissing(false)

      // Alerte si la clé du correspondant a changé depuis la dernière fois (TOFU, comme Signal/WhatsApp).
      const storeKey = `peerkey:${piUid}:${peerUid}`
      const current = fp(data.peer.publicKey)
      const known = localStorage.getItem(storeKey)
      if (!known && current) localStorage.setItem(storeKey, current)
      else if (known && current && known !== current) setKeyChanged(true)

      // Marque comme lus les messages reçus (lance aussi le minuteur des messages éphémères).
      if (document.visibilityState === "visible" && data.messages.some((m) => m.toUid === piUid && !m.readAt)) {
        apiFetch(`/api/messages/${peerUid}/read`, { method: "POST", token: piAccessToken }).then(refreshBadges).catch(() => undefined)
      }
    } catch (e) {
      if (e instanceof Error && /not found/i.test(e.message)) setMissing(true)
    }
  }, [ready, peerUid, piAccessToken, piUid, refreshBadges])

  useEffect(() => {
    load()
    const t = setInterval(() => document.visibilityState === "visible" && load(), 2500)
    return () => clearInterval(t)
  }, [load])

  // Déchiffrement local des nouveaux messages.
  useEffect(() => {
    if (!thread || keys.status !== "ready" || !piUid) return
    const pending = thread.messages.filter((m) => !(m.id in plain) && !decrypting.current.has(m.id))
    if (pending.length === 0) return
    pending.forEach((m) => decrypting.current.add(m.id))
    Promise.all(pending.map(async (m) => [m.id, await decryptFor(m, keys.pair.privateKey, piUid, thread.peer.publicKey)] as const)).then((entries) => {
      setPlain((prev) => ({ ...prev, ...Object.fromEntries(entries) }))
      pending.forEach((m) => decrypting.current.delete(m.id))
    })
  }, [thread, keys, piUid, plain])

  // Code de sécurité
  useEffect(() => {
    if (keys.status === "ready" && thread?.peer.publicKey) safetyNumber(keys.pair.publicKey, thread.peer.publicKey).then(setSafety)
  }, [keys, thread?.peer.publicKey])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [thread?.messages.length])

  const send = async (payload: MessagePayload) => {
    if (!ready || keys.status !== "ready") return
    setSending(true)
    try {
      const msg = await sendEncrypted({ token: piAccessToken!, myUid: piUid!, peerUid, myPrivate: keys.pair.privateKey, payload, ttl })
      setPlain((prev) => ({ ...prev, [msg.id]: payload }))
      setThread((prev) => (prev ? { ...prev, messages: [...prev.messages, msg] } : prev))
    } catch (e) {
      toast({ title: "Message non envoyé", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
      throw e
    } finally {
      setSending(false)
    }
  }

  const submit = async () => {
    const value = text.trim()
    if (!value) return
    setText("")
    await send({ t: "text", text: value }).catch(() => setText(value))
  }

  const onType = (v: string) => {
    setText(v)
    if (piAccessToken && Date.now() - lastTyping.current > 3000) {
      lastTyping.current = Date.now()
      apiFetch(`/api/messages/${peerUid}/typing`, { method: "PUT", token: piAccessToken }).catch(() => undefined)
    }
  }

  const changeTtl = (seconds: number) => {
    setTtl(seconds)
    try {
      localStorage.setItem(`ttl:${peerUid}`, String(seconds))
    } catch {}
  }

  const deleteForAll = async (id: string) => {
    if (!piAccessToken) return
    try {
      await apiFetch(`/api/messages/${peerUid}/${id}`, { method: "DELETE", token: piAccessToken })
      setThread((prev) => (prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== id) } : prev))
    } catch (e) {
      toast({ title: "Suppression impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  const toggleBlock = async () => {
    if (!piAccessToken) return
    try {
      await apiFetch(`/api/users/${peerUid}/block`, { method: isBlocked ? "DELETE" : "POST", token: piAccessToken })
      setIsBlocked(!isBlocked)
      toast({ title: isBlocked ? "Utilisateur débloqué" : "Utilisateur bloqué" })
      load()
    } catch (e) {
      toast({ title: "Action impossible", description: e instanceof Error ? e.message : "Erreur", variant: "destructive" })
    }
  }

  const acceptNewKey = () => {
    if (thread?.peer.publicKey) localStorage.setItem(`peerkey:${piUid}:${peerUid}`, fp(thread.peer.publicKey))
    setKeyChanged(false)
  }

  const name = thread?.peer.username ?? "Conversation"
  const grouped = useMemo(() => thread?.messages ?? [], [thread])

  if (keys.status === "needs-restore") {
    return (
      <div className="px-4 py-6">
        <KeyRestoreCard />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex items-center gap-3 px-3 py-2 border-b bg-background">
        <Link href="/messages" aria-label="Retour">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <Link href={`/channel/${peerUid}`} className="flex items-center gap-3 flex-1 min-w-0">
          <Avatar className="w-9 h-9">
            <AvatarFallback>{name[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{name}</p>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
              {thread?.peerTyping ? (
                <span className="text-primary">écrit…</span>
              ) : (
                <>
                  <Lock className="w-3 h-3" />
                  Chiffré de bout en bout
                </>
              )}
            </p>
          </div>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Options de la conversation">
              <MoreVertical className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={() => setShowSafety(true)} disabled={!safety}>
              <ShieldCheck className="w-4 h-4 mr-2" />
              Code de sécurité
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {MESSAGE_TTL_OPTIONS.map((o) => (
              <DropdownMenuItem key={o.seconds} onClick={() => changeTtl(o.seconds)} className={ttl === o.seconds ? "bg-accent" : ""}>
                <Clock className="w-4 h-4 mr-2" />
                {o.seconds === 0 ? "Messages éphémères : non" : `Disparaissent : ${o.label}`}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setReporting(true)}>
              <Flag className="w-4 h-4 mr-2" />
              Signaler cette personne
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={toggleBlock}>
              <Ban className="w-4 h-4 mr-2" />
              {isBlocked ? "Débloquer" : "Bloquer"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {keyChanged && (
        <div className="flex items-start gap-2 p-3 bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs">
          <TriangleAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            Le code de sécurité de {name} a changé (nouvel appareil ou réinstallation). Si vous avez un doute, comparez le code en personne avant de partager des informations sensibles.
          </div>
          <Button size="sm" variant="outline" className="h-7 bg-transparent" onClick={acceptNewKey}>
            Compris
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
        {missing && <p className="text-center text-sm text-muted-foreground py-8">Cet utilisateur est introuvable.</p>}
        {!missing && !thread && <p className="text-center text-sm text-muted-foreground py-8">Chargement...</p>}
        {thread && grouped.length === 0 && (
          <div className="text-center text-sm text-muted-foreground py-10 space-y-2">
            <Lock className="w-8 h-8 mx-auto opacity-40" />
            <p>Les messages de cette conversation sont chiffrés de bout en bout.</p>
            <p>Personne d'autre que vous deux ne peut les lire, pas même nous.</p>
          </div>
        )}

        {grouped.map((m) => {
          const mine = m.fromUid === piUid
          const payload = plain[m.id]
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`group max-w-[80%] rounded-2xl px-3 py-2 text-sm break-words ${mine ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm"}`}>
                {payload === undefined ? (
                  <span className="opacity-60">…</span>
                ) : payload === null ? (
                  <span className="italic opacity-70">🔒 Message illisible (clé différente)</span>
                ) : payload.t === "video" ? (
                  <Link href={`/watch/${payload.videoId}`} className="block underline">
                    🎬 {payload.title}
                  </Link>
                ) : (
                  <span className="whitespace-pre-line">{payload.text}</span>
                )}
                <div className={`flex items-center justify-end gap-1 mt-0.5 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {m.expiresAt && <Clock className="w-3 h-3" />}
                  <span>{clock(m.createdAt)}</span>
                  {mine && (m.readAt ? <CheckCheck className="w-3.5 h-3.5" aria-label="Vu" /> : <Check className="w-3.5 h-3.5" aria-label="Envoyé" />)}
                  {mine && (
                    <button className="opacity-0 group-hover:opacity-100 focus:opacity-100 ml-1" onClick={() => deleteForAll(m.id)} aria-label="Supprimer pour tous">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <div className="border-t bg-background p-3 space-y-2">
        {thread && !thread.canSend ? (
          <p className="text-center text-sm text-muted-foreground py-1">
            {thread.peer.publicKey ? "Vous ne pouvez pas envoyer de message à cette personne." : `${name} n'a pas encore activé la messagerie privée.`}
          </p>
        ) : (
          <>
            {ttl > 0 && (
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Les messages disparaîtront {MESSAGE_TTL_OPTIONS.find((o) => o.seconds === ttl)?.label} après lecture.
              </p>
            )}
            <div className="flex gap-1">
              {QUICK.map((e) => (
                <button key={e} className="text-lg px-1.5 rounded hover:bg-muted" onClick={() => setText((t) => t + e)} aria-label={`Ajouter ${e}`}>
                  {e}
                </button>
              ))}
            </div>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                submit()
              }}
            >
              <Input value={text} maxLength={2000} onChange={(e) => onType(e.target.value)} placeholder="Écrire un message chiffré..." disabled={!ready || sending} autoComplete="off" />
              <Button type="submit" size="icon" disabled={!text.trim() || sending || !ready} aria-label="Envoyer">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </>
        )}
      </div>

      <Dialog open={showSafety} onOpenChange={setShowSafety}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Code de sécurité</DialogTitle>
            <DialogDescription>
              Comparez ce code avec {name}, en personne ou par un autre canal. S'il est identique des deux côtés, personne ne peut intercepter vos messages.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2 font-mono text-center text-sm p-4 rounded-xl bg-muted">
            {safety?.split(" ").map((g, i) => (
              <span key={i}>{g}</span>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <ReportDialog open={reporting} onClose={() => setReporting(false)} targetType="user" targetId={peerUid} label={name} />
    </div>
  )
}
