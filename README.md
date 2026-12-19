# Symphonytube

Plateforme de streaming vidéo (contenus positifs et édifiants) intégrée à **Pi Network** :
connexion avec Pi, téléversement et lecture de vidéos en streaming, **réseau social** (abonnements, fil, mur de prière,
notifications) et **messagerie privée chiffrée de bout en bout**, et dons en Pi (paiements réels).

Soumission : hackathon **Pi Next** (date limite : 5 janvier 2027, 23h59 PST).

## Nouveautés de la V4

- **Téléversement fiabilisé** : la vidéo est envoyée par petits morceaux (900 Ko) avec reprise automatique en cas de coupure ; il passe derrière les proxys qui limitent la taille des requêtes. Les messages d'erreur sont précis (plus de « erreur » seul) et les MP4/MOV atypiques sont acceptés.
- **Diagnostic** : ouvrez `/api/health` — `storage.writable` doit être `true` (sinon le serveur ne peut pas écrire de vidéos) et `storage.persistent` aussi (sinon les vidéos peuvent disparaître au redémarrage).
- **Abonnement premium + essai gratuit de 7 jours** (réglages : `Réglages > Abonnement premium`) : le créateur active l'abonnement, fixe le prix en π par 30 jours et choisit d'offrir l'essai ; il marque ensuite ses vidéos « premium ». Le spectateur démarre l'essai (une fois par créateur) ou paie en Pi. Lecture protégée par un lien signé (`/api/videos/[id]/access`).
- **Dons Pi** : inchangés ; le même circuit sécurisé valide aussi les abonnements (le montant est comparé au prix du créateur côté serveur).

## Hébergement gratuit (Render) et URL pour le portail Pi

1. Créez un dépôt GitHub (public ou privé) et mettez-y **tous les fichiers du zip** (à la racine du dépôt, pas le zip lui-même).
2. Sur render.com : **New > Blueprint** (ou **Web Service**), choisissez le dépôt. Plan **Free**. Renseignez `PI_API_KEY` (portail développeur Pi > votre app > clé API).
3. Quand le déploiement est « Live », l'URL du service (`https://….onrender.com`) est celle à saisir dans le portail Pi (URL de production).
4. Validation du domaine : le portail Pi donne une clé. Dans GitHub, ouvrez `public/validation-key.txt`, remplacez tout son contenu par la clé (rien d'autre), enregistrez : Render redéploie ; vérifiez ensuite l'URL dans le portail. Le fichier doit s'ouvrir sur `https://votre-url/validation-key.txt`.
5. Contrôle : `https://votre-url/api/health` doit afficher `"writable": true`.

**Limites de l'offre gratuite Render** : le service s'endort après 15 min sans visite (≈ 1 min pour se réveiller) et son disque est effacé à chaque redémarrage — vidéos, commentaires et abonnements enregistrés dans `data/` disparaissent alors. Suffisant pour une démonstration ; pour garder les données il faut un disque persistant (offre payante) ou un stockage externe.

## Fonctionnalités réelles

| Fonction | Où |
| --- | --- |
| Connexion Pi (`Pi.authenticate`, scopes `username` + `payments`) | `contexts/pi-auth-context.tsx` |
| Téléversement de vidéo (envoi en flux, progression réelle, annulation) | `components/upload-form.tsx`, `app/api/videos/[id]/file` |
| Miniature automatique (extraite de la vidéo) ou personnalisée | `lib/video-client-utils.ts`, `app/api/videos/[id]/thumbnail` |
| Lecture en streaming avec saut dans la vidéo (HTTP `Range`) | `components/video-player.tsx`, `app/api/videos/[id]/stream` |
| Shorts (vidéos < 2 min), recherche, catégories, tendances | `app/shorts`, `app/search`, `app/page.tsx` |
| Chaînes, « Mes vidéos », modification et suppression | `app/channel`, `app/my-videos`, `app/video/[id]/edit` |
| Commentaires (publier, supprimer) | `components/comment-section.tsx` |
| Dons en Pi (`Pi.createPayment`) + enregistrement côté serveur | `components/donation-modal.tsx`, `app/api/payments/*` |
| Abonnement premium, essai gratuit 7 jours, vidéos premium | `components/premium-gate.tsx`, `components/settings/premium-settings.tsx`, `lib/server/premium.ts`, `app/api/me/plan`, `app/api/creators/[uid]/*`, `app/api/videos/[id]/access` |
| Reprise des paiements restés incomplets | `app/api/payments/incomplete` |
| Politique de confidentialité publique | `/privacy` |
| Abonnements, profils (bio), recherche de personnes | `app/people`, `components/follow-button.tsx`, `app/api/users/*` |
| Fil de publications, réactions 🙏 Amen / ❤️ / 😊 / 🙌, commentaires | `app/community`, `components/post-*.tsx`, `app/api/posts`, `app/api/reactions` |
| **Mur de prière** : « Je prie », prière anonyme, « Exaucée » + témoignage | `components/post-card.tsx`, `app/api/posts/[id]` |
| Notifications (abonné, réaction, commentaire, don, prière exaucée) | `app/notifications`, `app/api/notifications` |
| **Messagerie privée chiffrée de bout en bout** | `app/messages`, `components/chat-view.tsx`, `lib/e2ee.ts` |
| Messages éphémères, « Vu », « écrit… », supprimer pour tous | `app/api/messages/*` |
| Code de sécurité, alerte de changement de clé, sauvegarde de clé | `lib/e2ee.ts`, `components/key-*.tsx` |
| Envoyer une vidéo en privé | `components/send-privately-dialog.tsx` |
| Blocage, signalement, modération | `app/api/users/[uid]/block`, `app/api/reports`, `app/moderation` |

## Architecture

```
Navigateur (Pi Browser)                         Serveur Next.js (Node)
──────────────────────                          ──────────────────────
Pi SDK  ── Pi.authenticate ──► jeton Pi
        ── Authorization: Bearer <jeton> ─────► verifyPiUser() ─► GET api.minepi.com/v2/me
XHR PUT fichier ─────────────────────────────► /api/videos/[id]/file ─► DATA_DIR/videos/<id>.bin (flux)
<video src=/api/videos/[id]/stream> ◄──206─── Range + fs.createReadStream
Pi.createPayment ─► /api/payments/approve  ──► vérifie user/montant/vidéo ─► Pi /approve (PI_API_KEY)
                 ─► /api/payments/complete ──► vérifie txid ─► Pi /complete + enregistre le don
```

Stockage : `DATA_DIR/db.json` (métadonnées, commentaires, dons) + `DATA_DIR/videos` + `DATA_DIR/thumbs`.
Les écritures sont sérialisées et atomiques (fichier temporaire puis renommage).

### Messagerie privée : comment elle protège vos échanges

```
Appareil d'Alice                         Serveur                         Appareil de Bob
────────────────                         ───────                         ───────────────
clé privée A (reste ici)                 clé publique A, clé publique B  clé privée B (reste ici)
secret = ECDH(privée A, publique B)  ──► ne voit que : qui → qui, quand,  secret = ECDH(privée B, publique A)
chiffre en AES-256-GCM                   et un bloc chiffré illisible    déchiffre
```

- Chaque appareil génère sa paire de clés ECDH P-256 ; la clé **privée** est stockée dans l'IndexedDB de l'appareil et n'est jamais envoyée (le serveur refuse même d'en recevoir une).
- Le serveur stocke `{expéditeur, destinataire, heure, IV, texte chiffré}`. **Il ne peut pas lire le contenu.** Un tiers n'a accès ni à la conversation ni à son contenu (contrôle côté serveur *et* chiffrement).
- **Code de sécurité** (12 groupes de 5 chiffres) à comparer avec le correspondant ; **alerte** si la clé d'un contact change.
- **Messages éphémères** : le compte à rebours démarre à la lecture ; le serveur supprime le message à l'échéance.
- **Sauvegarde de clé** protégée par phrase secrète (PBKDF2 600 000 itérations + AES-GCM) pour changer de téléphone. Sans sauvegarde, un téléphone perdu = historique perdu (et nous ne pouvons rien y faire : c'est le principe).

Limites assumées : pas de « forward secrecy » (clé statique) ; un serveur malveillant pourrait remplacer une clé publique (d'où le code de sécurité) ; les **métadonnées** (qui écrit à qui, quand) sont visibles du serveur ; les messages ne peuvent pas être examinés pour abus (on **signale la personne**, pas le message) ; pas de messages de groupe pour l'instant.

### Anonymat des prières
Une prière anonyme n'expose ni uid ni pseudo : ni dans le fil, ni dans le profil, ni dans le fil « Abonnements », ni dans les commentaires de l'auteur, ni dans les notifications. Les administrateurs de la plateforme peuvent identifier l'auteur dans la base en cas d'abus (indiqué dans la politique de confidentialité).

### Sécurité
- Chaque action d'écriture exige un jeton Pi **vérifié côté serveur** ; seul le propriétaire modifie/supprime sa vidéo.
- Le vrai type du fichier est contrôlé sur les premiers octets (MP4/MOV/WebM, JPEG/PNG/WebP), pas sur l'extension.
- Taille limitée (`MAX_VIDEO_MB`, 1024 par défaut), identifiants en UUID (pas de traversée de répertoire).
- Limites anti-abus : 5 envois en attente par utilisateur, 1 commentaire / 5 s, 1 vue / 30 min par client.
- Les paiements sont validés côté serveur (propriétaire, montant 0,1–100 π, vidéo existante qui accepte les dons, txid).

## Démarrage

```bash
pnpm install
cp .env.example .env.local   # renseigner PI_API_KEY
pnpm dev
```

L'authentification et les paiements ne fonctionnent que dans **Pi Browser** (ou avec le sandbox Pi).

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `PI_API_KEY` | Clé serveur de l'app Pi (Developer Web Console). Obligatoire pour les paiements. Jamais côté client. |
| `DATA_DIR` | Dossier de stockage (vidéos, miniatures, base JSON). **Doit être un disque persistant.** |
| `MAX_VIDEO_MB` | Taille maximale d'une vidéo en Mo (défaut 1024). |
| `ADMIN_PI_UIDS` | Liste d'uid Pi (séparés par des virgules) autorisés à accéder à `/moderation`. Vérifié côté serveur. |

## Déploiement — à lire

Les vidéos sont écrites sur le disque du serveur. Il faut donc un **serveur Node avec disque persistant**
(VPS, Railway, Render, Fly.io avec volume, etc.) : `pnpm build && pnpm start`, avec `DATA_DIR` pointant sur le volume.

- **Vercel / hébergement serverless : non adapté en l'état** (disque éphémère, corps de requête limité à ~4,5 Mo).
  Dans ce cas, il faut brancher un stockage objet (S3/R2/Vercel Blob) à la place de `lib/server/store.ts` et `lib/server/files.ts`.
- Derrière un proxy (nginx, etc.), autoriser les gros envois (`client_max_body_size`) et désactiver la mise en tampon des réponses vidéo.
- Sauvegarder régulièrement `DATA_DIR`.

## Limites connues

- **Abonnements premium** : comme les dons, le paiement est reçu par l'application ; le reversement aux créateurs n'est pas automatisé (les abonnements sont enregistrés dans `db.json`, table `subscriptions`).
- **Dons** : ils sont reçus par l'application (paiement utilisateur → app). Le reversement aux créateurs (app → utilisateur) n'est pas automatisé ; les dons sont seulement enregistrés et attribués dans `db.json`.
- **Direct (live)** : non implémenté (page « bientôt disponible »). Un vrai direct demande un serveur média (RTMP/WebRTC : LiveKit, Mux, Cloudflare Stream…).
- **Transcodage** : les vidéos sont servies telles quelles. Préférer le MP4 H.264 (lecture universelle) ; le WebM et le MOV dépendent du navigateur.
- **Base JSON** : adaptée à un hackathon / démarrage, pas à une forte charge (passer à SQLite ou PostgreSQL ensuite).
- **Réglages du profil** (`/settings`) : toujours enregistrés localement dans le navigateur.
- **Temps réel par interrogation** (toutes les 2,5 s dans une conversation, 15 s pour les pastilles) : pas de notifications « push » quand l'app est fermée.
- **Messagerie** : texte et partage de vidéo uniquement (pas encore de photos, notes vocales ni groupes).
- **Passage à l'échelle** : la base reste un fichier JSON en mémoire + disque. Très bien pour un lancement, mais à remplacer par PostgreSQL/SQLite avant une forte audience (plusieurs milliers d'utilisateurs actifs). Un seul processus serveur à la fois.
- **Modération** : les signalements sont examinés à la main dans `/moderation`. Aucune détection automatique de contenu.

## Avant de soumettre

- Vérifier `SANDBOX` dans `lib/system-config.ts` (fichier généré par App Studio ; `false` = production).
- Lancer `pnpm typecheck` ; `next.config.mjs` ignore encore les erreurs TypeScript au build (`ignoreBuildErrors`), à retirer une fois le typage propre.
- Logo : les logos PNG volumineux ont été retirés de ce paquet (limite de 1 Mo du zip App Studio). Les SVG sont conservés dans `public/` ; exportez un PNG 512×512 depuis `public/logo-icon.svg` pour la Developer Web Console.
- Relire `/privacy` et l'adresse de contact.
- Tester un don réel dans Pi Browser, et une vidéo de bout en bout (envoi → lecture → commentaire).

## Identité visuelle

Le logo représente un **bouton lecture** surmonté de **rayons dorés dont la longueur suit une onde sonore** : une lumière qui se lève (contenus édifiants), une symphonie (le son), une vidéo (le streaming). Couleurs : bleu royal `#2447C9` / marine `#0E1B5C` et dégradé or `#FDE047 → #F59E0B → #CA8A04`. Police du nom : Poppins Bold (déjà convertie en courbes dans les SVG).

| Fichier (`public/`) | Usage |
| --- | --- |
| `logo-icon.svg` (à exporter en PNG 512×512) | **Logo de l'application** (Developer Web Console Pi, réseaux sociaux) |
| `logo-icon.svg` | Icône vectorielle à coins arrondis |
| `logo-horizontal.svg` / `-dark.svg` | En-tête, documents (fond clair / fond sombre) |
| `logo-stacked.svg` / `-dark.svg` | Écran de démarrage, présentations |
| `icon.svg`, `icon-light/dark-32x32.png`, `icon-192.png` | Favicon et icônes d'application (version simplifiée pour les petites tailles) |
| `apple-icon.png` | Icône iOS (plein cadre : iOS arrondit lui-même les coins) |
