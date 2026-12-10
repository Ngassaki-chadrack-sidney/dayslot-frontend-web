import type { Metadata } from "next";

import { LegalList, LegalSection, LegalShell } from "@/components/legal-shell";

export const metadata: Metadata = {
  title: "Conditions d'utilisation",
  description:
    "Les conditions d'utilisation de dayslot : compte, usage acceptable, calendriers connectés et responsabilités.",
};

export default function TermsPage() {
  return (
    <LegalShell title="Conditions d'utilisation" updatedAt="10 décembre 2026">
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[13px] text-amber-900 dark:text-amber-200">
        Version provisoire destinée à la configuration de l&apos;écran de
        consentement Google OAuth. Fais relire ce document avant une publication
        officielle.
      </div>

      <p>
        Bienvenue sur dayslot. En créant un compte ou en utilisant le service,
        tu acceptes les présentes conditions. Si tu n&apos;es pas d&apos;accord,
        n&apos;utilise pas dayslot.
      </p>

      <LegalSection title="1. Le service">
        <p>
          dayslot est un planificateur personnel qui réunit une todo list, un
          calendrier et une timebox. Le service est proposé gratuitement, sans
          abonnement ni carte bancaire. Nous pouvons faire évoluer ses
          fonctionnalités.
        </p>
      </LegalSection>

      <LegalSection title="2. Ton compte">
        <LegalList>
          <li>
            Tu dois fournir des informations exactes et garder ton mot de passe
            confidentiel.
          </li>
          <li>
            Tu es responsable de l&apos;activité effectuée depuis ton compte.
            Préviens-nous sans délai en cas d&apos;usage non autorisé.
          </li>
          <li>
            Une seule personne par compte. Les comptes sont personnels et ne
            doivent pas être partagés ni revendus.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="3. Usage acceptable">
        <p>Tu t&apos;engages à ne pas :</p>
        <LegalList>
          <li>
            utiliser dayslot à des fins illégales ou pour porter atteinte aux
            droits d&apos;autrui ;
          </li>
          <li>
            tenter de contourner les mesures de sécurité, d&apos;accéder aux
            données d&apos;autres utilisateurs ou de perturber le service ;
          </li>
          <li>
            envoyer du contenu malveillant, du spam, ou automatiser un accès
            abusif au service ;
          </li>
          <li>
            utiliser le service pour stocker ou diffuser du contenu illicite.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="4. Ton contenu">
        <p>
          Tu conserves la propriété des tâches, notes, listes et autres contenus
          que tu crées. Tu nous accordes une licence limitée pour héberger,
          traiter et afficher ce contenu dans le seul but de fournir le service.
          Tu garantis disposer des droits nécessaires sur les contenus que tu
          importes.
        </p>
      </LegalSection>

      <LegalSection title="5. Calendriers tiers (Google, Apple)">
        <p>
          Tu peux connecter un calendrier Google ou Apple/iCloud. En le faisant,
          tu autorises dayslot à lire les événements nécessaires à
          l&apos;affichage et, si tu l&apos;actives, à écrire tes tâches
          timeboxées dans le calendrier choisi.
        </p>
        <LegalList>
          <li>
            L&apos;utilisation de ces services est aussi soumise à leurs propres
            conditions et politiques de confidentialité.
          </li>
          <li>
            Tu peux déconnecter un calendrier à tout moment ; nous cessons alors
            la synchronisation et supprimons les données de calendrier associées
            côté dayslot.
          </li>
          <li>
            Nous ne sommes pas responsables d&apos;une indisponibilité,
            d&apos;une modification ou d&apos;une perte de données survenant
            chez le fournisseur de calendrier.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="6. Disponibilité et modifications">
        <p>
          Nous nous efforçons de maintenir dayslot disponible, mais le service
          est fourni « en l&apos;état », sans garantie de disponibilité continue
          ni d&apos;absence d&apos;erreurs. Nous pouvons suspendre ou modifier
          tout ou partie du service, notamment pour maintenance.
        </p>
      </LegalSection>

      <LegalSection title="7. Limitation de responsabilité">
        <p>
          Dans les limites permises par la loi, dayslot ne saurait être tenu
          responsable des dommages indirects, des pertes de données, de revenus
          ou d&apos;opportunités résultant de l&apos;utilisation ou de
          l&apos;impossibilité d&apos;utiliser le service. Tu es invité à
          conserver des sauvegardes de tes informations importantes.
        </p>
      </LegalSection>

      <LegalSection title="8. Résiliation">
        <p>
          Tu peux supprimer ton compte à tout moment. Nous pouvons suspendre ou
          résilier un compte en cas de violation des présentes conditions ou
          d&apos;usage abusif. Les dispositions qui doivent survivre à la
          résiliation (propriété intellectuelle, limitation de responsabilité)
          continuent de s&apos;appliquer.
        </p>
      </LegalSection>

      <LegalSection title="9. Propriété intellectuelle">
        <p>
          dayslot, son nom, son interface et ses éléments graphiques nous
          appartiennent. Tu ne peux pas les copier ni les réutiliser sans
          autorisation, en dehors des usages prévus par le service.
        </p>
      </LegalSection>

      <LegalSection title="10. Droit applicable">
        <p>
          Les présentes conditions sont régies par le droit applicable au siège
          de l&apos;éditeur de dayslot. En cas de litige, nous t&apos;invitons à
          nous contacter d&apos;abord afin de trouver une solution amiable.
        </p>
      </LegalSection>

      <LegalSection title="11. Contact">
        <p>
          Pour toute question sur ces conditions :{" "}
          <a
            className="font-medium text-primary underline underline-offset-4"
            href="mailto:support@dayslot.app"
          >
            support@dayslot.app
          </a>
          .
        </p>
      </LegalSection>
    </LegalShell>
  );
}
