/* ===== js/ea-league.js — EA CHAMPIONNATS : relie la BASE DE SAISON (EA DATABASE) aux champs de l'analyse =====
   Avant : la liste des championnats ne venait que de vos analyses, la moyenne de buts d'un championnat tombait sur un tableau figé de 2024-25,
   et rien ne remplissait les séries des équipes. Ici (fonctions pures, sans DOM) :
   - leagueKey : « LALIGA », « La Liga », « laliga » = le même championnat (accents, casse, espaces et fautes courantes ignorés) ;
   - competitions / leagueStats : liste des championnats et moyennes de la saison la plus récente trouvée dans la base ;
   - findTeam / teamForm / teamAvgStats / leagueTable : retrouver une équipe (noms abrégés tolérés) et en tirer séries, moyennes et classement.
   Rien n'est inventé : sans match en base, les fonctions renvoient null. */
(function (root) {
  'use strict';
  var VERSION = 'EA-LEAGUE-1.0';
  function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  // Variantes courantes d'écriture -> clé unique. Table courte et sûre ; un nom inconnu garde sa propre clé.
  var LEAGUE_ALIAS = { premiereligue: 'premierleague', premiereleague: 'premierleague', epl: 'premierleague', englishpremierleague: 'premierleague',
    primeradivision: 'laliga', laliga1: 'laliga', laligaea: 'laliga', laliga2: 'segundadivision', segunda: 'segundadivision', laligahypermotion: 'segundadivision', laligasmartbank: 'segundadivision',
    bundesliga1: 'bundesliga', bundesliga2: '2bundesliga', eredivise: 'eredivisie', jupilerproleague: 'proleague', belgianproleague: 'proleague', jupilerleague: 'proleague', belgique: 'proleague',
    primeiraliga: 'ligaportugal', liganos: 'ligaportugal', portugalliga: 'ligaportugal', sperlig: 'superlig', trendyolsuperlig: 'superlig', scottishpremiership: 'scottishpremiership', scotlandpremiership: 'scottishpremiership',
    championnatd: 'championship', efl: 'championship', serie1: 'seriea', ligue1ubereats: 'ligue1', ligue1mcdonalds: 'ligue1', ligue2bkt: 'ligue2' };
  function leagueKey(name) { var k = norm(name).replace(/[^a-z0-9]+/g, ''); return LEAGUE_ALIAS[k] || k; }
  // Surnoms usuels -> nom tel qu'écrit dans la base (football-data). Table courte ; le reste passe par la recherche exacte puis unique.
  var TEAM_ALIAS = { psg: 'paris saint-germain', om: 'marseille', ol: 'lyon', barca: 'barcelona', 'fc barcelone': 'barcelona', barcelone: 'barcelona', real: 'real madrid', atletico: 'atletico madrid', 'atletico de madrid': 'atletico madrid',
    'man utd': 'manchester united', 'man u': 'manchester united', 'man united': 'manchester united', 'man city': 'manchester city', spurs: 'tottenham', juve: 'juventus', bayern: 'bayern munich', 'bayern munchen': 'bayern munich',
    'inter milan': 'inter', internazionale: 'inter', 'ac milan': 'milan', wolves: 'wolves', newcastle: 'newcastle', 'nottingham forest': "nott'm forest", 'borussia dortmund': 'dortmund', 'bayer leverkusen': 'leverkusen' };
  function ok(m) { return m && m.home && m.away && m.hs != null && m.as != null; }
  function seasonOf(matches, key) { var best = null; matches.forEach(function (m) { if (leagueKey(m.competition) === key && m.season && (!best || m.season > best)) best = m.season; }); return best; }

  // Championnats de la saison la plus récente : [{ key, name, n, season, country }], les plus fournis d'abord. Le nom affiché est celui de la base de saison s'il existe.
  function competitions(matches) {
    var g = {};
    (matches || []).forEach(function (m) {
      if (!ok(m) || !m.competition) return; var k = leagueKey(m.competition), e = g[k] || (g[k] = { key: k, names: {}, n: 0, season: null, country: null, rows: [] });
      var w = m.source === 'FOOTBALL-DATA' ? 1000 : 1; e.names[m.competition] = (e.names[m.competition] || 0) + w; if (m.country && !e.country) e.country = m.country; e.rows.push(m);
    });
    return Object.keys(g).map(function (k) {
      var e = g[k], nm = Object.keys(e.names).sort(function (a, b) { return e.names[b] - e.names[a]; })[0], s = seasonOf(e.rows, k);
      return { key: k, name: nm, n: e.rows.filter(function (m) { return !s || m.season === s; }).length, season: s, country: e.country };
    }).sort(function (a, b) { return b.n - a.n; });
  }
  // Moyennes de la saison la plus récente pour un championnat (nom libre) ; null si moins de minN matchs.
  function leagueStats(matches, league, minN) {
    var key = leagueKey(league); if (!key) return null; var s = seasonOf(matches || [], key); if (!s) return null;
    var rows = matches.filter(function (m) { return ok(m) && leagueKey(m.competition) === key && m.season === s; });
    if (rows.length < (minN || 30)) return null;
    var hg = 0, ag = 0, hw = 0, aw = 0, d = 0; rows.forEach(function (m) { hg += m.hs; ag += m.as; if (m.hs > m.as) hw++; else if (m.hs < m.as) aw++; else d++; });
    var n = rows.length; return { avgHomeGoals: hg / n, avgAwayGoals: ag / n, homeWinPct: hw / n, awayWinPct: aw / n, drawPct: d / n, n: n, season: s, source: 'base' };
  }
  function teamNames(matches) { var set = {}; (matches || []).forEach(function (m) { if (ok(m)) { set[m.home] = 1; set[m.away] = 1; } }); return Object.keys(set).sort(); }
  // Retrouve une équipe de la base à partir de ce que vous tapez. Renvoie { name, how } ou { name:null, candidates }.
  function findTeam(matches, query) {
    var q = norm(query); if (q.length < 2) return { name: null, candidates: [] };
    var names = teamNames(matches), by = {}; names.forEach(function (n) { by[norm(n)] = n; });
    if (by[q]) return { name: by[q], how: 'exact' };
    var al = TEAM_ALIAS[q]; if (al && by[al]) return { name: by[al], how: 'alias' };
    if (al) { var hit = names.filter(function (n) { return norm(n).indexOf(al) === 0; }); if (hit.length === 1) return { name: hit[0], how: 'alias' }; }
    if (q.length >= 4) {
      var c = names.filter(function (n) { var x = norm(n); var rest = q.indexOf(x) === 0 ? q.slice(x.length).trim() : null;   // « Real Madrid CF » = « Real Madrid » ; « Inter Miami » ≠ « Inter »
        return x.indexOf(q) === 0 || (' ' + x).indexOf(' ' + q) >= 0 || (x.length >= 4 && rest !== null && /^(fc|cf|afc|sc|ac|club)?$/.test(rest)); });
      if (c.length === 1) return { name: c[0], how: 'unique' };
      return { name: null, candidates: c.slice(0, 5) };
    }
    return { name: null, candidates: [] };
  }
  function playedBy(matches, team) {
    return (matches || []).filter(function (m) { return ok(m) && (m.home === team || m.away === team); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  // Séries [buts de l'équipe, buts de l'adversaire], du plus ancien au plus récent (ordre interne de l'application). venue : 'home' | 'away' | null.
  function teamForm(matches, team, n, venue) {
    var rows = playedBy(matches, team).filter(function (m) { return venue === 'home' ? m.home === team : venue === 'away' ? m.away === team : true; });
    return rows.slice(-(n || 5)).map(function (m) { return m.home === team ? [m.hs, m.as] : [m.as, m.hs]; });
  }
  // Moyennes de l'équipe sur ses n derniers matchs (stat par stat : seuls les matchs où la stat existe comptent). Possession / xG : absents -> null.
  function teamAvgStats(matches, team, n) {
    var rows = playedBy(matches, team).slice(-(n || 10)), out = { n: rows.length }, def = { sot: 'sot', shots: 'shots', corners: 'corners', cards: 'cards', fouls: 'fouls' };
    Object.keys(def).forEach(function (k) {
      var s = 0, c = 0; rows.forEach(function (m) { var st = m.stats || {}, v = st[def[k] + (m.home === team ? '_h' : '_a')]; if (v != null && isFinite(v)) { s += v; c++; } });
      out[k] = c >= 3 ? s / c : null; out[k + 'N'] = c;
    });
    return out;
  }
  // Classement de la saison la plus récente du championnat d'une équipe : { rank, points, totalTeams, played, competition, season } ou null.
  function leagueTable(matches, team) {
    var last = playedBy(matches, team).slice(-1)[0]; if (!last || !last.competition) return null;
    var key = leagueKey(last.competition), rows = matches.filter(function (m) { return ok(m) && leagueKey(m.competition) === key && m.season === last.season; });
    if (rows.length < 10) return null;
    var T = {}; rows.forEach(function (m) {
      var h = T[m.home] || (T[m.home] = { t: m.home, p: 0, gd: 0, gf: 0, n: 0 }), a = T[m.away] || (T[m.away] = { t: m.away, p: 0, gd: 0, gf: 0, n: 0 });
      h.n++; a.n++; h.gf += m.hs; a.gf += m.as; h.gd += m.hs - m.as; a.gd += m.as - m.hs;
      if (m.hs > m.as) h.p += 3; else if (m.hs < m.as) a.p += 3; else { h.p++; a.p++; }
    });
    var L = Object.keys(T).map(function (k) { return T[k]; }).sort(function (x, y) { return y.p - x.p || y.gd - x.gd || y.gf - x.gf; }), i = L.findIndex(function (x) { return x.t === team; });
    return i < 0 ? null : { rank: i + 1, points: L[i].p, totalTeams: L.length, played: L[i].n, competition: last.competition, season: last.season };
  }
  var api = { VERSION: VERSION, norm: norm, leagueKey: leagueKey, competitions: competitions, leagueStats: leagueStats, teamNames: teamNames, findTeam: findTeam, teamForm: teamForm, teamAvgStats: teamAvgStats, leagueTable: leagueTable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.EAL = api;
})(typeof window !== 'undefined' ? window : globalThis);
