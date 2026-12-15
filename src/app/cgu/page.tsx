import Link from "next/link";

export const metadata = { title: "CGU · Yak" };

export default function CguPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/" className="text-sm text-primary hover:underline">
        ← Retour
      </Link>
      <h1 className="mt-4 mb-6 text-2xl font-bold">
        Conditions générales d&apos;utilisation
      </h1>
      <div className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">
        <p>
          <strong>Service.</strong> Yak est un outil personnel de
          suivi hebdomadaire et de temps, fourni tel quel par Huser Networks,
          sans garantie de disponibilité ni d&apos;absence d&apos;erreur.
        </p>
        <p>
          <strong>Accès par clé.</strong> L&apos;accès repose exclusivement
          sur une clé générée par l&apos;utilisateur. L&apos;utilisateur est
          seul responsable de sa conservation. La perte de la clé entraîne la
          perte définitive des données, sans recours possible.
        </p>
        <p>
          <strong>Données.</strong> Les données sont chiffrées côté client ;
          l&apos;exploitant n&apos;y a pas accès et ne peut ni les restituer
          en clair, ni les modifier, ni les transférer.
        </p>
        <p>
          <strong>Usage.</strong> L&apos;utilisateur s&apos;engage à un usage
          raisonnable du service et s&apos;interdit toute tentative de
          compromission de l&apos;infrastructure.
        </p>
        <p>
          <strong>Évolution.</strong> Le service et les présentes conditions
          peuvent évoluer. Les modifications substantielles seront signalées
          dans l&apos;application.
        </p>
        <p>
          <strong>Droit applicable.</strong> Droit suisse. For : canton du
          Valais, Suisse.
        </p>
      </div>
    </main>
  );
}
