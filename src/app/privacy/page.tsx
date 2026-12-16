import Link from "next/link";

export const metadata = { title: "Confidentialité · Yak" };

export default function ConfidentialitePage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/" className="text-sm text-primary hover:underline">
        ← Retour
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-bold">
        Politique de confidentialité
      </h1>
      <div className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">
        <p>
          <strong>Aucune donnée personnelle n&apos;est collectée.</strong> POS
          Tracker ne demande ni nom, ni adresse e-mail, ni aucun identifiant
          personnel. Aucun compte n&apos;est créé.
        </p>
        <p>
          <strong>Chiffrement de bout en bout.</strong> Vos données (projets,
          tâches, temps) sont chiffrées dans votre navigateur avec une clé
          dérivée de votre clé d&apos;accès (AES-256-GCM). Le serveur ne
          reçoit et ne stocke que des blocs chiffrés, sans possibilité
          technique de les déchiffrer — y compris pour l&apos;administrateur.
        </p>
        <p>
          <strong>Votre clé, votre responsabilité.</strong> La clé
          d&apos;accès n&apos;est jamais transmise au serveur. En cas de
          perte, les données sont définitivement irrécupérables : il
          n&apos;existe aucune procédure de récupération.
        </p>
        <p>
          <strong>Données techniques.</strong> Comme tout service web, des
          journaux techniques minimaux (adresses IP, horodatages) peuvent
          être traités transitoirement par l&apos;infrastructure
          d&apos;hébergement à des fins de sécurité et d&apos;exploitation.
        </p>
        <p>
          <strong>Hébergement.</strong> Les données chiffrées sont hébergées
          en Suisse (Infomaniak Network SA). Aucun transfert vers des tiers,
          aucun traceur publicitaire, aucun cookie de suivi — seuls des
          réglages d&apos;affichage locaux (thème, taille de texte) sont
          conservés dans votre navigateur.
        </p>
        <p>
          Contact :{" "}
          <a
            href="https://huser.network"
            className="text-primary hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            Huser Networks
          </a>
          .
        </p>
      </div>
    </main>
  );
}
