// Construit data/season-base.json : tous les matchs JOUÉS de la saison, 16 championnats, avec leurs statistiques (source : football-data.co.uk).
// Usage : node tools/build-season-base.js [codeSaison]   (ex. 2627 pour 2026/27 ; par défaut : saison en cours). Nécessite Node 18+ (fetch).
// Un championnat qui échoue garde ses anciens matchs ; rien n'est écrit si aucun téléchargement n'a réussi.
const fs = require('fs'), path = require('path');
// Deux dispositions possibles : dépôt « à plat » (tout à la racine) ou avec dossiers (js/, data/, tools/). Détecté automatiquement.
const FLAT = fs.existsSync(path.join(__dirname, 'ea-fdata.js'));
const F = require(FLAT ? './ea-fdata.js' : '../js/ea-fdata.js');
const OUT = FLAT ? path.join(__dirname, 'season-base.json') : path.join(__dirname, '..', 'data', 'season-base.json');
(async () => {
  const code = process.argv[2] || F.seasonCode(new Date()), label = F.seasonLabel(code);
  let old = { rows: [] }; try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) { }
  const keepOld = old.season === label ? old.rows || [] : [], rows = [], leagues = {};
  for (const div of Object.keys(F.DIVS)) {
    try {
      const res = await fetch(F.url(code, div), { headers: { 'user-agent': 'EA-Value-Pro base builder' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const p = F.parse(await res.text(), { div, season: code });
      if (p.issues.length) throw new Error(p.issues.join(', '));
      p.rows.forEach(r => rows.push(r)); leagues[div] = { name: F.DIVS[div][1], matches: p.rows.length, ok: true };
    } catch (e) {
      leagues[div] = { name: F.DIVS[div][1], ok: false, error: String(e.message || e) };
      keepOld.filter(r => r.div === div).forEach(r => rows.push(r)); leagues[div].matches = keepOld.filter(r => r.div === div).length;
    }
    console.log(div.padEnd(4), F.DIVS[div][1].padEnd(22), leagues[div].ok ? 'OK    ' : 'ÉCHEC ', leagues[div].matches, 'matchs', leagues[div].error || '');
  }
  if (!Object.values(leagues).some(l => l.ok)) { console.error('Aucun téléchargement réussi : fichier non modifié.'); process.exit(1); }
  rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  fs.writeFileSync(OUT, JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), season: label, source: 'football-data.co.uk', note: 'Tirs, tirs cadrés, corners, fautes, cartons. Possession et xG non disponibles dans cette source.', leagues, rows }));
  console.log('Écrit :', rows.length, 'matchs →', OUT);
})();
