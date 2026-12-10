import type { Metadata } from "next";

import { LegalList, LegalSection, LegalShell } from "@/components/legal-shell";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Comment dayslot collecte, utilise et protège tes données, y compris les données de calendrier Google et Apple.",
};

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Politique de confidentialité"
      updatedAt="10 décembre 2026"
    >
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[13px] text-amber-900 dark:text-amber-200">
        Version provisoire destinée à la configuration de l&apos;écran de
        consentement Google OAuth. Fais relire ce document avant une publication
        officielle.
      </div>

      <p>
        dayslot (« dayslot », « nous ») est un planificateur personnel qui
        réunit une todo list, un calendrier et une timebox. Cette politique
        explique quelles données nous traitons, pourquoi, comment elles sont
        protégées, et quels sont tes droits. Elle s&apos;applique au site et à
        l&apos;application dayslot.
      </p>

      <LegalSection title="1. Responsable du traitement">
        <p>
          Le responsable du traitement est l&apos;éditeur de dayslot. Pour toute
          question relative à tes données personnelles, écris-nous à{" "}
          <a
            className="font-medium text-primary underline underline-offset-4"
            href="mailto:privacy@dayslot.app"
          >
            privacy@dayslot.app
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="2. Données que nous traitons">
        <p>Nous limitons la collecte au strict nécessaire pour le service.</p>
        <LegalList>
          <li>
            <span className="font-medium text-foreground">Compte :</span>{" "}
            adresse e-mail, mot de passe haché, et, si tu utilises la connexion
            Google ou Apple, les informations de profil de base transmises par
            le fournisseur (identifiant, e-mail, nom affiché). La connexion « Se
            connecter avec Google » ne donne aucun accès à tes calendriers.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Contenu du planificateur :
            </span>{" "}
            tâches, notes, listes, labels, estimations, horaires, timebox et
            préférences que tu crées dans dayslot.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Calendriers connectés :
            </span>{" "}
            si tu choisis de connecter un calendrier Google ou Apple/iCloud,
            nous lisons les événements (titre, date, heure, statut) pour les
            afficher dans ta timebox et, si tu l&apos;actives, écrire tes tâches
            timeboxées. Les jetons d&apos;accès OAuth sont stockés de façon
            chiffrée côté serveur. Pour les liens iCal publics, l&apos;URL du
            calendrier peut être conservée sur ton appareil.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Données techniques :
            </span>{" "}
            journaux de connexion, adresse IP, type de navigateur et
            d&apos;appareil, horodatages et erreurs, pour assurer la sécurité et
            le bon fonctionnement du service.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Cookies et stockage local :
            </span>{" "}
            un cookie de session pour l&apos;authentification, et le stockage
            local de ton navigateur pour le thème et les calendriers iCal.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="3. Finalités et bases légales">
        <LegalList>
          <li>
            Fournir le service et synchroniser tes données : exécution du
            contrat.
          </li>
          <li>Sécuriser le service et prévenir les abus : intérêt légitime.</li>
          <li>
            Connecter et synchroniser tes calendriers tiers : ton consentement,
            que tu peux retirer à tout moment en déconnectant le calendrier.
          </li>
          <li>
            Répondre à tes demandes de support : exécution du contrat ou intérêt
            légitime.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="4. Partage et sous-traitants">
        <p>
          Nous ne vendons jamais tes données et ne les utilisons pas pour la
          publicité. Nous faisons appel à des prestataires techniques qui
          traitent les données pour notre compte :
        </p>
        <LegalList>
          <li>
            <span className="font-medium text-foreground">Supabase</span> pour
            l&apos;hébergement de la base de données, l&apos;authentification et
            le stockage sécurisé.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Notre hébergeur web
            </span>{" "}
            pour servir l&apos;application.
          </li>
          <li>
            <span className="font-medium text-foreground">Google et Apple</span>{" "}
            uniquement lorsque tu connectes volontairement un calendrier, afin
            de lire ou d&apos;écrire les événements concernés.
          </li>
        </LegalList>
        <p>
          Ces prestataires peuvent traiter des données en dehors de l&apos;Union
          européenne ; nous nous appuyons alors sur les garanties appropriées
          (clauses contractuelles types).
        </p>
      </LegalSection>

      <LegalSection title="5. Utilisation des données Google">
        <p>
          L&apos;utilisation et le transfert par dayslot des informations reçues
          des API Google respectent la{" "}
          <a
            className="font-medium text-primary underline underline-offset-4"
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , y compris les exigences d&apos;utilisation limitée (« Limited Use
          »).
        </p>
        <LegalList>
          <li>
            Les données de calendrier Google sont utilisées uniquement pour
            afficher tes événements dans dayslot et, si tu l&apos;actives,
            synchroniser tes tâches timeboxées.
          </li>
          <li>
            Elles ne sont ni vendues, ni utilisées pour la publicité ou le
            profilage, ni transférées à des tiers en dehors de ce qui est
            nécessaire au service ou exigé par la loi.
          </li>
          <li>
            Aucun humain ne lit tes données de calendrier, sauf avec ton
            consentement explicite, pour la sécurité ou pour se conformer à la
            loi.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="6. Durée de conservation">
        <p>
          Tes données de compte et de planificateur sont conservées tant que ton
          compte existe. Les événements de calendrier mis en cache sont
          supprimés lorsque tu déconnectes le calendrier ou supprimes ton
          compte. Les journaux techniques sont conservés pour une durée limitée.
          Lorsque tu supprimes ton compte, nous supprimons ou anonymisons tes
          données dans un délai raisonnable, sauf obligation légale de
          conservation.
        </p>
      </LegalSection>

      <LegalSection title="7. Sécurité">
        <p>
          Les échanges sont chiffrés en transit (HTTPS). L&apos;accès aux
          données est isolé par utilisateur grâce à des règles de sécurité au
          niveau des lignes (RLS). Les jetons OAuth des calendriers sont stockés
          de façon chiffrée côté serveur. Malgré ces mesures, aucun système
          n&apos;est infaillible.
        </p>
      </LegalSection>

      <LegalSection title="8. Tes droits">
        <p>
          Conformément au RGPD, tu disposes des droits d&apos;accès, de
          rectification, d&apos;effacement, de limitation, d&apos;opposition et
          de portabilité. Tu peux aussi retirer à tout moment ton consentement
          pour les calendriers connectés.
        </p>
        <p>
          Pour exercer ces droits, écris à{" "}
          <a
            className="font-medium text-primary underline underline-offset-4"
            href="mailto:privacy@dayslot.app"
          >
            privacy@dayslot.app
          </a>
          . Tu peux également introduire une réclamation auprès de ta autorité
          de protection des données.
        </p>
      </LegalSection>

      <LegalSection title="9. Enfants">
        <p>
          dayslot n&apos;est pas destiné aux personnes de moins de 16 ans et
          nous ne collectons pas sciemment leurs données. Si tu penses
          qu&apos;un mineur nous a transmis des données, contacte-nous pour les
          supprimer.
        </p>
      </LegalSection>

      <LegalSection title="10. Modifications">
        <p>
          Nous pouvons mettre à jour cette politique. En cas de changement
          important, nous t&apos;en informerons dans l&apos;application ou par
          e-mail. La date de dernière mise à jour figure en haut de la page.
        </p>
      </LegalSection>

      <LegalSection title="11. Contact">
        <p>
          Une question ? Écris-nous à{" "}
          <a
            className="font-medium text-primary underline underline-offset-4"
            href="mailto:privacy@dayslot.app"
          >
            privacy@dayslot.app
          </a>
          . Pour le support :{" "}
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
