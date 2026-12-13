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
    bundesliga1: 'bundesliga', bundesligaallemande: 'bundesliga', germanbundesliga: 'bundesliga', bundesligaautrichienne: 'austrianbundesliga', bundesligaautrichien: 'austrianbundesliga', bundesligaautriche: 'austrianbundesliga',
    bundesligadautriche: 'austrianbundesliga', bundesligaaustria: 'austrianbundesliga', austrianbundesliga: 'austrianbundesliga', austriabundesliga: 'austrianbundesliga', bundesliga2: '2bundesliga', eredivise: 'eredivisie', jupilerproleague: 'proleague', belgianproleague: 'proleague', jupilerleague: 'proleague', belgique: 'proleague',
    primeiraliga: 'ligaportugal', liganos: 'ligaportugal', portugalliga: 'ligaportugal', sperlig: 'superlig', trendyolsuperlig: 'superlig', scottishpremiership: 'scottishpremiership', scotlandpremiership: 'scottishpremiership',
    liguedeschampions: 'championsleague', uefachampionsleague: 'championsleague', ldc: 'championsleague', ligueeuropa: 'europaleague', uefaeuropaleague: 'europaleague', uel: 'europaleague',
    ligueconference: 'conferenceleague', liguedelaconference: 'conferenceleague', uefaconferenceleague: 'conferenceleague', uecl: 'conferenceleague', championnatd: 'championship', efl: 'championship', serie1: 'seriea', ligue1ubereats: 'ligue1', ligue1mcdonalds: 'ligue1', ligue2bkt: 'ligue2' };
  function leagueKey(name) { var k = norm(name).replace(/[^a-z0-9]+/g, ''); return LEAGUE_ALIAS[k] || k; }
  // Surnoms usuels -> nom tel qu'écrit dans la base (football-data). Table courte ; le reste passe par la recherche exacte puis unique.
  var TEAM_ALIAS = { psg: 'paris saint-germain', om: 'marseille', ol: 'lyon', barca: 'barcelona', 'fc barcelone': 'barcelona', barcelone: 'barcelona', real: 'real madrid', atletico: 'atletico madrid', 'atletico de madrid': 'atletico madrid',
    'man utd': 'manchester united', 'man u': 'manchester united', 'man united': 'manchester united', 'man city': 'manchester city', spurs: 'tottenham', juve: 'juventus', bayern: 'bayern munich', 'bayern munchen': 'bayern munich',
    'inter milan': 'inter', internazionale: 'inter', 'ac milan': 'milan', wolves: 'wolves', newcastle: 'newcastle', 'nottingham forest': "nott'm forest", 'borussia dortmund': 'dortmund', 'bayer leverkusen': 'leverkusen' };
  var EURO_KEYS = { ldc: 'championsleague', uel: 'europaleague', uecl: 'conferenceleague' };   // code de l'application -> clé de compétition
  function isEuropeKey(k) { return k === 'championsleague' || k === 'europaleague' || k === 'conferenceleague'; }
  // Une même équipe peut s'écrire de plusieurs façons selon la source (UEFA, football-data, vos saisies) : on compare sur cette clé.
  var TEAM_EQUIV = { 'atletico de madrid': 'atletico madrid', 'ath madrid': 'atletico madrid', 'bayern munchen': 'bayern munich', leipzig: 'rb leipzig', 'sp lisbon': 'sporting cp', 'sporting lisbon': 'sporting cp',
    paris: 'paris saint-germain', 'paris sg': 'paris saint-germain', psg: 'paris saint-germain', 'paris saint germain': 'paris saint-germain', 'man city': 'manchester city', 'man united': 'manchester united', 'man utd': 'manchester united',
    'newcastle united': 'newcastle', 'tottenham hotspur': 'tottenham', spurs: 'tottenham', 'wolverhampton wanderers': 'wolves', 'ac milan': 'milan', internazionale: 'inter', 'inter milan': 'inter', 'borussia dortmund': 'dortmund',
    'bayer leverkusen': 'leverkusen', 'real sociedad': 'sociedad', 'real betis': 'betis', 'celta vigo': 'celta', 'rayo vallecano': 'vallecano', 'athletic bilbao': 'ath bilbao', 'eintracht francfort': 'ein frankfurt', 'eintracht frankfurt': 'ein frankfurt',
    'borussia monchengladbach': "m'gladbach", 'nottingham forest': "nott'm forest", 'fc porto': 'porto',
    seville: 'sevilla', 'fc seville': 'sevilla', hambourg: 'hamburg', 'hambourg sv': 'hamburg', naples: 'napoli', rome: 'roma', 'as rome': 'roma', genes: 'genoa', florence: 'fiorentina', cologne: 'fc koln', koln: 'fc koln', koeln: 'fc koln',
    mayence: 'mainz', 'mainz 05': 'mainz', breme: 'werder bremen', bremen: 'werder bremen', fribourg: 'freiburg', augsbourg: 'augsburg', wolfsbourg: 'wolfsburg', francfort: 'ein frankfurt', gladbach: "m'gladbach", 'monchengladbach': "m'gladbach",
    munich: 'bayern munich', bayern: 'bayern munich', majorque: 'mallorca', valence: 'valencia', bilbao: 'ath bilbao', 'athletic club': 'ath bilbao', 'saint-etienne': 'st etienne', 'saint etienne': 'st etienne',
    'olympique lyonnais': 'lyon', 'olympique de marseille': 'marseille', 'olympique marseille': 'marseille', anvers: 'antwerp', bruges: 'club brugge', gand: 'gent', psv: 'psv eindhoven', sporting: 'sporting cp', braga: 'sp braga',
    'leeds united': 'leeds', 'west ham united': 'west ham', 'leicester city': 'leicester', 'brighton & hove albion': 'brighton', 'brighton and hove albion': 'brighton', 'newcastle utd': 'newcastle', 'slavia prague': 'slavia praha', 'bodo/glimt': 'bodo glimt', 'bodo glimt': 'bodo glimt' };
  function teamKey(name) { var k = norm(name); return TEAM_EQUIV[k] || k; }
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
    rows = uniq(rows);
    var fd = rows.filter(function (m) { return m.source === 'FOOTBALL-DATA'; });
    if (fd.length >= (minN || 30)) rows = fd;   // championnat complet de la base : vos saisies (écritures variées, autre pays) ne faussent pas les moyennes
    if (rows.length < (minN || 30)) return null;
    var hg = 0, ag = 0, hw = 0, aw = 0, d = 0; rows.forEach(function (m) { hg += m.hs; ag += m.as; if (m.hs > m.as) hw++; else if (m.hs < m.as) aw++; else d++; });
    var n = rows.length; return { avgHomeGoals: hg / n, avgAwayGoals: ag / n, homeWinPct: hw / n, awayWinPct: aw / n, drawPct: d / n, n: n, season: s, source: 'base' };
  }
  // Un nom par équipe (clé tolérante) : celui de la base football-data s'il existe, sinon le premier rencontré (vos saisies).
  function canonicalNames(matches) {
    var byKey = {}, fromBase = {};
    (matches || []).forEach(function (m) { if (!ok(m)) return; [m.home, m.away].forEach(function (t) { var k = teamKey(t); if (m.source === 'FOOTBALL-DATA') { if (!fromBase[k]) fromBase[k] = t; } else if (!byKey[k]) byKey[k] = t; }); });
    var out = {}; Object.keys(byKey).forEach(function (k) { out[k] = byKey[k]; }); Object.keys(fromBase).forEach(function (k) { out[k] = fromBase[k]; });
    return Object.keys(out).map(function (k) { return out[k]; }).sort();
  }
  // Noms proposés à la saisie : équipes de la base (football-data / résultats européens collés) ; vos propres noms seulement s'ils reviennent dans 3 matchs au moins
  // (une faute de frappe isolée n'est pas proposée). Un seul nom par équipe (« Séville » et « Sevilla » = une ligne).
  function suggestNames(matches) {
    var cnt = {}, base = {}, mine = {};
    (matches || []).forEach(function (m) { if (!ok(m)) return; [m.home, m.away].forEach(function (t) { var k = teamKey(t); cnt[k] = (cnt[k] || 0) + 1; if (m.source === 'FOOTBALL-DATA' || m.source === 'UEFA-PASTE') { if (!base[k]) base[k] = t; } else if (!mine[k]) mine[k] = t; }); });
    return Object.keys(cnt).filter(function (k) { return base[k] || cnt[k] >= 3; }).map(function (k) { return base[k] || mine[k]; }).sort();
  }
  function teamNames(matches) { var set = {}; (matches || []).forEach(function (m) { if (ok(m)) { set[m.home] = 1; set[m.away] = 1; } }); return Object.keys(set).sort(); }
  // Retrouve une équipe de la base à partir de ce que vous tapez. Renvoie { name, how } ou { name:null, candidates }.
  function findTeam(matches, query, compKey) {
    var q = norm(query); if (q.length < 2) return { name: null, candidates: [] };
    var pool = inComp(matches, compKey), names = canonicalNames(pool), by = {}; names.forEach(function (n) { by[norm(n)] = n; });
    if (by[q]) return { name: by[q], how: 'exact' };
    var byKey = {}; names.forEach(function (n) { byKey[teamKey(n)] = n; });
    if (byKey[teamKey(query)]) return { name: byKey[teamKey(query)], how: 'alias' };   // « PSG » = « Paris SG » = « Paris Saint-Germain » selon la source
    var al = TEAM_ALIAS[q]; if (al && by[al]) return { name: by[al], how: 'alias' };
    if (al) { var hit = names.filter(function (n) { return norm(n).indexOf(al) === 0; }); if (hit.length === 1) return { name: hit[0], how: 'alias' }; }
    if (q.length >= 4) {
      var c = names.filter(function (n) { var x = norm(n); var rest = q.indexOf(x) === 0 ? q.slice(x.length).trim() : null;   // « Real Madrid CF » = « Real Madrid » ; « Inter Miami » ≠ « Inter »
        return x.indexOf(q) === 0 || (' ' + x).indexOf(' ' + q) >= 0 || (x.length >= 4 && rest !== null && /^(fc|cf|afc|sc|ac|club)?$/.test(rest)); });
      if (c.length === 1) return { name: c[0], how: 'unique' };
      if (c.length > 1) return { name: null, candidates: c.slice(0, 5) };
    }
    return closest(names, q);
  }
  // Matchs joués par l'équipe (comparaison tolérante sur le nom). Avec compKey : uniquement cette compétition, saison la plus récente.
  function inComp(matches, compKey) {
    if (!compKey) return matches || [];
    var s = seasonOf(matches || [], compKey); return (matches || []).filter(function (m) { return leagueKey(m.competition) === compKey && (!s || m.season === s); });
  }
  function isTeam(m, team, side) { var t = teamKey(team); return side === 'home' ? teamKey(m.home) === t : side === 'away' ? teamKey(m.away) === t : (teamKey(m.home) === t || teamKey(m.away) === t); }
  // Écritures proches : « seville »/« sevilla », « hambourg »/« hamburg », « fc koln »/« cologne »... Une équipe est choisie seulement si elle est NETTEMENT la plus proche.
  function core(x) { return norm(x).replace(/\b(fc|cf|afc|sc|ac|as|sv|vfb|vfl|tsg|rc|ssc|ud|cd|ca)\b/g, ' ').replace(/[^a-z0-9]+/g, ''); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j; if (!m) return n; if (!n) return m;
    for (i = 0; i <= m; i++) d[i] = [i]; for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function closest(names, q) {
    var cq = core(q); if (cq.length < 4) return { name: null, candidates: [] };
    var sc = names.map(function (n) { var cn = core(n); return { n: n, d: lev(cq, cn), len: Math.max(cq.length, cn.length) }; }).sort(function (x, y) { return x.d - y.d; });
    var best = sc[0], second = sc[1], lim = Math.max(1, Math.floor(best ? best.len / 4 : 1));
    if (best && best.d <= lim && (!second || second.d > best.d)) return { name: best.n, how: 'proche' };
    return { name: null, candidates: sc.filter(function (x) { return x.d <= Math.ceil(x.len / 2); }).slice(0, 3).map(function (x) { return x.n; }) };
  }
  // Un même match saisi à la main (« Séville ») et présent dans la base (« Sevilla ») ne doit compter qu'une fois : on garde celui de la base.
  function uniq(rows) {
    var seen = {}, out = [];
    rows.slice().sort(function (a, b) { return (a.source === 'FOOTBALL-DATA' ? 0 : 1) - (b.source === 'FOOTBALL-DATA' ? 0 : 1); }).forEach(function (m) { var k = m.date + '|' + teamKey(m.home) + '|' + teamKey(m.away); if (!seen[k]) { seen[k] = 1; out.push(m); } });
    return out;
  }
  function playedBy(matches, team, compKey) {
    return uniq(inComp(matches, compKey).filter(function (m) { return ok(m) && isTeam(m, team); })).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  // Séries [buts de l'équipe, buts de l'adversaire], du plus ancien au plus récent (ordre interne de l'application). venue : 'home' | 'away' | null.
  function teamForm(matches, team, n, venue, compKey) {
    var rows = playedBy(matches, team, compKey).filter(function (m) { return venue === 'home' ? isTeam(m, team, 'home') : venue === 'away' ? isTeam(m, team, 'away') : true; });
    return rows.slice(-(n || 5)).map(function (m) { return isTeam(m, team, 'home') ? [m.hs, m.as] : [m.as, m.hs]; });
  }
  // Matchs de l'équipe dans UNE compétition (ex. Ligue des Champions), du plus ancien au plus récent : [{ f, a, venue:'D'|'E', date }]. Jamais ceux d'une autre compétition.
  function compMatches(matches, team, compKey) {
    return playedBy(matches, team, compKey).map(function (m) { var h = isTeam(m, team, 'home'); return { f: h ? m.hs : m.as, a: h ? m.as : m.hs, venue: h ? 'D' : 'E', date: m.date }; });
  }
  // Confrontations directes, toutes compétitions et saisons de la base : « A VS B » = A reçoit B, « B VS A » = B reçoit A.
  // Paires [buts de l'équipe qui reçoit, buts de l'autre], du plus ancien au plus récent (ordre interne de l'application), n derniers matchs de chaque sens.
  function h2h(matches, teamA, teamB, n) {
    function dir(h, a) {
      return uniq((matches || []).filter(function (m) { return ok(m) && isTeam(m, h, 'home') && isTeam(m, a, 'away'); }))
        .sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; }).slice(-(n || 5)).map(function (m) { return [m.hs, m.as]; });
    }
    return { ab: dir(teamA, teamB), ba: dir(teamB, teamA) };
  }
  // Moyennes de l'équipe sur ses n derniers matchs (stat par stat : seuls les matchs où la stat existe comptent). Possession / xG : absents -> null.
  function teamAvgStats(matches, team, n, compKey) {
    var rows = playedBy(matches, team, compKey).slice(-(n || 10)), out = { n: rows.length }, def = { sot: 'sot', shots: 'shots', corners: 'corners', cards: 'cards', fouls: 'fouls' };
    Object.keys(def).forEach(function (k) {
      var s = 0, c = 0; rows.forEach(function (m) { var st = m.stats || {}, v = st[def[k] + (isTeam(m, team, 'home') ? '_h' : '_a')]; if (v != null && isFinite(v)) { s += v; c++; } });
      out[k] = c >= 3 ? s / c : null; out[k + 'N'] = c;
    });
    return out;
  }
  // Équipes du championnat COMPLET de la base (source football-data) pour une compétition : { n, keys:{clé d'équipe:true}, season } ou null.
  function baseLeague(matches, compKey) {
    var s = seasonOf(matches || [], compKey); if (!s) return null;
    var rows = (matches || []).filter(function (m) { return ok(m) && leagueKey(m.competition) === compKey && m.season === s && m.source === 'FOOTBALL-DATA'; });
    if (rows.length < 10) return null;
    var keys = {}, n = 0; rows.forEach(function (m) { [m.home, m.away].forEach(function (t) { var k = teamKey(t); if (!keys[k]) { keys[k] = true; n++; } }); });
    return { n: n, keys: keys, season: s, rows: rows };
  }
  // Classement de la saison la plus récente. Calculé UNIQUEMENT sur le championnat complet de la base : un classement fait avec des matchs saisis
  // à la main serait faux (équipes manquantes ou d'un autre pays : « 21 équipes en Bundesliga »). Équipe absente de la base du championnat -> null.
  function leagueTable(matches, team, compKey) {
    var last = playedBy(matches, team, compKey).slice(-1)[0]; if (!last || !last.competition) return null;
    var key = compKey || leagueKey(last.competition), B = baseLeague(matches, key); if (!B || !B.keys[teamKey(team)]) return null;
    var T = {}; B.rows.forEach(function (m) {
      var hk = teamKey(m.home), ak = teamKey(m.away), h = T[hk] || (T[hk] = { t: m.home, p: 0, gd: 0, gf: 0, n: 0 }), a = T[ak] || (T[ak] = { t: m.away, p: 0, gd: 0, gf: 0, n: 0 });
      h.n++; a.n++; h.gf += m.hs; a.gf += m.as; h.gd += m.hs - m.as; a.gd += m.as - m.hs;
      if (m.hs > m.as) h.p += 3; else if (m.hs < m.as) a.p += 3; else { h.p++; a.p++; }
    });
    var L = Object.keys(T).map(function (k) { return T[k]; }).sort(function (x, y) { return y.p - x.p || y.gd - x.gd || y.gf - x.gf; }), i = L.findIndex(function (x) { return teamKey(x.t) === teamKey(team); });
    return i < 0 ? null : { rank: i + 1, points: L[i].p, totalTeams: L.length, played: L[i].n, competition: B.rows[0].competition, season: B.season };
  }
  var api = { VERSION: VERSION, suggestNames: suggestNames, canonicalNames: canonicalNames, h2h: h2h, baseLeague: baseLeague, EURO_KEYS: EURO_KEYS, isEuropeKey: isEuropeKey, teamKey: teamKey, compMatches: compMatches, norm: norm, leagueKey: leagueKey, competitions: competitions, leagueStats: leagueStats, teamNames: teamNames, findTeam: findTeam, teamForm: teamForm, teamAvgStats: teamAvgStats, leagueTable: leagueTable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.EAL = api;
})(typeof window !== 'undefined' ? window : globalThis);
