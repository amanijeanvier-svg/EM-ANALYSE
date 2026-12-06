# EA Value Pro — EA-VALUE 3.0.0

PWA d'analyse sportive (football, basketball). Moteur statistique, **pas de « fausse IA »** : STATISTICAL MODEL · MODEL ENGINE · DECISION ENGINE. Il préfère NO BET à un faux signal et DATA UNAVAILABLE à une donnée inventée.

## Démarrage
Servir le dossier en HTTP(S) (service worker requis) puis ouvrir `index.html`. Ex. : `npx serve .` ou `python3 -m http.server`.
Nouvel onglet **Pro 3.0** : ANALYSE · MARCHÉS · DÉCISION · HISTORIQUE · MODEL LAB · BANKROLL. Les onglets historiques (Genèse, Basket Analyse, Histoire, Bets, Communauté, Classement…) sont conservés.

## Utiliser Pro 3.0
1. Choisir le sport et le mode (VALUE ou HIGH PROBABILITY). FAST MODE pour un téléphone faible (2 000 simulations, animations coupées).
2. ANALYSE : saisir équipes, moyennes de buts (foot) ou pace/ORtg/DRtg (basket). Effectif / Fatigue / Rotation : 🟢🟡🟠🔴 ou ⚪ « Je ne sais pas » (= information manquante, jamais « normal »). Les champs facultatifs (saison précédente, xG, statistiques des absents, dates des derniers matchs) rendent le calcul plus précis.
3. MARCHÉS : saisir les cotes (facultatif). Elles ne changent jamais la probabilité du modèle.
4. DÉCISION : BET / CHECK / NO BET, commentaire (pour/contre/risques/prix), qualité des informations, evidence ledger. « Enregistrer dans EA Memory » fige la prédiction.
5. HISTORIQUE : saisir cote de clôture et résultat après le match → ROI, CLV, mémoire par compétition/marché.
6. MODEL LAB : statut des modèles, calibration, backtest walk-forward, Model Health, Auto Discovery (expérimental), réglages.
7. BANKROLL : mise indicative et simulateur (toujours « SIMULATION — NOT A GUARANTEE »).

## Sauvegarde
L'export/import JSON existant inclut désormais EA Memory et les réglages Pro (`ea_pro_*`). Les migrations de stockage font un backup avant chaque étape et restaurent automatiquement en cas d'échec.

## Tests
```
node tests/run.js          # fonctions historiques de index.html (31)
node tests/run-pro.js      # modules EA 3.0 (120)
node tests/static-audit.js # audit statique
PLAYWRIGHT_PATH=<chemin>/playwright node tests/ui-mobile.js   # navigateur, 360/375/390/412/768 px
```

## Déploiement
Incrémenter `CACHE_NAME` du service worker à chaque publication (actuellement `ea-cabinet-cache-v48`). Documentation : `MODEL_DOCUMENTATION.md`, `AUDIT_REPORT.md`, `CHANGELOG.md`, `TEST_REPORT.md`.

## Basketball V2
Basket Analyse affiche maintenant le panneau « Analyse V2 — distribution unique » (voir CHANGELOG, EA-BK2). Tests : `node tests/run-bk2.js` ; navigateur : `PLAYWRIGHT_PATH=<chemin>/playwright node tests/ui-bk2.js`.

## Tendances (EA TREND LAYER) — Genèse
Les scores saisis (série, domicile/extérieur, H2H) alimentent maintenant aussi une couche « analyse humaine » : taux de BTTS, +1.5/+2.5/+3.5, clean sheets, séries d'invincibilité/de nuls, H2H. Poids plafonné à 40 %, proportionnel à la taille de l'échantillon ; le modèle reste la base. Chaque pari affiche « Modèle · Tendances → final » et un badge ✅/⚠️/➖. Nouveau sélecteur **Profondeur d'effectif** par équipe. Détail : CHANGELOG.md.

## Compétition européenne — matchs de la compétition (EA EURO SCORES)
Quand le type de match est « Compétition européenne », un bloc dédié s'ouvre dans la saisie des scores : saisissez-y les matchs déjà joués DANS la compétition (Ligue des Champions, Europa…) avec la journée, le lieu et le score. Ils sont traités à part des scores de championnat (non comparables entre ligues) et alimentent les λ, l'écart de force, les tendances et les commentaires. Détail : CHANGELOG.md.

## Marchés Genèse et combinés (EA GENESE MARKETS)
Après « Générer le verdict », ouvrez « Tous les marchés calculés par Genèse » sous les paris retenus : probabilités et cotes justes (théoriques) de tous les marchés, avec saisie optionnelle d'une cote bookmaker. Les combinés sont dans Bets → Combinés, sans ressaisie (2 matchs distincts minimum). Tests : `node tests/run-markets.js`. Détail : CHANGELOG.md.

## Coupes d'Europe : rotation, enjeu, verdict « aucune valeur » (EA EURO CONTEXT)
Dans Genèse, choisissez « Compétition européenne » : sous les matchs saisis, le bloc « Contexte du match » permet d'indiquer pour chaque équipe la rotation probable et l'enjeu. Laissé vide, il n'a aucun effet. Sous les paris retenus, un encadré dit clairement s'il existe de la valeur (selon les cotes que vous saisissez) ou « Aucune valeur détectée : pas de pari ». Tests : `node tests/run-euro.js`.

## Contexte du match pour tous les championnats
Le bloc « Contexte du match » (enjeu et rotation par équipe) fonctionne désormais pour tous les matchs de football. Chaque situation d'enjeu a une gravité de 1 à 5 qui pondère son effet. Laissé vide : aucun effet.

## Mon suivi (Bets › 📒 Mon suivi)
Notez chaque pari avec la cote et la mise réelles, puis réglez-le. Le journal calcule votre bénéfice, votre rendement et votre taux de réussite par type de pari et selon que le pari vient de l'application ou de vous. Aucune conclusion avant 200 paris réglés.

## Force des adversaires et Lecture du match
Dans la saisie des séries, touchez un score pour noter l'adversaire : 🟢 faible, 🟡 moyen, 🔴 fort (⚪ = non noté, aucun effet). Après « Générer le verdict », le panneau « Lecture du match » classe les marchés par solidité et donne la cote minimale conseillée pour chacun. Il ne dit pas qu'un pari est gagnant.

## Stats dans la force des équipes
xG, tirs cadrés et possession entrent désormais dans l'indice de force (xG le plus, possession très peu). Un xG saisi sans xGA adverse est maintenant utilisé. Sans aucune stat saisie, le calcul est inchangé.

## Europe : recadrage des scores de championnat
Dans le bloc « Compétition européenne », indiquez le niveau du championnat de chaque équipe (ou saisissez leur Elo). Les scores de championnat pèsent, mais l'Elo ou le niveau les recadre : une équipe en méforme dans un grand championnat n'est pas jugée plus faible qu'une équipe en forme d'un petit championnat. L'Elo saisi est toujours prioritaire.

## Basket : projection de la marge corrigée
Le moteur basket projette désormais une marge en points, rétrécie quand il y a peu de matchs, avec plafond. Fini les scores démesurés (149-80) et les 99 % : voir CHANGELOG.md. Tests : `node tests/run-basket.js`.

## Profil de risque (🛡️ ⚖️ 🔥 🚀) et coupons par cote cible
Choisissez votre profil avant « Générer le verdict » (ou dans la Lecture du match) : EA donne alors, pour chaque marché, la ligne qui correspond à votre profil, toujours dans le sens de ce que le match annonce. Dans Bets › Combinés, les « coupons par cote cible » proposent le coupon le plus probable pour une cote visée de 2, 3, 5 ou 10. Les jauges de maturité mesurent désormais l'honnêteté des probabilités, la calibration des combinés et votre rendement réel.

## Fiche de match (Recherche) et effets visuels
Dans Recherche, tapez les deux équipes (dans n'importe quel ordre) : le match analysé s'affiche en fiche (deux scores, corners, les deux marquent validé par l'historique, vainqueur, tirs cadrés, V1 / X / V2). Le bouton ✨ en haut règle les effets visuels : léger (défaut), MAX ou off.

## Tirs : 7 paris retenus
Dans les champs avancés, saisissez les **tirs cadrés**, les **tirs totaux** et les **corners** moyens de chaque équipe. EA propose alors 7 paris (au lieu de 5) dont un total de tirs d'UNE équipe et un total de tirs des DEUX équipes. Sans saisie, aucun pari de tirs n'est inventé. Les probabilités viennent d'une loi qui tient compte de la variation réelle des tirs (dispersion provisoire, non calibrée). Après le match, saisissez les tirs réels pour vérifier les paris. Tests : `node tests/run-shots.js`, `python3 tests/browser-shots.py`.

## Base de saison et sauvegarde
Voir `GUIDE-BASE-ET-SAUVEGARDE.md` (pas à pas, en français simple). Résumé : 16 championnats depuis football-data.co.uk, mise à jour quotidienne par GitHub Actions (`data/season-base.json`), chargement automatique dans EA DATABASE, bouton « Envoyer » pour sauvegarder hors du navigateur. Tests : `node tests/run-fdata.js`, `node tests/run-builder.js`, `python3 tests/browser-safe.py`.
