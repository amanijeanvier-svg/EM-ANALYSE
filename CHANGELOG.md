## EA BASE DE SAISON + PROTECTION DES DONNÉES (cache v48)
**Constat** : tout l'historique (287 matchs) était dans le stockage du navigateur ; « effacer les données de sites » le supprime entièrement. Il n'existait ni sauvegarde automatique, ni copie hors du navigateur, ni base de départ.
**Ajouté**
- `js/ea-fdata.js` (embarqué) : lit les CSV de football-data.co.uk (16 championnats : score, tirs, tirs cadrés, corners, fautes, cartons = jaunes + rouges). Possession / xG / coupes d'Europe : absents de cette source, jamais inventés.
- `tools/build-season-base.js` + `.github/workflows/update-base.yml` : GitHub télécharge chaque jour les fichiers et écrit `data/season-base.json` (un championnat en échec garde ses anciens matchs ; rien n'est écrit si tout échoue). `data/season-base.json` est livré VIDE : il se remplit au premier « Run workflow ».
- EA DATABASE : bloc « Base de saison » ; chargement automatique au démarrage si la base n'a jamais été chargée (ou après effacement) et rafraîchissement tous les 6 jours ; import de plusieurs fichiers CSV à la fois ; les matchs saisis par l'utilisateur ne sont jamais écrasés. Service worker : `data/` en réseau d'abord.
- Protection (`ea-safe`) : demande de stockage durable au navigateur ; rappel de sauvegarde (3 jours / 10 nouveaux matchs) ; bouton « Envoyer » (feuille de partage : Drive, WhatsApp, e-mail) ; proposition de restauration si aucune donnée ; conseil de nettoyage (« Images et fichiers en cache » seulement). L'export contient maintenant aussi les fiches, le journal « Mon suivi » et le profil de risque.
- Limites : le stockage durable n'empêche PAS un effacement manuel ; seule une copie hors du navigateur protège. Le workflow GitHub n'a pas pu être exécuté ici (pas d'accès réseau).
- Tests : `node tests/run-fdata.js` (17), `node tests/run-builder.js` (6, réseau simulé), `python3 tests/browser-safe.py` (18, navigateur : effacement simulé puis rechargement).

## EA TIRS — 7 paris retenus, tirs d'une équipe, tirs des deux équipes, loi corrigée (cache v47)
**Demande** : travail sérieux sur les tirs cadrés, les tirs totaux et les corners ; passer de 5 à 7 paris retenus en ajoutant le total de tirs d'UNE équipe et le total de tirs des DEUX équipes.
**Constat (code réel)** : un seul pari de tirs (tirs cadrés cumulés, Poisson) ; aucun champ pour les tirs totaux ; corners / tirs cadrés / cartons calculés par une loi de Poisson (variance = moyenne), qui annonce des probabilités trop sûres car ces statistiques varient davantage d'un match à l'autre.
**Ajouté / corrigé**
- Nouveau module pur `js/ea-shots.js` (embarqué, bloc `ea-shots`) : loi **binomiale négative** (variance = moyenne × dispersion) pour corners, tirs cadrés cumulés, cartons, tirs d'une équipe, tirs totaux. Dispersions PROVISOIRES (1,15 corners · 1,35 tirs cadrés cumulés · 1,30 tirs cadrés d'une équipe · 1,45 tirs totaux) : repères généraux, NON calibrés sur votre historique.
- Deux nouveaux champs de saisie : **Tirs totaux** de chaque équipe (moyenne).
- **7 paris retenus** (football). Pari 6 : tirs d'une équipe (équipe × tirs cadrés / tirs totaux, ligne choisie selon votre profil de risque). Pari 7 : tirs totaux des deux équipes. Cartons = premier sacrifié s'il y a plus de 7 candidats (comme avec 5). Basket inchangé (5).
- **Rien d'inventé** : sans moyenne saisie, pas de pari de tirs ; tirs totaux inférieurs aux tirs cadrés → paris « tirs totaux » refusés ; le total des deux équipes ne se déduit des totaux par équipe que si les DEUX sont saisis.
- Règlement : cases « tirs cadrés / tirs totaux réels » par équipe et pour les deux équipes (uniquement celles nécessaires aux paris retenus). Catalogue « tous les marchés » : lignes de corners / tirs / cartons calculées avec la même loi (cohérence avec les paris).
- **Limite assumée** : aucune application ne peut garantir 1 erreur sur 100 ; une ligne à ~55 % se perd 45 fois sur 100. Les moyennes saisies ne tiennent pas compte de l'adversaire (aucun champ « tirs concédés »).
- Tests : `node tests/run-shots.js` (26) et `python3 tests/browser-shots.py` (14, navigateur) ; non-régression `tests/browser-regression.py` 73/73 et 7 suites `run-*.js` inchangées.

## EA FICHE DE MATCH, RECHERCHE ET STYLE « JEU VIDÉO » (cache v46)
**Demande** : dans Recherche, afficher un match analysé comme la fiche manuscrite de l'utilisateur (deux scores prédits, total de corners, les deux marquent, vainqueur, total de tirs cadrés, V1 / X / V2) et ne donner comme probabilités que V1, X et V2 ; valider le BTTS avec des bases solides issues de tout le système ; donner un look jeu vidéo propre avec lumières.
- **Fiche de match** (`js/ea-fiche.js`, embarqué, bloc `ea-fiche`) affichée dans l'onglet Recherche (football). Une fiche est enregistrée à chaque analyse (`ea_fiches_v1`, 400 max, sur l'appareil) et complétée au règlement (score et stats finales) ; l'analyse du jour sans fiche et les anciens matchs réglés (TRACK) sont reconstruits et signalés « reconstruit ». Les équipes se tapent dans n'importe quel ordre.
- **Deux scores prédits** : les deux scores exacts les plus probables de l'analyse, en chiffres carrés lumineux.
- **Corners et tirs cadrés (fourchettes)** : l'estimation de l'application est retrouvée à partir de sa propre ligne (ex. « plus de 10,5 corners » à telle probabilité → moyenne par Poisson inversé), ou des moyennes saisies ; la fourchette est la zone de 3 valeurs la plus probable (ex. 8 – 10). « Non analysé » si les données manquent : rien n'est inventé.
- **Les deux marquent : OUI / NON validé par tout le système** (`bttsEvidence`) : le pourcentage du modèle est croisé avec (1) les séries saisies pour ce match, (2) l'historique de CHAQUE équipe dans tous les matchs déjà analysés et réglés, (3) les confrontations directes déjà analysées, (4) le championnat, (5) la fiabilité passée d'EA à ce niveau de probabilité (quand EA annonçait un niveau comparable, les deux ont marqué X fois sur Y). Verdict : OUI/NON confirmé (≥ 2 preuves concordantes), plutôt OUI/NON, ou Indécis (« ne pas parier le BTTS ») ; « modèle seul » si le système n'a pas encore assez de matchs réglés. Preuves détaillées en comptes (« 6 matchs sur 8 »), jamais en probabilités du modèle.
- **Seules probabilités affichées : V1, X, V2.** Après le match, la fiche affiche le résultat et des coches ✓ / ✗ sur chaque ligne.
- **Style jeu vidéo** : cadres HUD à quatre coins lumineux, éclair doré, relief et lueur sur les boutons (effet « touche »), champs lumineux au focus, lumière sur l'onglet actif, chiffres carrés à 7 segments d'après le croquis du « 2 », noms d'équipes en italique oblique d'après « Liverpool », « 2 » courbe pour V2. Bouton ✨ en haut : **léger** (défaut, lumières fixes, économe) · **MAX** (reflets animés, pulsations, scanlines) · **off**. Respecte « réduire les animations ».
- Tests : `node tests/run-fiche.js` (33 tests) et cas Recherche / fiche / effets de `tests/browser-regression.py`.

## EA PROFIL DE RISQUE, COUPONS PAR COTE CIBLE, MATURITÉ (cache v45)
**Constat (code réel)** : l'application choisissait toujours la ligne LA PLUS PROBABLE, donc la plus éloignée de ce que le match annonce.
- Total de buts : 3 lignes autour de l'espérance, gardée = celle à la plus forte probabilité → « moins de 5,5 » pour un match à 4,2 buts attendus ; même règle pour corners, tirs cadrés et cartons.
- Remplissages des 5 paris triés par probabilité décroissante (« plus de 1,5 », doubles chances à cote ≈ 1,2) ; victoire sèche remplacée par une double chance dès qu'il n'y avait pas de grand favori ; BTTS : toujours le côté le plus probable ; « Lecture du match » classée par solidité.
**Nouveau — profil de risque choisi par VOUS** (`js/ea-profile.js`, embarqué, bloc `ea-profile`) : 🛡️ Prudent (p ≥ 78 %) · ⚖️ Équilibré (62-78 %) · 🔥 Audacieux (48-62 %, défaut) · 🚀 Très audacieux (30-48 %). Sélecteur dans le formulaire Genèse et dans la Lecture du match (mémorisé). Pour chaque marché EA donne la ligne dont la probabilité du modèle est dans la fourchette du profil, au centre. S'applique aux 5 paris retenus (total de buts, BTTS, corners/tirs/cartons, remplissages, victoire sèche en profils audacieux) ; la Lecture se met à jour immédiatement.
- **Cohérence de direction obligatoire** : match ouvert (≥ 2,9 buts attendus) → uniquement des « plus de » et BTTS oui ; match fermé (≤ 2,5) → « moins de ». Échelle de buts étendue de 0,5 à 7,5. Aucun pari retenu sous 25 % de probabilité.
- **Lecture du match** : affiche « le match annonce environ X buts », l'échelle des probabilités « plus de 0,5 … 7,5 », puis les marchés les plus proches du profil choisi avec probabilité, probabilité résistante, cote juste (≠ cote bookmaker), cote minimale conseillée et comparaison avec la cote saisie.
- **Coupons par cote cible (2 / 3 / 5 / 10)** dans Bets › Combinés : EA cherche, parmi les matchs analysés aujourd'hui, le coupon de plus forte probabilité dont la cote totale atteint la cible (une jambe par match, au moins 2 matchs, 4 jambes max). Pour une même cote, moins de jambes plus audacieuses battent beaucoup de jambes prudentes (chaque jambe ajoute ≈ 6 % de marge). Cotes ESTIMÉES (marge type 6 %) tant que les vraies ne sont pas saisies : toujours signalées, avec l'EV correspondante.
- **Les trois jauges de maturité (BDEEA) revues** (`js/ea-maturity.js`) : elles mesuraient le volume et le TAUX DE RÉUSSITE, qui monte tout seul avec des paris très probables sans rapporter d'argent. Maintenant : jauge analyse = qualité des probabilités (score de Brier contre le hasard : les % annoncés étaient-ils honnêtes ?) + tendance de cette qualité ; jauge combinés = calibration (probabilité annoncée du coupon contre réussite réelle) + rendement réel du journal « Mon suivi » (cotes et mises réelles) ; jauge qualité des données inchangée. Sans assez de données : valeur neutre 50 % et dit explicitement. Aucun profil de risque ne peut gonfler ces jauges.
- Limites : l'audace n'améliore pas la précision (plus la probabilité est basse, plus on perd souvent) ; les fourchettes de profil et la marge de 6 % des cotes estimées sont des repères non calibrés ; basket non concerné.
- Tests : `node tests/run-profile.js` (36 tests) et cas profil / cote cible / maturité de `tests/browser-regression.py`.

## EA BASKET — correction complète du moteur de projection (cache v44)
**Symptômes** (captures de l'utilisateur) : Lakers 149,3 – Hawks 80,1, marge +69, victoire à 99 %, handicaps de −2,5 à −20,5 tous à 99 %, « gagne par 21+ » comme pari principal.
**Audit complet du moteur basket (saisie → projection → simulation → paris) ; causes trouvées et reproduites avec des données NBA réalistes**
1. **Ajustement multiplicatif hérité du football** (`totalAdj`, plafond dynamique de ± 18 à 60 % des points) : en basket 1 % de correction ≈ 2,3 pts de marge. Avec classement + Elo + face-à-face le moteur sortait **170 – 60** (marge +110) pour deux équipes réalistes ; sans aucune info supplémentaire, +27 au lieu de +5.
2. **Double comptage** : forme, face-à-face et défense adverse étaient déjà dans les points de base, puis recomptés dans l'ajustement ; le module de distribution (BK2) réinjectait encore l'écart de force une 2e fois.
3. **Indices saturés** : `computeGapComponents` (face-à-face, défense) est calibré pour des buts (0-3) : appliqué à des points (≈ 110) il valait ±1 pour la moindre différence de 6 pts.
4. **Aucune régression vers la moyenne** au-delà de 3 matchs : 6 matchs étaient pris à 100 %.
5. **Pénalités trop fortes** : blessure grave ×0,85 (−17 pts), fatigue forte ×0,90, doute sur l'effectif ×0,88.
6. **Équipe sans données** : 100 pts « neutres » arbitraires face à une équipe à 115 = faux écart de +15.
7. **Bruit gonflé** : `teamMissingExtra` +14 par équipe faisait monter l'écart-type de marge à 17-30 pts (réel ≈ 12-13) et aplatissait les probabilités.
8. **« Gagne par 21+ »** (tranche ouverte regroupant toute la queue) battait toujours les tranches fermées de 5 pts et devenait le « meilleur pari » même avec +5 de marge ; **« Score ≈ 110-110 »** ressemblait à un nul.
**Corrigé**
- Nouveau module pur `js/ea-basket.js` (embarqué dans `index.html`, bloc `ea-basket`) : projection de la **marge en points** : marge observée (base inchangée) → **rétrécie** par fiabilité n/(n+7) vers un a priori classement/Elo (0 si absent) → avantage du terrain +2 pts (0 sur terrain neutre / finale) → enjeu ± 1 pt → **plafond doux ≈ 25 pts** ; le total de points est conservé. Plus de double comptage (forme/H2H/défense restent dans la base ; l'écart de force n'est plus réinjecté dans BK2, qui ne rétrécit plus une 2e fois).
- Pénalités basket : blessure ×0,99 / 0,97 / 0,94, fatigue ×0,995 / 0,985 / 0,97, doute ×0,995 / 0,98 / 0,96 ; plafond doux final après tous les ajustements.
- Équipe sans données : valeur d'un match typique de l'autre équipe. Écart-type de marge ≈ 13-14 avec peu de données.
- Tranche « 21+ » exclue de la sélection du meilleur pari de marge ; libellé « Score serré ≈ 110 chacun » (aucun nul en basket).
**Résultat sur le cas de test** (équipe ≈ +5 net contre ≈ −3) : avant 127-100 (+27), 139-89 avec H2H, 170-60 avec tout ; après 116-111 (+5, victoire 65 %), 119-108 (+11, 82 %) avec classement + Elo + H2H. Échelle de handicap strictement décroissante (87 / 81 / 69 / 54 / 39 %).
- Coefficients PROVISOIRES (fiabilité, a priori, avantage du terrain, plafond), à valider sur historique de matchs vérifiés.
- Tests : `node tests/run-basket.js` (20 tests) et cas basket de `tests/browser-regression.py` (10 cas).

## EA NIVEAU DU CHAMPIONNAT — recadrage des scores de championnat en Europe (cache v43)
**Constat mesuré** (même match, scores de championnat réels, sans Elo saisi) : une équipe d'un grand championnat en méforme (ex. 0,6 but/match marqué, 1,6 encaissé) sortait **5 fois plus faible** (rapport de buts attendus 0,21) qu'une équipe d'un championnat modeste en forme, car les scores de championnat étaient pris tels quels. Avec les deux Elo saisis à la main le rapport s'inversait (≈ 4) : le recadrage existait, mais UNIQUEMENT si les deux Elo étaient tapés à la main. Les scores européens, eux, changeaient peu le résultat (≈ 20 % sur un cas test).
**Corrigé / ajouté**
- **Niveau du championnat** (nouveau champ par équipe dans le bloc « Compétition européenne ») : grand championnat / bon / moyen / modeste. À défaut d'Elo saisi, un **repère d'Elo** (1800 / 1650 / 1550 / 1450, ± 120 selon le rang dans le championnat si le rang et le nombre d'équipes sont saisis) recadre les scores de championnat : une équipe en méforme d'un grand championnat n'est plus jugée plus faible qu'une équipe en forme d'un championnat modeste. Même cas test : rapport 0,21 → 1,8 ; 0,7 si l'équipe est 18e sur 20 face au 1er d'un championnat modeste.
- Les **Elo saisis restent prioritaires** (pondération 70-80 %) ; le repère de niveau est **approximatif** et pondéré à 50 % seulement, avec un indice de force réduit (×0,6), signalé dans le commentaire (« Recadrage par le niveau du championnat »). Un seul côté renseigné : aucun recadrage (rien d'inventé).
- **Poids des matchs européens plus prudent** : 0,55·n/(n+3) au lieu de 0,70·n/(n+2) (1 match ≈ 14 %, 2 ≈ 22 %, 4 ≈ 31 %, plafond 55 %). Le championnat reste la base ; l'Elo ou le niveau le recadrent.
- **Tendances** : la forme de championnat compte ×0,8 (au lieu de ×0,6) pour le résultat quand un recadrage (Elo ou niveau) existe pour les deux équipes ; ×0,9 pour le style (buts, BTTS) comme avant.
- Valeurs de niveau = orientation générale de la hiérarchie des championnats européens, **non mesurées ni calibrées** : à remplacer par l'Elo réel dès que possible.
- Tests : `node tests/run-euro.js` (26 tests) et `tests/browser-regression.py` (cas Europe ajoutés).

## EA STATS DANS LA FORCE — xG, tirs cadrés, possession (cache v42)
**Constat (code réel + test exécuté)** : l'indice de force des équipes (`computeStrengthGap`, qui pilote le 1X2 et l'ajustement des buts) n'utilisait ni xG, ni tirs cadrés, ni possession. Le xG n'entrait que dans les buts attendus et UNIQUEMENT si l'xGA de l'adversaire était aussi saisi : un xG saisi seul était ignoré, tout en comptant comme « donnée avancée présente » dans la qualité des données, et il bloquait même le repli par les tirs cadrés. La possession n'était jamais utilisée (simple phrase de commentaire).
**Corrigé**
- xG sans xGA adverse : désormais pris en compte pour les buts attendus (20 %, contre 30 % avec xGA) ; un xGA adverse seul compte 15 %. Les tirs cadrés / occasions servent de repli seulement si le xG n'a pas pu servir pour ce côté.
- **Nouvel indice « stats dans la force »** (`EAR.statStrength`, `js/ea-reading.js`) : xG−xGA (poids 0,6), tirs cadrés (0,3), possession (0,1), entre −1 et +1, normalisation plancher à 0,6 (un xG seul compte pleinement, des tirs seuls à moitié, la possession seule à 1/6). Il entre dans la force des équipes (poids 0,16, donc dans le 1X2 via `applyStrengthToResult`) et dans l'ajustement des buts (poids 0,06). Pastille « Stats dans la force » dans les moteurs actifs.
- **Aucune stat saisie : résultats strictement inchangés** (vérifié : mêmes buts attendus et même force qu'avant).
- Choix assumé : la possession reste un signal très faible (contrôle du jeu ≠ danger créé). Poids prudents, non calibrés sur historique.
- Tests : `node tests/run-reading.js` (23 tests).

## EA LECTURE DU MATCH + FORCE DES ADVERSAIRES PAR MATCH (cache v41)
**Pourquoi** : le moteur ne signalait pas toujours la lecture la plus solide d'un match (marchés de buts, double chance) quand le verdict « valeur » disait « pas de pari » ; et la force des adversaires se saisissait par un pourcentage global impossible à estimer.
- **Force des adversaires, match par match** (`js/ea-reading.js`, embarqué dans `index.html`, bloc `ea-reading`) : chaque score de la série porte une pastille ⚪ (non noté, aucun effet) / 🟢 adversaire faible / 🟡 moyen / 🔴 fort ; on la change en touchant le score. Buts marqués et encaissés ajustés par match : faible ×0,85 marqués et ×1,15 encaissés ; fort ×1,15 et ×0,85 (±15 % maximum, comme l'ancien réglage). S'applique à la série et au domicile/extérieur. Si une série contient des notes, elles remplacent le pourcentage global « force adversaires » de cette série (pas de double correction). Les tendances (victoires, BTTS, plus/moins) ne sont pas modifiées. Encadré « Force des adversaires » dans les résultats.
- **Panneau « 🧭 Lecture du match »** sous les paris retenus : jusqu'à 6 marchés classés par SOLIDITÉ (pas par valeur) : probabilité du modèle, **probabilité résistante** (pire cas si les buts attendus se trompent de ±15 %), concordance avec les tendances de forme, qualité des données, et **cote minimale conseillée** (1,05 / probabilité résistante). Compare automatiquement avec la cote réelle saisie dans le catalogue (« acceptable » ou « ne paie pas assez »). Exclut les marchés statistiques non fiables, le nul seul et les marchés à plus de 93 % (cote sans intérêt). Un marché contredit par les tendances n'est jamais « solide ». Deux phrases de lecture générale (match ouvert/fermé ; résultat incertain → privilégier buts ou double chance).
- Enregistré dans l'analyse (`rec.reading`). Réglages prudents, non calibrés sur historique ; « solide » ne signifie pas « gagnant ».
- Tests : `node tests/run-reading.js` (16 tests).

## EA MON SUIVI — journal de vos paris réels (cache v40)
- Nouvel onglet **Bets › 📒 Mon suivi** (`js/ea-journal.js`, embarqué dans `index.html`, bloc `ea-journal`). On y note chaque pari avec la **cote réelle**, la **mise réelle**, un **type** (résultat, double chance, total de buts, BTTS, buts d'une équipe, score exact, combiné, autre) et une **source** (suggéré par l'application / votre propre choix), puis on le règle (gagné, perdu, remboursé).
- **Bilans honnêtes** : global, par type de pari et application contre vous, avec bénéfice, rendement, taux de réussite et son intervalle de confiance (Wilson 95 %), et le taux de réussite NÉCESSAIRE pour ne pas perdre avec vos cotes (moyenne des 1/cote). Barre de progression vers **200 paris réglés** : en dessous, le journal affiche « trop peu de paris pour conclure » (moins de 30) ou « indicatif seulement ».
- **Garde-fou** : alerte « rattrapage » quand une mise est au moins 50 % plus grosse juste après une perte ; mise engagée aujourd'hui et sur 7 jours ; plus longue série de pertes.
- Données stockées sur l'appareil (localStorage, clé `ea_mybets_v1`), export CSV. Non synchronisées avec le serveur.
- Tests : `node tests/run-journal.js` (16 tests).

## EA EURO CONTEXT 2 — enjeu pour TOUS les championnats avec gravité ; style vs niveau (cache v39)
- **Enjeu étendu à tout le football** : le bloc « Contexte du match » (enjeu + rotation par équipe) n'est plus réservé à la compétition européenne ; il s'applique en championnat, coupe et Europe.
- **12 options d'enjeu tirées de situations réelles**, chacune avec une **gravité de 1 à 5** qui pondère l'effet (effet = effet maximal × gravité / 5) : enjeu normal, derby (gravité 3 : incertitude seulement), course européenne/qualification (3), course au titre (4), lutte pour le maintien (5), doit gagner (4), match couperet (5), crise (3), premier match d'un nouvel entraîneur (2), objectif atteint (3), plus rien à jouer (3). Effets plafonnés (buts marqués ×0,93 à ×1,03, encaissés ×0,98 à ×1,045 par équipe) et incertitude élargie. Réglages prudents, non calibrés sur historique.
- L'enjeu de zone calculé automatiquement depuis le classement saisi reste en place ; le champ déclaré sert surtout aux situations que le classement ne montre pas (risque de double compte signalé à l'écran).
- Encadré « Contexte déclaré » sous les paris retenus (toutes compétitions), contexte enregistré dans l'analyse.
- **Style vs niveau en coupe d'Europe** : la forme et le domicile/extérieur de CHAMPIONNAT pèsent désormais ×0,6 seulement pour le niveau (1/X/2) mais ×0,9 pour le style (Over/Under, BTTS) — avant, ×0,6 pour tous les marchés alors que le championnat renseigne bien sur le style d'une équipe (réglage `TREND_CFG.euroDiscount`).
- Tests : `node tests/run-euro.js` (17 tests).

## EA EURO CONTEXT — rotation, enjeu, poids par équipe, verdict « aucune valeur » (cache v38)
**Origine** : méthode d'analyse des matchs de coupe d'Europe (Ligue des champions / Europa / Conférence) validée avec l'utilisateur, appliquée à la saisie existante de Genèse (bloc « Compétition européenne »).
**Nouveau (nouveau module `js/ea-euro.js`, embarqué dans `index.html`, bloc `ea-euro`)**
- **Rotation probable** par équipe (aucune / légère / forte : match important dans ≤ 3 jours) et **enjeu de la journée** par équipe (en course / déjà assuré / doit gagner / plus rien à jouer). Corrections déclaratives, **plafonnées** (buts marqués entre ×0,93 et ×1,03, buts encaissés entre ×0,98 et ×1,045 par équipe) et qui **élargissent l'incertitude** de la probabilité. Champ vide = aucun effet ; ignoré hors compétition européenne. Les nudges (ex. rotation forte ×0,955 / ×1,03) sont des réglages prudents choisis, pas des valeurs calibrées sur historique : à recalibrer quand assez de matchs vérifiés existeront.
- **Poids des matchs de la compétition par équipe**, avec rétrécissement : `0,70·n/(n+2)` par équipe (1 match ≈ 23 %, 2 ≈ 35 %, 4 ≈ 47 %, plafond 70 %). À nombre égal de matchs c'est exactement l'ancienne formule combinée ; une équipe sans match européen n'emprunte plus le poids de l'autre (avant : poids moyen commun).
- **Verdict global « valeur »** sous les paris retenus : « Valeur : impossible à juger sans cote » (aucune cote saisie), « Aucune valeur détectée : pas de pari » (cotes saisies mais EV négative, edge trop fin ou écart dans l'incertitude), ou « Valeur possible à vérifier ». Utilise les cotes saisies sur les cartes ET dans le catalogue, avec le moteur de valeur existant. « Aucune valeur » est une sortie normale, aucun pari n'est forcé.
- Le contexte est enregistré dans l'analyse (`rec.contextEuro`) et expliqué dans le commentaire (« Contexte déclaré … »).
- Tests : `node tests/run-euro.js`.

## EA GENESE MARKETS — catalogue complet des marchés, cohérence mathématique, combinés (cache v37)
**Constats (lecture du code réel)**
- Les 5 « paris retenus » étaient recalibrés SÉPARÉMENT par type de marché (`applyMarketRecalibration`) : un Over et son Under, ou 1X et P(1)+P(X), pouvaient diverger. Aucun catalogue de marchés n'existait (ni buts par équipe, ni toutes les lignes 0,5 à 4,5).
- Bets → Combinés n'affichait plus rien (message « retirés ») alors que `buildPrivateCombos` calculait toujours les tickets ; ils ne partaient que des 5 paris retenus.
- Bug de cote : un pari « Match nul » avec cotes 1/N/2 saisies recevait la cote de la victoire EXTÉRIEURE (`legOddsFromRecord`).
**Nouveau / corrigé**
- Nouveau module pur `js/ea-markets.js` (aussi embarqué dans `index.html`, bloc `ea-markets`) : à chaque « Générer le verdict », une seule distribution de scores cohérente est construite (matrice Monte-Carlo/Dixon-Coles ajustée par IPF au 1X2 final, au BTTS, aux lignes de buts avec tendances, et à la probabilité des paris recalibrés). Tous les marchés en découlent exactement : 1/X/2, 1X/X2/12, plus/moins 0,5 à 4,5 buts, buts par équipe 0,5 et 1,5, BTTS oui/non.
- Corners / tirs cadrés / cartons : calculés UNIQUEMENT si les moyennes des deux équipes sont saisies (Poisson sur la somme, marqués « fiabilité limitée ») ; sinon « non calculable », rien n'est inventé.
- Section repliable « Tous les marchés calculés par Genèse » : probabilité, cote juste (1/p, théorique), champ pour saisir une cote bookmaker (écart et EV). Les cotes 1/N/2 saisies alimentent automatiquement 1/X/2 et double chance.
- Les paris retenus affichent la probabilité de la même distribution. Une double chance de complément recalibrée à part est alignée sur P(1)+P(X) (signalé).
- Les marchés sont enregistrés dans l'analyse (`rec.markets`, `rec.marketsMeta`), réglés après le score (`rec.marketHits`, hors calibration/TRACK) et archivés (`day.cat`). Anciennes analyses sans catalogue : inchangées et compatibles.
- Bets → Combinés rétabli : tickets faible/modéré/élevé depuis paris retenus + catalogue, une sélection par match, au moins 2 matchs distincts, jambes ≤ 93 %, tranche élevée ≥ 35 %. Tranche de secours élargie de ±7 pts signalée sur le ticket (jamais silencieuse). Chaque ticket affiche matchs, sélections, probabilités, cote et provenance (bookmaker / juste), cote totale, probabilité conjointe (produit, hypothèse d'indépendance expliquée), limites des données, aucun gain garanti.
- Actualisation : seule l'analyse la plus récente d'un match du jour compte ; les jambes figées sont recalées dessus ou retirées. Dossier sans aucune donnée saisie exclu des combinés.
- Corrigé : cote du « Match nul ». Basket : tranches de combinés inchangées.
- Tests : `node tests/run-markets.js` (module pur).

## EA SERIES ORDER — ordre de saisie des séries (cache v36)
**Constat** : en interne, chaque série (forme, domicile/extérieur, face-à-face) est CHRONOLOGIQUE : le dernier score tapé est traité comme le match le plus récent (poids de récence, tendance, séries d'invincibilité). Rien ne l'indiquait ; saisir « du plus récent au plus ancien » (comme sur les sites) inversait donc la dynamique de l'équipe.
**Correctif (Genèse et Basket Analyse)**
- Nouveau réglage « Ordre de saisie des séries » (mémorisé sur l'appareil), **par défaut : le plus récent en premier**. La saisie est convertie : « 2-1, 1-0, 3-2 » → 2-1 est le dernier match joué ; les scores ajoutés ensuite sont traités comme plus anciens. Les pastilles s'affichent dans le même ordre que la saisie, l'aide sous chaque case change avec le réglage.
- Les données internes restent chronologiques : changer le réglage ne fausse rien. Matchs européens : triés par journée, donc non concernés.
- ⚠ Changement de comportement : l'ancienne saisie « plus ancien d'abord » correspond au réglage « Le plus ancien en premier ».
- Non touché : auto-remplissage par API (ordre renvoyé par le serveur supposé déjà chronologique).

## EA EURO SCORES — saisie dédiée des matchs de la compétition européenne (cache v35)
**Constat (cas LASK–Liverpool)** : en compétition européenne, les seuls scores saisis étaient ceux du CHAMPIONNAT (Autriche vs Angleterre, non comparables) : LASK paraissait dominant, et même avec l'ancrage Elo, Liverpool restait à ~54-58 %. Les moyennes de buts, l'écart défensif et la forme de championnat tiraient encore le verdict.
**Nouveau (Genèse, football, uniquement quand « Compétition européenne » est choisie)**
- **Bloc « 🏆 Matchs de la compétition européenne »** dans la saisie des scores : choix de la compétition (Ligue des Champions / Europa / Conférence / Euro / autre), puis pour chaque équipe les matchs déjà joués DANS la compétition : score, lieu (domicile / extérieur / neutre) et journée (J1 à J8, qualification, barrage, 16e, 8e, quart, demi, finale). Saisie d'un score à la fois ou de plusieurs (« 3-1, 0-2 », les journées se suivent), suppression par ×.
- **Calcul** : ces matchs, ramenés à un niveau neutre (domicile/extérieur corrigés, match récent plus pesant), sont mélangés aux λ avec un poids qui croît avec leur nombre (1+1 match ≈ 23 %, 4+4 ≈ 47 %, plafond 70 %). L'écart défensif de l'écart de force vient désormais des matchs EUROPÉENS des deux équipes (plus du championnat) ; classement et forme de championnat comptent moitié moins. Les tendances ont une source « Europe », et la forme/dom.-ext. de championnat pèsent ×0,6.
- **Ancrage Elo dynamique en Europe** : 80 % sans match européen saisi (les stats de championnat ne sont pas comparables), jusqu'à 70 % avec 4+4 matchs ou plus (`euroAnchorWeight`). Coupe nationale : inchangée (65 %).
- **Commentaires** : section « 🏆 En Ligue des Champions » (bilan V/N/D, buts, journées, poids dans les λ, poids de l'Elo), « Forme actuelle » et « Aperçu des statistiques » étiquetés « (championnat) » avec la mise en garde, avertissement orange si une équipe n'a aucun match européen saisi, badge moteur « Matchs européens », complétude 8/8, ligne λ « 🏆 poids X % », phrase ajoutée au dossier enregistré (`euro` aussi sauvegardé dans l'enregistrement).
- **Stades** : ajout de « Barrage (play-offs) » ; « Phase de ligue / groupes / qualifications » remplace « Phase de groupes ».
- **Test (LASK 1576 / Liverpool 1926, séries de championnat très favorables à LASK)** : avant 57,9 % Liverpool ; après sans saisie Europe 65,5 % ; avec 2+2 matchs européens 67,9 %. Championnat et coupe : λ strictement identiques à la version précédente. 0 erreur JS (Chromium, 390 px).
- Limites : le marché (~76 % pour Liverpool) reste au-dessus du modèle ; les 2+2 matchs de l'exemple sont fictifs. Basket non touché.

## EA ELO ANCHOR — l'Elo pèse enfin sur les λ en coupe / Europe (cache v34)
**Constat (cas LASK–Liverpool, 350 points d'Elo d'écart, LASK affiché favori à 47,5 %)** : dans `computeGeneseLambdas`, l'Elo n'entrait que par `eIdx × .14` dans `totalAdj`, soit au maximum ±14 % sur les λ (±10 % pour 350 points) ; les λ venaient à ~85-100 % des moyennes de buts de CHAMPIONNAT (Autriche vs Angleterre, non comparables). Le 1X2 ne corrigeait presque rien : l'Elo pur ne pesait que 25 % (`computeModelProbability`) et décalait `strengthGap` de 1,6 point. Recalculé à la main : 75 % × 60 % (stats) + 25 % × 13 % (Elo) ≈ 46-48 %, soit l'affichage.
**Correctif**
- Nouveau `eloAnchorLambdas` : en **coupe / compétition européenne** et si **les deux Elo sont saisis**, l'Elo (avec avantage du terrain +60) donne le partage des buts attendus à total constant (résolution Poisson), mélangé en log aux λ des stats avec un poids de 65 % (`ELO_ANCHOR_WEIGHT`, réglable). Le total de buts reste piloté par les stats.
- Affichage sous les λ : « Ancrage Elo appliqué : λ stats → λ ancrés ». Si l'Elo manque en Europe : avertissement « verdict peu fiable ».
- Championnat : strictement inchangé. Sans Elo saisi : inchangé (avertissement seulement).
- Test navigateur (écart −350) : avant, double chance LASK/nul 67,8 % et λ 1,76/0,99 ; après, λ 0,82/1,67 et victoire Liverpool 54,4 %. Cas équilibré (1900/1900) quasi inchangé. 0 erreur JS.
- Limite : 35 % du λ vient encore des stats de championnat, donc Liverpool reste sous le marché (~76 %). Augmenter `ELO_ANCHOR_WEIGHT` rapproche du marché.

## EA TREND LAYER — les tendances (séries, nuls, invincibilité, H2H) pèsent maintenant sur le choix des paris (cache v33)
**Constat** : en Genèse, les paris retenus venaient uniquement du λ (Poisson / Dixon-Coles / Monte Carlo). Les scores saisis servaient à calculer le λ, mais jamais à regarder ce qui s'est *répété* (BTTS 5/5, +2.5 en H2H, série de nuls…).
**Nouveau (Genèse, football)**
- `computeTrendLayer` : à partir des scores déjà saisis (série A/B, domicile A, extérieur B, H2H A–B et B–A, ce dernier retourné au point de vue de A), calcule pour chaque marché (victoire A / nul / victoire B, plus/moins de X buts, BTTS oui/non) un taux de tendance sur 3 sources : **Forme**, **Dom./Ext.**, **Face-à-face**. Les 5 derniers matchs comptent ×1,5.
- **Poids petit et plafonné** : chaque source pèse `plafond × n/(n+k)` (forme 0,18 · dom./ext. 0,14 · H2H 0,22), total ≤ 40 %. « 5 sur 5 » ne vaut donc pas 100 % : environ 0,2 de poids. Probabilité finale = (1−W) × modèle + W × tendances.
- **Le H2H spécifique l'emporte sur l'habitude générale** : un H2H extrême (0 % ou ≥ 80 %, ≥ 4 matchs) pèse ×1,6 et divise par 2 le poids de la forme/dom.-ext. quand elle le contredit. Ex. : série de nuls en forme mais 0 nul en H2H → le nul est neutralisé ; H2H toujours +2.5 malgré des formes basses → le +2.5 remonte.
- Les tendances agissent **avant** la sélection : 1X2 (donc victoire / double chance), ligne de buts, BTTS et paris de complément (nouveau candidat « Match nul » quand les tendances le justifient). Doublons de marché retirés.
- **Affichage** : sous chaque pari « Modèle X % · Tendances Y % (poids Z %) → final, ✅ concordantes / ⚠️ contraires / ➖ neutres » + panneau « 📈 Tendances » (V-N-D sur 5, invincibilité, séries de nuls, BTTS / +1.5 / +2.5 / +3.5 / clean sheets, H2H, signaux : invaincue, nuls, profil « moins de 2.5 », H2H +2.5…). Badge moteur « Tendances ».
- Sans aucun score saisi : couche absente, comportement identique à avant. Aucune donnée inventée.
- **Profondeur d'effectif** (nouveau sélecteur par équipe : Normale / Profonde / Faible) : un effectif profond atténue de moitié l'effet des absences, de la fatigue et du doute sur la composition sur le λ ; un effectif juste l'amplifie de 30 %. « Normale » = calcul historique inchangé.
- Non touché : Basket, onglet Pro 3.0, EA DATABASE.
- Tests : module testé en Node (scénarios nuls/H2H/+2.5) et Genèse testée dans Chromium (génération, panneau, profondeur : λ A 1,32 faible → 1,43 normale → 1,61 profonde, 0 erreur JS). Les suites `tests/` ne faisaient pas partie de l'archive reçue et n'ont pas été relancées.

## Correctif — EA DATABASE ne voyait pas les matchs analysés + historique des combinés (cache v32)
**EA DATABASE (coller / importer la sauvegarde JSON)**
- **Cause 1** : le champ d'import de l'onglet 📊 ne lisait que du CSV (`parseCSV`). Un JSON collé tient sur une seule ligne → 0 ligne importée, sans message d'erreur.
- **Cause 2** : la base ne se nourrissait que de `DB` (analyses de moins de 24 h) et de `ea_pro_memory`. L'historique permanent **TRACK**, qui contient les 180+ matchs validés, n'était **pas une source** de la database.
- Nouveau : `D.fromTrack`, `D.fromBackup` (track + db + mémoire d'une sauvegarde) et `D.dedupeRows` (un même match vu par plusieurs sources n'est compté qu'une fois, la date exacte est préférée).
- `sources()` inclut maintenant TRACK : ouvrir l'onglet 📊 ou « Reconstruire depuis l'historique » intègre tous les matchs validés.
- Le champ d'import détecte le JSON (sauvegarde complète ou tableau de matchs) ; bouton « 📂 Choisir le fichier .json / .csv » (recommandé : un gros collage peut être coupé) ; un JSON incomplet affiche une erreur claire.
- Import de sauvegarde des Réglages : relance la réparation de l'archive et met la database à jour.

**Historique des combinés**
- `buildArchivedCombos` figeait un résultat vide `[]` (truthy en JS) calculé trop tôt ; ne fige plus qu'un jour terminé ET non vide. `archiveResult` dégèle le jour à chaque nouveau pari vérifié et est idempotent (plus de paris en double à la revalidation).
- `markResult` : l'archivage passe en premier, les mises à jour annexes (calibration, ratings, serveur) sont isolées dans des `try/catch` : une erreur annexe ne fait plus perdre le pari de l'historique.
- Paris non vérifiables (`hit === null`) exclus des combinés archivés ; le sélecteur n'affiche plus le jour courant en double.
- `repairArchiveOnce` (unique, drapeau `ea_archive_repair_v2`) : retire les doublons, dégèle les combinés vides/incomplets, reconstitue depuis TRACK les matchs absents de l'archive (datés au jour de validation).

## EA FINAL — intégration dans GENÈSE et BASKET ANALYSE + vérification S155
- **Nouveau `js/ea-bridge.js`** : sous « Paris retenus » (Genèse et Basket Analyse), bloc « 🎯 Verdict EA × Base de données » : pour chaque pari, probabilité du moteur → consensus base interne → probabilité finale, cote juste, cote minimale, edge/EV dès que la « Cote entrée » est saisie (mise à jour en direct), confiance, risque, stabilité, conflit, FINAL DECISION GATE, pourquoi / pourquoi pas ; équipes vs baseline du championnat, H2H en base, combiné (ou « ❌ Aucun combiné suffisamment solide »). Les calculs historiques ne sont pas modifiés ; le verdict est conservé dans l'enregistrement (`dbVerdict`).
- Marchés couverts par la base : buts Over/Under, BTTS, 1X2, double chance, corners / tirs cadrés / cartons (totaux), basket : victoire, total de points, marge. Tout autre marché (scores exacts, tranches) : « non couvert », jamais estimé.
- **Base alimentée automatiquement** : chaque résultat saisi (`markResult`) est ajouté immédiatement à EA DATABASE (score + corners/tirs cadrés/cartons totaux réels) ; au démarrage l'historique persistant est lu directement dans `ea_v3_store` (correctif : la synchronisation dépendait avant du moment où l'app charge son historique).
- **Mode live anti-leakage** : pour une analyse du jour, les résultats déjà connus à date approximative sont utilisés (signalés) ; en backtest strict ils restent exclus.
- Totaux de corners / tirs cadrés / cartons saisis « total seulement » acceptés sans découpage inventé ; total ≠ somme des équipes ⇒ quarantaine.
- Tests ajoutés : `run-bridge.js` (15), `run-crosscheck.js` (14, recalcul brut), `ui-bridge.js` (Playwright 360/412 px + installation avec historique pré-existant).
- Limite structurelle découverte : l'app conserve ses analyses 24 h seulement (RECORD_TTL_MS) et l'archive ne contient pas les scores ; la base ne se remplit donc qu'à partir des résultats saisis + imports CSV.

## EA FINAL LAYER (S99–S155)
- Nouveau `js/ea-dbfinal.js` : FINAL DECISION GATE (13 contrôles, critiques → NO BET / BLOCKED, jamais contournable), niveau de risque LOW/MEDIUM/HIGH/EXTREME (EV élevé ≠ risque faible si incertitude grande), confiance globale multi-facteurs (plafonnée par le facteur le plus faible, facteurs indisponibles listés, −15 si OVERFITTING RISK), sizing branché au Risk Engine (« POSITION SIZE NOT AVAILABLE » sinon), pipeline d'analyse en 16 étapes, rapport multi-marchés (7 marchés indépendants, priorités, combiné via le Parlay Optimizer ou « ❌ Aucun combiné suffisamment solide »), EA PERFORMANCE (pertes visibles, CLV UNAVAILABLE sans clôture), mémoire de patterns d'erreurs (N ≥ 30), DISTRIBUTION SHIFT, registre des moteurs ACTIVE/PARTIAL/UNAVAILABLE/INSUFFICIENT DATA conforme au code (xG partiel, Elo partiel, IA prédictive indisponible), 17 couches identifiables, pipeline d'ajout de match (11 étapes), contrôle final exécuté pour de vrai (MOBILE et REGRESSION restent ⚪ : non vérifiables depuis l'application), API-ready (importData, validateData, normalizeData, deduplicateData, rebuildDatabase, updateDatabase, updateModels, settleMatch, runAnalysis ; aucun appel réseau).
- `ea-database.js` : versions (schéma, paramètres, dernier rebuild, historique), FULL REBUILD contrôlé en 14 étapes avec sauvegarde préalable et RESTORE PREVIOUS STATE en cas d'échec, snapshots de décision immuables (hash) avec résultat stocké séparément.
- `js/ea-dbui2.js` + `ea-dbui.js` : 27 sous-sections dans 📊 EA DATABASE (analyse multi-marchés, ajout de match, performance, décisions, moteurs, dérive, contrôle final, tableaux traçables STAT/VALUE/N/PERIOD/CONFIDENCE/SOURCE/LAST UPDATE avec les matchs sources), CSS mobile, erreurs d'affichage isolées par section, mise à jour automatique locale au démarrage.
- Correction : la saisie de corners / tirs cadrés d'un match se fait par équipe (aucun découpage d'un total n'est inventé).
- Tests : `run-dbfinal.js` (30), `ui-database.js`, `ui-database-mobile.js` (Playwright, 360 et 412 px). Service worker v30.
- Limites : prompt reçu tronqué à S155 (message final) ; la base du projet livré est vide (vos données sont dans votre navigateur) ; Elo/xG nécessitent des saisies ; cartons et mi-temps non disponibles ; corrélations du combiné provisoires ; aucune API.

## EA DATABASE INTELLIGENCE (S50–S99, prompt reçu tronqué à S99)
- Nouveau `js/ea-dbintel.js` : anti-leakage (`PRE_MATCH_CUTOFF` strict : date fiable < date du match ; données à date approximative exclues ; contrôle 🟢 SAFE / 🔴 BLOCKED), qualité de la base sur 9 dimensions (EXCELLENTE → INSUFFISANTE, jamais « solide » sous 30 matchs), équipe vs baseline (écarts shrinkés), horizons temporels à segments NON chevauchants (une série de 5 ne peut pas écraser 100 matchs ; signal de récence faible/moyen/fort ; poids de la base augmenté si changement de coach/effectif), matchup (signaux forts/moyens/faibles/contradictions/insuffisants, buts attendus attaque×défense), CONFLICT SCORE, tests de stabilité (priorN, fenêtre récente, retrait de 10 % des données, retrait du modèle), pipeline de décision VALUE / CHECK / NO BET / BLOCKED (probabilités modèle / implicite brute / normalisée / finale séparées, cote juste, cote minimale, edge, EV, EV après incertitude, raisons explicites, POURQUOI / POURQUOI PAS), EA CONFIDENCE plafonnée par le facteur le plus faible, priorités 🥇🥈🥉 (VALUE seulement), TREND SHIFT (test z, jamais présenté comme permanent), OVERFITTING RISK, évolution contrôlée (ADOPT / ROLLBACK / INSUFFICIENT hors échantillon), MODEL HEALTH, EA SYSTEM STATUS (aucun 🟢 simulé), interfaces API-ready sans connexion simulée.
- `ea-database.js` : DUPLICATE CANDIDATE (même date + mêmes équipes, compétition nommée autrement : non compté), mode `strict`, journal technique (200 événements), fenêtre récente configurable.
- Onglet 📊 EA DATABASE : aperçu & statut, baselines/équipe vs ligue, qualité, analyse (model inputs), santé, journal paginé, erreurs, recherche instantanée, barre de progression d'initialisation. Pro 3.0 : carte « Priorité des paris ».
- Tests : `node tests/run-dbintel.js` (21). Service worker v29.
- Non fait / limites : S99 coupé en cours de phrase ; la qualité de base et les signaux s'appuient sur les scores finaux (corners/tirs UNKNOWN sans import) ; les modèles historiques (Genèse/Basket Analyse) ne consomment pas encore le consensus de la base ; pas de moteur de cartons/mi-temps (aucune donnée) ; l'évolution contrôlée est un outil de test, aucune modification automatique de poids n'est activée.

## EA DATABASE v1 (prompt « Database & Statistical Intelligence Engine », §1–48)
- Nouveau `js/ea-database.js` : base locale offline-first (`ea_database_v1`), identifiant unique de match (sport|compétition|saison|date|équipes) sans doublon (mise à jour si nouvelle version), donnée absente = `null`/UNKNOWN, contrôles d'intégrité (date manquante, équipe inconnue, score invalide, stats impossibles, négatifs) avec quarantaine visible, jamais de suppression silencieuse. Classement chronologique, filtre « avant la date » (aucune fuite du futur), mise à jour incrémentale avec cache invalidé par compétition/équipe, versioning (version, dernière mise à jour, dernier match, nb de matchs/équipes/compétitions). Processus d'initialisation en 11 étapes → 🟢 DATABASE READY.
- Profils compétition (1X2, double chance, buts, Over/Under 0.5–5.5, BTTS dont BTTS+Over/Under 2.5, corners, tirs cadrés, tirs avec lignes) et équipe (global/domicile/extérieur, clean sheets, forme, fenêtres 3/5/8/10/15/historique, séries signalées comme signal secondaire). Chaque statistique = k/n + niveau d'échantillon (VERY LOW → STRONG, configurable `CFG.levels`) ; jamais de « 100 % » sans k/n. Basket : schéma propre (points, marge, lignes de points).
- Consensus base + modèle (shrinkage vers la baseline de ligue, poids n/(n+20)), détection de CONFLIT STATISTIQUE, stabilité du signal, incertitude, provenance. Les jambes de combiné en conflit sont écartées (« conflit statistique »).
- Nouvel onglet 📊 EA DATABASE (`js/ea-dbui.js`) : 13 sous-sections, filtres (sport, compétition, saison, équipe, dom./ext., nb de matchs), recherche, H2H récent/ancien, import CSV, reconstruction automatique depuis l'historique existant (`DB`) et EA Memory, couche DATA PROVIDER (manuelle/locale, remplaçable par une API).
- Tests : `node tests/run-database.js` (15). Service worker v28.
- Non fait / limites : prompt reçu tronqué après §49 (Self-evolution) ; recency engine pondéré et matchup engine (attaque vs défense) non implémentés ; l'historique existant ne contient que des scores finaux, donc corners/tirs restent UNKNOWN tant qu'ils ne sont pas importés ; dates des analyses anciennes approximatives (marquées ⚠️) ; le consensus alimente pour l'instant le filtre de conflit du combiné, pas encore la probabilité des moteurs historiques.

## EA V3 — étape 5 : Market Performance, poids par marché, Risk Engine, backtest des règles
- Nouveau `js/ea-market.js` : performance par sport/marché (N, G/P, hit, ROI, EV, CLV, calibration), seuls les marchés ≥ 30 résultats sont affichés. Poids par marché progressif et borné (0,70–1,05, à partir de 100 observations, rétréci par n/(n+200)) ; il relève l'EV exigée des jambes de combiné, ne modifie jamais une probabilité et ne supprime aucun marché.
- Nouveau `js/ea-risk.js` : Risk Engine (plafond de mise 2 %, exposition ouverte ≤ 8 %, drawdown ≥ 20 % ou série ≥ 5 pertes ⇒ mise réduite de moitié, anti-martingale), uniquement plafonner/réduire. `plannedStake` enregistrée avec l'analyse (hors hash). Backtest des règles V3 (EV ≥ 5 %, qualité ≥ 60, BET) en 60/20/20 : ROI, hit, EV, drawdown, profit factor, CLV, simples/combinés.
- Affichés dans Model Lab et Bankroll. Test : `node tests/run-final.js` (14). Service worker v27.
- Limites connues : coefficients de corrélation et décote de cote du même match provisoires ; pool des combinés non persisté ; le moteur historique (Genèse/Basket Analyse) et Pro 3.0 ne sont pas fusionnés.

## EA V3 — étape 4 : snapshot immuable versionné + simples vs combinés
- `EA Memory` : chaque enregistrement porte un `snapshot` (date/heure, données saisies, tous les marchés avec probabilité/cote/edge/EV/décision/incertitude, qualité des données, commentaire, combiné éventuel, version du moteur) **inclus dans le hash** ; toute altération est détectée (✅ intact / ⚠️ altéré). Si les données changent, une nouvelle version est créée (`version`, `supersedes`) ; l'ancienne reste intacte. Les anciens enregistrements gardent leur hash.
- Combinés enregistrables (bouton « Enregistrer ce combiné »), réglables dans l'historique, exclus des statistiques des paris simples (`records()` ne renvoie plus que les simples).
- Carte « Simples vs Combinés » : N, ROI, cote moyenne, EV annoncé, nb de sélections ; verdict seulement à partir de 30 de chaque côté, écart de ROI ≥ 5 pts (configurable). Nouveau `js/ea-snapshot.js`, test `node tests/run-snapshot.js` (9). Service worker v26.
- Pas encore fait : Market Performance dédié, réduction progressive du poids d'un marché faible, fiche Risk Engine/exposition, mode backtest des nouvelles règles.

## EA V3 — étape 3 : calibration par tranches + League Profile
- Nouveau `js/ea-calibration.js` : tranches 0–50 / 50–55 … 90 %+, probabilité annoncée vs fréquence réelle, intervalle de Wilson, Brier, log loss, ECE. Paliers d'échantillon 12 / 50 / 100 / 300 / 500+ (Très faible → Solide), configurables (`config.sampleLevels`). Texte du type « calibration très faible : seulement 12 observations ». Mesure seulement : aucune probabilité n'est recalibrée.
- League Profile par sport / compétition : ROI, CLV, Brier, fiabilité par marché ; moyenne de buts, variance, avantage domicile, BTTS, Over 2.5 uniquement si assez de scores saisis. Informatif, aucune pondération automatique.
- Affichés dans Pro 3.0 › MODEL LAB. Tests : `node tests/run-calibration.js` (9). Service worker v25.
- Pas encore fait : snapshot immuable versionné, simples vs combinés, Market Performance dédié, apprentissage par marché avec réduction progressive de poids.

## EA V3 — étape 2 : retrait des combinés par risque + Post-match analysis + Error Memory
- Onglet Combinés historique : les catégories par niveau de risque sont retirées de l'interface ; un message renvoie vers le bloc unique « 🔥 COMBINÉ RENTABLE » (Pro 3.0 › DÉCISION). Les fonctions internes (`buildPrivateCombos`…) restent car les statistiques simples/combinés les utilisent.
- Nouveau `js/ea-postmortem.js` : diagnostic automatique de chaque pari réglé (bonne estimation, variance, cote insuffisante, information inconnue, mauvaise estimation), HYPOTHÈSE à confirmer, jamais de modification de la prédiction figée. Mémoire des erreurs par sport/compétition/marché ; prudence affichée seulement à partir de 30 observations (forte à 100), aucun paramètre du modèle ajusté automatiquement.
- Historique : champs facultatifs « Score dom./ext. » à la saisie du résultat (stocké dans `result.score`, hors hash de la prédiction) ; cartes POST-MATCH ANALYSIS et Error Memory.
- Tests : `node tests/run-postmortem.js` (9). Service worker `ea-cabinet-cache-v24`.
- Pas encore fait : calibration par tranches §10, League Profile, snapshot immuable versionné, performance simples vs combinés, Market Performance dédié.

## EA V3 — étape 1 : Correlation Engine + Parlay Optimizer
- Nouveau `js/ea-parlay.js` (intégré à `index.html`) : corrélation entre marchés du même match (Over/BTTS, victoire/Over, nul/Under…), probabilité jointe bornée (Fréchet), rejet des marchés exclusifs ou à dépendance inconnue. ρ **PROVISOIRES**, configurables (`config.parlay.rho`).
- Optimiseur : combinaisons 2 à 4 jambes testées en arrière-plan, nombre de jambes libre ; filtres EV ≥ 5 %, EV pessimiste > 0 (probabilités − incertitude), probabilité jointe ≥ 30 %, données ≥ 60, jambes BET uniquement. Sinon « PAS DE COMBINÉ RENTABLE ».
- Onglet Pro 3.0 › DÉCISION : bloc unique « 🔥 COMBINÉ RENTABLE », « Pourquoi ? », « Pourquoi pas ? », comparaison avec le meilleur simple. Pool = analyses de la session ayant des cotes (non persisté). Cote du même match : décote PROVISOIRE de 7 %.
- Tests : `node tests/run-parlay.js` (10). Service worker `ea-cabinet-cache-v23`.
- **Pas encore fait** : suppression des anciens combinés par niveau de risque (`buildPrivateCombos`, onglet Combinés historique), post-mortem, calibration par tranches, League Profile.

## Correctif Pro 3.0 — affichage de l'onglet
- `index.html` est désormais **autonome** : le CSS (`css/ea-pro.css`) et les 9 modules (`js/ea-*.js`) y sont intégrés. Si les dossiers `js/` et `css/` ne sont pas publiés sur GitHub Pages (ou pas à jour), l'onglet Pro 3.0 s'affiche quand même.
- Si un module plante au démarrage, l'onglet affiche maintenant le message d'erreur au lieu de rester vide.
- Service worker : pré-cache fichier par fichier (un seul 404 dans `cache.addAll` bloquait toute la mise à jour) ; cache `ea-cabinet-cache-v21`.
- `js/` et `css/` restent dans le projet comme sources (tests) : après modification, ré-intégrer dans `index.html` (`tests/static-audit.js` détecte toute dérive).

## Correctif Basket Analyse — confiance des prédictions
- **Rebonds / passes à 100 %** : `poissonDist` était tronquée à k≤25 ; avec ~88 rebonds attendus, toute la masse se retrouvait après renormalisation sur k=25. Borne désormais adaptative, calcul en logarithmes.
- **Victoire à 99,7 %** : le nudge de force s'ajoutait tel quel à une probabilité déjà à ~97 %. Il est maintenant pondéré par 4p(1-p), et la probabilité de victoire est plafonnée à 95 %.
- **Simulation basket** : bruit de rythme commun aux deux équipes + erreur sur l'écart attendu (écart-type marge ≈ 12-13, total ≈ 17), au lieu de ≈ 11 pour les deux.
- Service worker : `ea-cabinet-cache-v20`.

# CHANGELOG

## EA-BK2 (Basketball Engine V2) — cahier des charges « CONSISTENCY + REALISTIC PROBABILITY ENGINE »
Nouveau module `js/ea-bk2.js` (intégré à `index.html`), branché sur **Basket Analyse** :
- **Distribution unique** : victoire, handicaps, totaux, totaux équipe, marges, fourchettes de score et rebonds/passes sont comptés sur les mêmes simulations Monte Carlo (défaut 10 000 ; 1 000 / 5 000 / 50 000 via Model Lab, FAST MODE conservé). Le nombre affiché est le nombre réellement exécuté.
- **Suppression du « nudge » de force ajouté après la simulation et du plafond arbitraire de 95 %** : l'écart de force (Elo/classement/H2H) est injecté dans la marge attendue AVANT la simulation (`strengthMarginPts`, configurable).
- **Filtre des probabilités extrêmes** : >95 % VERIFY, >98 % SECOND CHECK, >99 % EXTREME CONFIDENCE — VERIFY MODEL avec recalcul analytique indépendant (moyenne rétrécie, σ gonflé), 100 % bloqué sauf événement certain ; les comptages utilisent (k+1)/(n+2), jamais 0 ou 1 exact.
- **Probability Consistency Engine** : victoire affichée vs simulation, échelle de marges monotone, σ implicite vs σ simulé (cas « 99,7 % mais −20,5 à 63 % »), handicaps/totaux affichés vs simulation.
- **Early season** (≤ 3 matchs) : marge attendue rétrécie ×n/(n+k) (k configurable, PROVISOIRE), dispersion élargie, libellé EARLY SEASON / SAMPLE SIZE : LOW / UNCERTAINTY : HIGH.
- **MODEL UNCERTAINTY** LOW / MEDIUM / HIGH / VERY HIGH (distinct de la probabilité de l'événement).
- **Modèle vs marché** : cotes des deux équipes → probabilité sans marge, edge en pts, EV, VALUE / NO VALUE / UNCERTAIN ; écart ≥ 15 pts → MODEL-MARKET DIVERGENCE — MODEL REVIEW REQUIRED. Le marché reste un benchmark, jamais un réglage.
- **Rebonds / passes** : distribution surdispersée avec erreur sur la moyenne (au lieu d'un Poisson pur) + filtre extrême.
- **Audit avant affichage** (7 contrôles) → OK / MODEL WARNING / ANALYSIS INVALID ; panneau au format §24 (projection, victoire, marchés, incertitude, modèle vs marché, décision BET/CHECK/NO BET, WHY, RISKS).
- `calibrationCheck` (Brier, log loss, ECE, MODEL OVERCONFIDENT) : disponible et testé ; **non branché sur l'historique** tant que les résultats basket ne sont pas enregistrés par marché.
- Tests : `tests/run-bk2.js` (37), `tests/ui-bk2.js` (navigateur). Service worker : `ea-cabinet-cache-v22`.

## EA-VALUE-3.0.0
Ajouts (nouveau code modulaire dans `js/`, `css/`) :
- Onglet **Pro 3.0** : Match center, Data Quality, Context (Effectif / Fatigue / Rotation avec option « Je ne sais pas »), Model center, Market center, Value center (probabilité, cote juste, cote actuelle, edge, EV, minimum acceptable), Decision center (BET / CHECK / NO BET), Commentary, Evidence ledger, Memory, Model Health, Bankroll. Navigation ANALYSE / MARCHÉS / DÉCISION / HISTORIQUE / MODEL LAB / BANKROLL, une colonne sur mobile.
- Early Season Engine (Early Season Reliability, `PROVISIONAL WEIGHTS`), Context Quality, Information Shock Detector, Feature Importance.
- Moteur basket : pace attendu, ORtg/DRtg attendus, points/marge/total attendus, Monte Carlo réellement exécuté (P victoire, handicap, plus/moins).
- Consensus de modèles (`MODEL WEIGHTS NOT YET CALIBRATED` tant que non calibré), kill switch, Model Health, backtest walk-forward avec contrôle d'intégrité (hash) et anti look-ahead, CLV, mémoire par sport/compétition/marché, Auto Discovery expérimental.
- Bankroll : niveaux MICRO/SMALL/STANDARD, `STAKE SIZE TOO LARGE`, simulateur.
- `storageVersion` + migrations avec backup et restauration automatiques ; export/import JSON étendu à EA Memory.
- FAST MODE (coupe animations, réduit les simulations), nombre de simulations configurable (1 000 / 5 000 / 10 000 / 50 000).
- Version affichée dans Model Lab (À propos · Debug) et Aide. Service worker `ea-cabinet-cache-v19` (js/css en réseau d'abord, précachés).
- Tests : 31 (historique) + 120 (EA 3.0) + audit statique + test navigateur mobile.

Correctifs sur le moteur historique :
- Monte Carlo football : biais du rejet Dixon-Coles corrigé (nuls sous-estimés d'environ 4,3 points, victoires à domicile surestimées d'environ 3 points).
- `absenceAdjustment` (basket) : suppression de la pénalité arbitraire de 8 % par absent (retourne 1). L'impact des absences est traité dans Pro 3.0, seulement à partir de statistiques.

Décision utilisateur : pas d'import ni d'analyse de captures d'écran.

## EA-VALUE-2.5.3
Étape intermédiaire : correctif Monte Carlo, harness de tests.

## EA-VALUE-3.0.0 (correctif export)
- L'export JSON inclut maintenant aussi `ea_stagetension_*`, `ea_aggsens_*` (apprentissages par ligue) et `ea_bankroll`, jusque-là oubliés.
