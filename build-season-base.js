// Construit data/season-base.json (ou season-base.json à la racine) : tous les matchs JOUÉS de la saison en cours ET de la saison précédente,
// 16 championnats, avec leurs statistiques (source : football-data.co.uk). La saison précédente sert aux séries d'avant-saison et aux confrontations directes.
// Usage : node tools/build-season-base.js [codeSaison]   (ex. 2627 pour 2026/27 ; par défaut : saison en cours). Nécessite Node 18+ (fetch).
// Un championnat qui échoue garde ses anciens matchs ; rien n'est écrit si aucun téléchargement n'a réussi.
const fs = require('fs'), path = require('path');
// Deux dispositions possibles : dépôt « à plat » (tout à la racine) ou avec dossiers (js/, data/, tools/). Détecté automatiquement.
const FLAT = fs.existsSync(path.join(__dirname, 'ea-fdata.js'));
const F = require(FLAT ? './ea-fdata.js' : '../js/ea-fdata.js');
const OUT = FLAT ? path.join(__dirname, 'season-base.json') : path.join(__dirname, '..', 'data', 'season-base.json');
(async () => {
  const code = process.argv[2] || F.seasonCode(new Date()), label = F.seasonLabel(code), prev = F.prevSeasonCode(code), prevLabel = F.seasonLabel(prev);
  let old = { rows: [] }; try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { }
  const keepOld = old.rows || [], rows = [], leagues = {};
  for (const div of Object.keys(F.DIVS)) {
    leagues[div] = { name: F.DIVS[div][1], ok: true, matches: 0, previousMatches: 0 };
    for (const [sc, lb, isCur] of [[code, label, true], [prev, prevLabel, false]]) {
      try {
        const res = await fetch(F.url(sc, div), { headers: { 'user-agent': 'EA-Value-Pro base builder' } });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const p = F.parse(await res.text(), { div, season: sc });
        if (p.issues.length) throw new Error(p.issues.join(', '));
        p.rows.forEach(r => rows.push(r)); leagues[div][isCur ? 'matches' : 'previousMatches'] = p.rows.length; if (isCur) leagues[div].lastDate = p.rows.reduce((m, r) => r.date > m ? r.date : m, '');
      } catch (e) {
        // échec : on garde ce que la version précédente du fichier contenait pour ce championnat et cette saison
        const kept = keepOld.filter(r => r.div === div && r.season === lb); kept.forEach(r => rows.push(r)); leagues[div][isCur ? 'matches' : 'previousMatches'] = kept.length;
        if (isCur) { leagues[div].ok = false; leagues[div].error = String(e.message || e); } else leagues[div].previousError = String(e.message || e);
      }
    }
    console.log(div.padEnd(4), F.DIVS[div][1].padEnd(22), leagues[div].ok ? 'OK    ' : 'ÉCHEC ', leagues[div].matches, '+', leagues[div].previousMatches, 'matchs (saison précédente) · dernier match :', leagues[div].lastDate || '?', leagues[div].error || '', leagues[div].previousError ? '| précédente : ' + leagues[div].previousError : '');
  }
  if (!Object.values(leagues).some(l => l.ok)) { console.error('Aucun téléchargement réussi : fichier non modifié.'); process.exit(1); }
  rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  fs.writeFileSync(OUT, JSON.stringify({ version: 2, generatedAt: new Date().toISOString(), season: label, previousSeason: prevLabel, source: 'football-data.co.uk', note: 'Tirs, tirs cadrés, corners, fautes, cartons. Possession et xG non disponibles dans cette source.', leagues, rows }));
  console.log('Écrit :', rows.length, 'matchs →', OUT);
})();
