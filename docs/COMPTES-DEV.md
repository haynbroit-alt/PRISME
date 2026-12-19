# Comptes développeur — solutions sans dépense non validée (vérifié 2026-12-19)

## Gratuit maintenant, déjà en œuvre
- **PWA installable** : https://prisme-98v.pages.dev/ (Cloudflare Pages, manifest + service worker). Android : « Ajouter à l'écran d'accueil ». iOS Safari : Partager → « Sur l'écran d'accueil ». Aucun compte store.
- **Expo EAS Free** : 0 $/mois, 15 builds Android + 15 builds iOS/mois, file basse priorité, timeout 45 min, aucun dépassement facturable (source : page tarifs Expo, relevée déc. 2026). `apps/mobile/eas.json` prêt ; compte Expo gratuit à créer par Lhassan (identité), aucun paiement.
- **GitHub Actions** : builds Android APK/AAB gratuits sur dépôt public ; workflow prêt localement (`.github/workflows/android.yml`), mais l'app Muse n'a pas la permission workflows (403 prouvé) — Lhassan peut coller le fichier via l'interface GitHub, ou autoriser la permission Workflows de l'app.
- **Distribution directe APK** : GitHub Releases du dépôt public, gratuit, installation manuelle Android.
- **F-Droid** : gratuit, dépôt libre requis, revue manuelle ; piste ultérieure.

## Payant, préparé, NE PAS payer sans le oui de Lhassan
- **Google Play** : 25 USD une fois, aucun renouvellement (aide officielle Play Console). Compte personnel : test fermé 12 testeurs pendant 14 jours avant production. Dossier prêt : app.json, eas.json, conformité, captures à produire.
- **Apple Developer** : 99 USD/an (page officielle Apple, prix local en France à l'inscription). Débloque TestFlight + App Store. Sans compte : PWA iOS installable ci-dessus.
- Première année les deux stores : 124 USD, puis 99 USD/an. Aucun paiement effectué, aucune inscription payante.

## Ordre recommandé
1. PWA + APK direct (0 €) → premiers utilisateurs. 2. EAS Free builds. 3. Google Play 25 $ sur oui explicite. 4. Apple 99 $/an seulement quand iOS rapporte.
