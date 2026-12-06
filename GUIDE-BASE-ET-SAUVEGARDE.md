# Base de saison et protection de tes données — guide pas à pas

## 1. Pourquoi tout a disparu
L'application garde tes matchs **dans le navigateur** du téléphone. Quand tu coches « Cookies et données de sites » (ou « Effacer le stockage » de Chrome), le navigateur supprime tout ce que le site avait enregistré. L'application est restée, les données non. Ces 287 matchs ne peuvent pas être récupérés : ils n'existaient nulle part ailleurs.

## 2. Pour libérer de la place SANS perdre tes données
Chrome → ⋮ → Paramètres → Confidentialité → Supprimer les données de navigation → **Avancé** :
- ✅ coche seulement **« Images et fichiers en cache »**
- ❌ ne coche **pas** « Cookies et données de sites »
Évite aussi Paramètres Android → Applications → Chrome → « Vider le stockage ».

## 3. Sauvegarde (dans l'application : Histoire → Réglages)
- **📤 Envoyer (Drive, WhatsApp…)** : envoie un fichier de sauvegarde vers Drive, WhatsApp, e-mail… C'est une copie **en dehors** du navigateur : elle survit à tout nettoyage.
- L'application te rappelle de sauvegarder tous les 3 jours (ou après 10 nouveaux matchs).
- Après un effacement : « Restaurer ma sauvegarde » (ou Réglages → Importer) remet tout.

## 4. La base de saison (16 championnats)
Source : football-data.co.uk. Contient, pour chaque match joué depuis le début de la saison : score, tirs, tirs cadrés, corners, fautes, cartons.
**Non disponibles dans cette source** : possession, xG, et les compétitions européennes (Ligue des champions, Europa…).
Championnats : Premier League, Championship, Écosse, Bundesliga, 2. Bundesliga, Serie A, Serie B, La Liga, Segunda, Ligue 1, Ligue 2, Eredivisie, Pro League belge, Liga Portugal, Süper Lig, Super League grecque.

### Mise en route (une seule fois)
1. Mets tous les fichiers de ce dossier dans ton dépôt GitHub (y compris le dossier caché `.github` : sur GitHub, « Add file » → « Upload files », glisse aussi le dossier).
2. Sur GitHub : onglet **Actions** → **Mise à jour de la base de stats** → **Run workflow**. Attends 1 à 2 minutes.
3. Regarde si le fichier `data/season-base.json` s'est rempli (il doit peser plusieurs centaines de Ko). Si l'étape a échoué (croix rouge), envoie-moi la capture du message d'erreur.
4. Ensuite GitHub le met à jour **tout seul chaque jour**. L'application le charge toute seule au démarrage (et le recharge après un effacement). Bouton manuel : EA DATABASE → « Charger / mettre à jour la base de saison ».

### Sans GitHub Actions (plan B)
Télécharge les fichiers de ta saison sur football-data.co.uk (ex. `E0.csv`, `SP1.csv`…) puis EA DATABASE → « Choisir le fichier » : tu peux en choisir plusieurs à la fois.

## 5. À savoir
- Tes propres matchs (même date, mêmes équipes) ne sont **jamais écrasés** par la base.
- Les noms d'équipes viennent de la source (quelques abréviations sont corrigées). Si un nom diffère de celui que tu tapes, dis-le-moi : j'ajoute la correspondance.
- Je n'ai pas pu télécharger les données depuis mon environnement (pas d'accès à Internet) : le fichier livré est donc **vide** et se remplit à l'étape 4.
