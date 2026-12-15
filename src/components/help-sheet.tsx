"use client";

import {
  CalendarClock,
  CalendarDays,
  CircleDot,
  Copy,
  GripVertical,
  HelpCircle,
  Mic,
  MousePointerClick,
  MoveHorizontal,
  Plus,
  Search,
  Send,
  Keyboard,
  Type,
} from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { Kbd } from "@/components/kbd";

function Tip({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground/70" />
      <span className="text-muted-foreground [&_b]:font-medium [&_b]:text-foreground">
        {children}
      </span>
    </li>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="flex flex-col gap-2">{children}</ul>
    </section>
  );
}

// Small (?) entry point in the settings: a static tour of the gestures and
// shortcuts that nothing else in the UI announces.
export function HelpButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Astuces et gestes"
        title="Astuces et gestes"
        onClick={() => setOpen(true)}
        className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <HelpCircle className="size-4" />
      </button>
      {open && (
        <BottomSheet title="Astuces & gestes" onClose={() => setOpen(false)}>
          <div className="flex max-h-[65vh] flex-col gap-5 overflow-y-auto pb-2">
            <Section title="Partout">
              <Tip icon={Keyboard}>
                <Kbd>Tab</Kbd> complète le projet dans les formulaires :
                « acme fix drag » + <Kbd>Tab</Kbd> → projet <b>Acme</b>,
                titre « fix drag ».
              </Tip>
              <Tip icon={MousePointerClick}>
                <b>Double-clic</b> renomme : tâches, lignes de temps,
                environnements, séances et points de suivi.
              </Tip>
              <Tip icon={MoveHorizontal}>
                <b>Swipe ←</b> supprime, <b>swipe →</b> restaure ou archive,
                selon l&apos;écran.
              </Tip>
              <Tip icon={MousePointerClick}>
                Le <b>nom d&apos;un projet</b> (en couleur) ouvre sa page :
                tâches, suivi et temps réunis.
              </Tip>
              <Tip icon={Copy}>
                L&apos;icône <b>copier</b> d&apos;une carte met son contenu en
                liste à puces dans le presse-papiers ; <Kbd>shift</Kbd>
                +clic ou appui long copie en markdown (cases à cocher).
              </Tip>
              <Tip icon={Search}>
                <Kbd>/</Kbd> ou <Kbd>ctrl</Kbd>
                <Kbd>F</Kbd> ouvre la recherche ; <Kbd>Entrée</Kbd> ou{" "}
                <b>Ouvrir</b> déploie tous les résultats dans une page.
              </Tip>
              <Tip icon={Mic}>
                Le <b>micro</b> dicte dans les champs de saisie.
              </Tip>
              <Tip icon={Keyboard}>
                <Kbd>ctrl</Kbd>
                <Kbd>K</Kbd> liste les environnements, <Kbd>ctrl</Kbd>
                <Kbd>shift</Kbd>
                <Kbd>K</Kbd> bascule au suivant.
              </Tip>
            </Section>
            <Section title="Semaine">
              <Tip icon={CircleDot}>
                La <b>pastille</b> devant une tâche fait tourner la priorité
                (🟠 → 🔵 → aucune) ; le bouton de tri passe de par projet à par
                priorité puis par deadline, et s&apos;en souvient.
              </Tip>
              <Tip icon={CalendarClock}>
                Le <b>calendrier</b> d&apos;une tâche fixe sa deadline : orange
                le jour même, rouge une fois dépassée. Le tri par deadline les
                affiche en calendrier, par semaine, mois ou année : glisser une
                tâche sur un autre jour déplace sa deadline.
              </Tip>
              <Tip icon={GripVertical}>
                La <b>poignée</b> réordonne tâches et cartes ; maintenir une
                tâche au-dessus d&apos;une autre carte la change de projet.
              </Tip>
              <Tip icon={Plus}>
                Le <b>+</b> d&apos;une carte ouvre l&apos;ajout pré-rempli ;
                cocher une tâche propose d&apos;en loguer le temps.
              </Tip>
            </Section>
            <Section title="Temps">
              <Tip icon={Type}>
                Saisie libre « 1h30 projet libellé » — plusieurs lignes
                collées d&apos;un coup fonctionnent.
              </Tip>
              <Tip icon={Keyboard}>
                Dans la modal : « 1h25 acme réunion » + <Kbd>Tab</Kbd>
                <Kbd>Tab</Kbd> règle la durée libre puis le projet.
              </Tip>
              <Tip icon={CalendarDays}>
                Les flèches <b>‹ ›</b> de la modal choisissent le jour ciblé ;
                le <b>play</b> démarre le timer.
              </Tip>
              <Tip icon={GripVertical}>
                Glisse une ligne par sa poignée vers un autre jour — sur sa
                section ou sur une pastille LU–DI, même vide.
              </Tip>
            </Section>
            <Section title="Suivi">
              <Tip icon={Keyboard}>
                Pendant la saisie d&apos;un point, <Kbd>Tab</Kbd>
                l&apos;indente en sous-point, <Kbd>shift</Kbd>
                <Kbd>Tab</Kbd> le ressort.
              </Tip>
              <Tip icon={Send}>
                L&apos;icône <b>envoyer</b> transforme un point en tâche de la
                semaine courante.
              </Tip>
              <Tip icon={Type}>
                Dans le champ de séance, « nom du projet » + <Kbd>Tab</Kbd>
                choisit le projet sans cliquer les chips.
              </Tip>
            </Section>
          </div>
        </BottomSheet>
      )}
    </>
  );
}
