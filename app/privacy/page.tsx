import Link from "next/link"

export const metadata = {
  title: "Privacy Policy – Symphonytube",
  description: "How Symphonytube handles your data when you sign in with Pi Network.",
}

const CONTACT_EMAIL = "symphonygroup01@gmail.com"

export default function PrivacyPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      <Link href="/" className="text-sm text-primary hover:underline">
        ← Symphonytube
      </Link>

      <article className="space-y-4">
        <h1 className="text-2xl font-bold">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: December 2026</p>

        <h2 className="text-lg font-semibold pt-2">What we collect</h2>
        <ul className="list-disc pl-6 space-y-1 text-sm">
          <li>
            <strong>Pi Network identity:</strong> when you sign in, we receive your Pi username and a Pi access token
            through the Pi SDK. We use them only to identify your account in Symphonytube.
          </li>
          <li>
            <strong>Content you create:</strong> channel information, video details, comments and settings you enter in
            the app.
          </li>
          <li>
            <strong>Social activity:</strong> your public profile (Pi username, optional bio), the people you follow,
            posts, prayer requests, reactions and comments you publish, and the reports you send.
          </li>
          <li>
            <strong>Private messages:</strong> messages are end-to-end encrypted on your device. We store only the
            encrypted content, the sender, the recipient and the time. We cannot read them. Your private key never leaves
            your device; we store only your public key.
          </li>
          <li>
            <strong>Payments:</strong> when you make a donation, the payment is processed by Pi Network. We receive the
            payment identifier, transaction id, amount and the optional message you write. We never see your wallet
            passphrase or private keys.
          </li>
        </ul>

        <h2 className="text-lg font-semibold pt-2">How we use it</h2>
        <p className="text-sm">
          To let you sign in, publish and watch content, process the donations you choose to make, and keep the service
          secure. We do not sell your personal data and we do not use it for advertising.
        </p>

        <h2 className="text-lg font-semibold pt-2">Storage</h2>
        <p className="text-sm">
          Some preferences and content details are stored on your device (browser storage) and on the Symphonytube
          backend. Payment records are kept as long as needed to verify and account for donations.
        </p>

        <h2 className="text-lg font-semibold pt-2">Private messages and anonymity</h2>
        <p className="text-sm">
          Only you and the person you write to can read your messages. If you lose your device without a key backup, your
          old messages cannot be recovered by anyone. Disappearing messages are deleted from our servers after the timer
          set by the sender, which starts when the message is read. Because messages are encrypted, they cannot be
          reviewed for abuse: you can block or report the person instead. Anonymous prayer requests hide your name from
          other members; platform administrators can still identify the author in case of abuse.
        </p>

        <h2 className="text-lg font-semibold pt-2">Your choices</h2>
        <p className="text-sm">
          You can change your profile and privacy settings in the app at any time, and you can ask us to delete your
          data by writing to{" "}
          <a className="text-primary hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>

        <h2 className="text-lg font-semibold pt-2">Children</h2>
        <p className="text-sm">Symphonytube is not directed to children under 13.</p>
      </article>

      <article className="space-y-4 border-t pt-8">
        <h2 className="text-xl font-bold">Politique de confidentialité (résumé)</h2>
        <p className="text-sm">
          Symphonytube reçoit votre nom d&apos;utilisateur Pi et un jeton d&apos;accès via le SDK Pi uniquement pour
          vous identifier. Les paiements (dons) sont traités par Pi Network : nous recevons l&apos;identifiant du
          paiement, la transaction, le montant et votre message facultatif, jamais vos clés privées. Vos messages privés
          sont chiffrés de bout en bout sur votre appareil : nous ne pouvons pas les lire. Nous ne vendons pas vos données. Pour toute demande de suppression ou question : {CONTACT_EMAIL}.
        </p>
      </article>
    </main>
  )
}
