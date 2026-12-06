/* ===== js/ea-shots.js — EA TIRS : tirs cadrés, tirs totaux, corners =====
   Pourquoi ce module : les marchés « corners / tirs cadrés / cartons » utilisaient une loi de Poisson (variance = moyenne). Or les tirs et
   les corners varient PLUS que ça d'un match à l'autre : Poisson annonce des probabilités trop sûres (trop proches de 0 % ou 100 %).
   Ici : loi binomiale négative (variance = moyenne × dispersion), avec dispersion PROVISOIRE (repères généraux, NON calibrés sur votre historique).
   Ajoute aussi les 2 paris « tirs » : total d'UNE équipe et total des DEUX équipes (tirs totaux).
   Rien n'est inventé : sans saisie, pas de pari. Tirs totaux < tirs cadrés = saisie incohérente → paris « tirs totaux » refusés.
   Module pur (aucun DOM) : testable avec Node. */
(function (root) {
  'use strict';
  var VERSION = 'EA-SHOTS-1.0';
  // Dispersion = variance / moyenne. PROVISOIRE : à remplacer par la valeur mesurée sur vos matchs réglés (EA Database).
  var DISP = { corners: 1.15, cards: 1.2, sot_total: 1.35, sot_team: 1.3, shots_total: 1.45, shots_team: 1.45 };
  var MIN_LINE = { corners: 6.5, cards: 3.5, sot_total: 5.5, sot_team: 1.5, shots_total: 12.5, shots_team: 5.5 };

  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function fmt(x) { return String(x); }

  // Loi du nombre (0..kmax) : binomiale négative de moyenne m et dispersion d (d ≤ 1 → Poisson). Renormalisée.
  function pmf(m, d) {
    var out = [], sd = Math.sqrt(m * Math.max(d, 1)), kmax = Math.ceil(m + 10 * sd + 10), k, s = 0, p0, r;
    if (!(m > 0)) return [1];
    if (d > 1.0001) {
      r = m / (d - 1); var q = m / (r + m);          // q = 1 - p
      p0 = Math.exp(r * Math.log(1 - q));
      out.push(p0);
      for (k = 0; k < kmax; k++) out.push(out[k] * (k + r) / (k + 1) * q);
    } else {
      out.push(Math.exp(-m));
      for (k = 0; k < kmax; k++) out.push(out[k] * m / (k + 1));
    }
    out.forEach(function (x) { s += x; });
    return out.map(function (x) { return x / s; });
  }
  // P(X > line) pour une ligne du type 9,5.
  function over(mean, line, disp) {
    if (!(mean > 0)) return null;
    var P = pmf(mean, disp == null ? 1 : disp), cdf = 0, kmax = Math.floor(line), k;
    for (k = 0; k <= kmax && k < P.length; k++) cdf += P[k];
    return Math.min(1, Math.max(0, 1 - cdf));
  }
  // Échelle de lignes autour de la moyenne : large pour les grosses moyennes (tirs totaux), étroite pour les petites.
  function lines(mean, minLine, disp) {
    var sd = Math.sqrt(mean * Math.max(disp, 1)), span = Math.max(3, Math.round(sd)), base = Math.floor(mean) - 0.5, out = [], k, L;
    for (k = -span; k <= span; k++) { L = base + k; if (L >= minLine && L > 0) out.push(L); }
    if (!out.length) out.push(Math.max(minLine, base));
    return out;
  }
  // Candidats « plus de / moins de » pour une moyenne. mk(op, line) construit l'objet d'évaluation.
  function ladder(mean, kind, unitLabel, mkEval, prefix) {
    var disp = DISP[kind], out = [];
    lines(mean, MIN_LINE[kind], disp).forEach(function (L) {
      var po = over(mean, L, disp); if (po == null) return;
      out.push({ label: (prefix || '') + 'Plus de ' + fmt(L) + ' ' + unitLabel, p: po, eval: mkEval('over', L), kind: kind, mean: mean });
      out.push({ label: (prefix || '') + 'Moins de ' + fmt(L) + ' ' + unitLabel, p: 1 - po, eval: mkEval('under', L), kind: kind, mean: mean });
    });
    return out;
  }
  // Remplace pickTotalLineMarket (Poisson) pour corners / tirs cadrés cumulés / cartons : mêmes libellés, loi corrigée.
  // picker(cands) : choix selon le profil de risque (EAP.pick) ; sinon le plus probable.
  function pickTotal(total, kind, unitLabel, picker) {
    var c = ladder(total, kind, unitLabel, function (op, L) { return { type: 'goalsLine', op: op, line: L }; });
    if (!c.length) return null;
    return picker ? picker(c) : c.sort(function (x, y) { return y.p - x.p; })[0];
  }

  /* ---------- les 2 nouveaux paris ---------- */
  // s = { nameA, nameB, sotA, sotB, shA, shB } (moyennes saisies, null si absentes)
  function inputsCheck(s) {
    var issues = [], okAll = isNum(s.shA) && isNum(s.shB);
    if (isNum(s.shA) && isNum(s.sotA) && s.shA < s.sotA) { issues.push('tirs totaux de ' + (s.nameA || 'A') + ' inférieurs à ses tirs cadrés'); okAll = false; }
    if (isNum(s.shB) && isNum(s.sotB) && s.shB < s.sotB) { issues.push('tirs totaux de ' + (s.nameB || 'B') + ' inférieurs à ses tirs cadrés'); okAll = false; }
    return { issues: issues, totalsUsable: okAll };
  }
  // Candidats du pari « une équipe » : chaque équipe × (tirs cadrés, tirs totaux) quand la moyenne est saisie.
  function teamCandidates(s) {
    var out = [], chk = inputsCheck(s), nm = { A: s.nameA || 'A', B: s.nameB || 'B' };
    [['A', s.sotA, s.shA], ['B', s.sotB, s.shB]].forEach(function (t) {
      var team = t[0];
      if (isNum(t[1]) && t[1] > 0) out = out.concat(ladder(t[1], 'sot_team', 'tirs cadrés', function (op, L) { return { type: 'statLine', stat: 'sot' + team, op: op, line: L }; }, nm[team] + ' : '));
      var totOk = isNum(t[2]) && t[2] > 0 && !(isNum(t[1]) && t[2] < t[1]);
      if (totOk) out = out.concat(ladder(t[2], 'shots_team', 'tirs', function (op, L) { return { type: 'statLine', stat: 'shotsAll' + team, op: op, line: L }; }, nm[team] + ' : '));
    });
    return out;
  }
  // Candidats du pari « deux équipes » : total des tirs (cadrés + non cadrés) des deux équipes.
  function globalCandidates(s) {
    var chk = inputsCheck(s);
    if (!chk.totalsUsable) return [];
    return ladder(s.shA + s.shB, 'shots_total', 'tirs (total des 2 équipes)', function (op, L) { return { type: 'statLine', stat: 'shotsAll', op: op, line: L }; });
  }
  function pickTeam(s, picker) { var c = teamCandidates(s); return c.length ? (picker ? picker(c) : c.sort(function (x, y) { return y.p - x.p; })[0]) : null; }
  function pickGlobal(s, picker) { var c = globalCandidates(s); return c.length ? (picker ? picker(c) : c.sort(function (x, y) { return y.p - x.p; })[0]) : null; }
  // Ce qui manque, en clair (jamais d'invention).
  function missing(s) {
    var m = [], chk = inputsCheck(s);
    if (!teamCandidates(s).length) m.push('pari « tirs d\'une équipe » : saisissez au moins les tirs cadrés ou les tirs totaux d\'une équipe');
    if (!isNum(s.shA) || !isNum(s.shB)) m.push('pari « tirs des 2 équipes » : saisissez les tirs totaux des DEUX équipes');
    chk.issues.forEach(function (x) { m.push('incohérence : ' + x); });
    return m;
  }

  var api = { VERSION: VERSION, DISP: DISP, MIN_LINE: MIN_LINE, pmf: pmf, over: over, lines: lines, ladder: ladder, pickTotal: pickTotal,
    inputsCheck: inputsCheck, teamCandidates: teamCandidates, globalCandidates: globalCandidates, pickTeam: pickTeam, pickGlobal: pickGlobal, missing: missing };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.EAS = api;
})(typeof window !== 'undefined' ? window : globalThis);
