/* ===== js/ea-fdata.js — EA BASE DE SAISON (football-data.co.uk) =====
   Convertit les fichiers CSV de football-data.co.uk (un par championnat et par saison) en matchs pour EA DATABASE.
   Colonnes lues : Div, Date, HomeTeam, AwayTeam, FTHG, FTAG, HS/AS (tirs), HST/AST (tirs cadrés), HC/AC (corners), HF/AF (fautes),
   HY/AY (jaunes), HR/AR (rouges). Cartons = jaunes + rouges. Possession et xG n'existent PAS dans cette source : ils restent UNKNOWN (jamais inventés).
   Un match sans score (pas encore joué) est ignoré. Module pur (aucun DOM) : utilisé par l'application ET par tools/build-season-base.js. */
(function (root) {
  'use strict';
  var VERSION = 'EA-FDATA-1.0';
  // 16 championnats qui fournissent tirs / tirs cadrés / corners / cartons. Les coupes d'Europe n'existent pas dans cette source.
  var DIVS = {
    E0: ['Angleterre', 'Premier League'], E1: ['Angleterre', 'Championship'], SC0: ['Écosse', 'Scottish Premiership'],
    D1: ['Allemagne', 'Bundesliga'], D2: ['Allemagne', '2. Bundesliga'], I1: ['Italie', 'Serie A'], I2: ['Italie', 'Serie B'],
    SP1: ['Espagne', 'La Liga'], SP2: ['Espagne', 'Segunda División'], F1: ['France', 'Ligue 1'], F2: ['France', 'Ligue 2'],
    N1: ['Pays-Bas', 'Eredivisie'], B1: ['Belgique', 'Pro League'], P1: ['Portugal', 'Liga Portugal'], T1: ['Turquie', 'Süper Lig'], G1: ['Grèce', 'Super League']
  };
  // Noms abrégés de la source -> noms courants. Table volontairement courte et SÛRE : tout nom inconnu reste tel quel (à compléter).
  var ALIASES = { 'Man City': 'Manchester City', 'Man United': 'Manchester United', "Nott'm Forest": 'Nottingham Forest', 'Ath Madrid': 'Atlético Madrid',
    'Ath Bilbao': 'Athletic Bilbao', 'Sociedad': 'Real Sociedad', 'Betis': 'Real Betis', 'Vallecano': 'Rayo Vallecano', 'Espanol': 'Espanyol', 'Celta': 'Celta Vigo',
    "M'gladbach": 'Borussia Mönchengladbach', 'Dortmund': 'Borussia Dortmund', 'Leverkusen': 'Bayer Leverkusen', 'Ein Frankfurt': 'Eintracht Francfort', 'Paris SG': 'Paris Saint-Germain' };

  function seasonCode(d) { d = d || new Date(); var y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, a = m >= 7 ? y : y - 1; return String(a).slice(2) + String(a + 1).slice(2); }
  function prevSeasonCode(code) { var a = +code.slice(0, 2) - 1, b = +code.slice(2) - 1; return String(a).padStart(2, '0') + String(b).padStart(2, '0'); }
  function seasonLabel(code) { return '20' + code.slice(0, 2) + '/' + code.slice(2); }
  function url(code, div) { return 'https://www.football-data.co.uk/mmz4281/' + code + '/' + div + '.csv'; }

  // Lecteur CSV : virgules, guillemets, BOM, fins de ligne Windows.
  function csv(text) {
    var t = String(text || '').replace(/^\uFEFF/, ''), rows = [], row = [], cur = '', q = false, i, c;
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c !== '\r') cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.length > 1 || (r[0] || '').trim() !== ''; });
  }
  function isFdata(text) { var h = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] || ''; return /HomeTeam/.test(h) && /AwayTeam/.test(h) && /FTHG/.test(h); }
  function isoDate(s) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(String(s || '').trim()); if (!m) return null;
    var y = m[3].length === 2 ? 2000 + (+m[3]) : +m[3], mo = +m[2], d = +m[1];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function n(v) { if (v == null) return null; v = String(v).trim(); if (v === '') return null; var x = Number(v); return isFinite(x) ? x : null; }
  function team(s) { s = String(s || '').trim(); return ALIASES[s] || s; }
  function sum(a, b) { return a == null || b == null ? a == null ? b : a : a + b; }

  // opts : { div, season ('2627') }. Renvoie { rows, skipped, total, issues }.
  function parse(text, opts) {
    opts = opts || {};
    var T = csv(text), out = { rows: [], skipped: 0, total: 0, fixed: 0, issues: [] };
    if (T.length < 2) { out.issues.push('fichier vide'); return out; }
    var H = {}; T[0].forEach(function (h, i) { H[String(h).replace(/^\uFEFF/, '').trim()] = i; });
    ['HomeTeam', 'AwayTeam', 'FTHG', 'FTAG', 'Date'].forEach(function (k) { if (H[k] == null) out.issues.push('colonne absente : ' + k); });
    if (out.issues.length) return out;
    var get = function (r, k) { return H[k] == null ? null : r[H[k]]; };
    T.slice(1).forEach(function (r) {
      out.total++;
      var div = (get(r, 'Div') || opts.div || '').trim(), d = isoDate(get(r, 'Date')), hs = n(get(r, 'FTHG')), as = n(get(r, 'FTAG')), h = team(get(r, 'HomeTeam')), a = team(get(r, 'AwayTeam'));
      if (!d || hs == null || as == null || !h || !a) { out.skipped++; return; }
      var info = DIVS[div] || [null, div || null], rec = { sport: 'football', div: div || null, country: info[0], competition: info[1], season: opts.season ? seasonLabel(opts.season) : null,
        date: d, home: h, away: a, hs: hs, as: as, source: 'FOOTBALL-DATA',
        shots_h: n(get(r, 'HS')), shots_a: n(get(r, 'AS')), sot_h: n(get(r, 'HST')), sot_a: n(get(r, 'AST')), corners_h: n(get(r, 'HC')), corners_a: n(get(r, 'AC')),
        fouls_h: n(get(r, 'HF')), fouls_a: n(get(r, 'AF')), cards_h: sum(n(get(r, 'HY')), n(get(r, 'HR'))), cards_a: sum(n(get(r, 'AY')), n(get(r, 'AR'))) };
      // Tirs cadrés > tirs : erreur de saisie de la source. Le score est bon : on garde le match et on retire seulement les tirs / tirs cadrés de cette équipe (UNKNOWN), au lieu de perdre tout le match.
      ['h', 'a'].forEach(function (sd) { var sh = rec['shots_' + sd], so = rec['sot_' + sd]; if (sh != null && so != null && so > sh) { delete rec['shots_' + sd]; delete rec['sot_' + sd]; out.fixed++; } });
      Object.keys(rec).forEach(function (k) { if (rec[k] == null) delete rec[k]; });   // pas de null : une stat absente reste UNKNOWN
      out.rows.push(rec);
    });
    return out;
  }

  /* RÉSULTATS EUROPÉENS COLLÉS (pages « résultats par équipe » d'UEFA.com, etc.). Lignes lues : « 08/09/2026 Club Brugge 2-3 Aston Villa »
     ou « Inter 1-0 Shakhtar Donetsk » sous un titre de date (« Tuesday 13 October 2026 » / « 13 octobre 2026 »). Les matchs à venir (« vs ») sont ignorés.
     Aucune statistique (tirs, corners…) : ces pages n'en donnent pas par match. Le même match collé deux fois (page des deux équipes) n'est compté qu'une fois. */
  var EURO_COMPS = { ldc: 'Ligue des Champions', uel: 'Ligue Europa', uecl: 'Ligue Conférence' };
  var EURO_ALIASES = { 'Atlético de Madrid': 'Atlético Madrid', 'Atleti': 'Atlético Madrid', 'Bayern München': 'Bayern Munich', 'Leipzig': 'RB Leipzig', 'Paris': 'Paris Saint-Germain', 'Man City': 'Manchester City', 'Man United': 'Manchester United',
    'Newcastle United': 'Newcastle', 'Tottenham Hotspur': 'Tottenham', 'Wolverhampton Wanderers': 'Wolves', 'AC Milan': 'Milan', 'Internazionale': 'Inter', 'Sporting Lisbon': 'Sporting CP', 'Sp Lisbon': 'Sporting CP', 'FC Porto': 'Porto', 'Slavia Prague': 'Slavia Praha' };
  var MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12 };
  function euroTeam(s) { s = String(s || '').replace(/\s+/g, ' ').trim(); return EURO_ALIASES[s] || s; }
  function seasonFromDate(iso) { var y = +iso.slice(0, 4), m = +iso.slice(5, 7), a = m >= 7 ? y : y - 1; return a + '/' + String(a + 1).slice(2); }
  function parseEuroText(text, opts) {
    opts = opts || {}; var comp = EURO_COMPS[opts.comp] || opts.comp || 'Ligue des Champions', out = { rows: [], skipped: 0, upcoming: 0, total: 0 }, ctx = null, seen = {};
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); if (!line) return;
      var h = /^(?:[A-Za-zÀ-ÿ]+\.?,?\s+)?(\d{1,2})\s+([A-Za-zÀ-ÿ]+)\s+(\d{4})$/.exec(line);       // « Tuesday 13 October 2026 » : titre de date
      if (h) { var mo = MONTHS[h[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()]; if (mo) { ctx = h[3] + '-' + String(mo).padStart(2, '0') + '-' + String(+h[1]).padStart(2, '0'); } return; }
      if (/\s(vs|v)\s/i.test(line) && !/\d\s*[-–]\s*\d/.test(line)) { out.upcoming++; return; }
      var r = /^(?:(\d{1,2})\/(\d{1,2})\/(\d{4})\s+)?(.+?)\s+(\d{1,2})\s*[-–]\s*(\d{1,2})\s+(.+?)\s*(?:\(.*\))?$/.exec(line);
      if (!r) return; out.total++;
      var date = r[1] ? r[3] + '-' + String(+r[2]).padStart(2, '0') + '-' + String(+r[1]).padStart(2, '0') : ctx;
      if (!date) { out.skipped++; return; }
      var home = euroTeam(r[4]), away = euroTeam(r[7]), key = date + '|' + home + '|' + away; if (seen[key]) return; seen[key] = 1;
      out.rows.push({ sport: 'football', competition: comp, season: seasonFromDate(date), date: date, home: home, away: away, hs: +r[5], as: +r[6], source: 'UEFA-PASTE' });
    });
    return out;
  }
  var api = { prevSeasonCode: prevSeasonCode, EURO_COMPS: EURO_COMPS, parseEuroText: parseEuroText, VERSION: VERSION, DIVS: DIVS, ALIASES: ALIASES, seasonCode: seasonCode, seasonLabel: seasonLabel, url: url, csv: csv, isFdata: isFdata, isoDate: isoDate, parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.EAFD = api;
})(typeof window !== 'undefined' ? window : globalThis);
