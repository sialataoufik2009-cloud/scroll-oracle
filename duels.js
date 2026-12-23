/* Oracle Duels static, asynchronous game UI. No backend or account is used. */
(function () {
  'use strict';

  var Core = window.OracleDuelCore;
  var Library = window.ScrollOracleLibrary;
  var Content = window.OracleDuelContent;
  if (!Core || !Library || !Content) return;

  var COPY = Content.COPY;
  var LANG_KEY = 'scroll-oracle-lang';
  var HISTORY_KEY = 'scroll-oracle-duel-history';
  var CURRENT_KEY = 'scroll-oracle-duel-current';
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var cardSheet = document.getElementById('cardSheet');
  var cardCanvas = document.getElementById('duelCardCanvas');
  var language = firstLanguage();
  var T = COPY[language] || COPY.en;
  var toastTimer = 0;
  var cardReturnFocus = null;
  var cardResult = null;
  var focusTarget = null;
  var state = {
    view: 'setup', seed: Core.createSeed(), fromQuiz: false,
    setup: { name: '', persona: 'ghost', mode: 'roast' },
    game: null, invite: null, result: null, localRole: null, resume: null
  };

  function $(id) { return document.getElementById(id); }
  function t(key) { return T[key] != null ? T[key] : (COPY.en[key] != null ? COPY.en[key] : key); }
  function fill(template, values) {
    return String(template == null ? '' : template).replace(/\{(\w+)\}/g, function (match, key) {
      return values[key] == null ? match : String(values[key]);
    });
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }
  function icon(name) { return '<svg class="icon" aria-hidden="true" focusable="false"><use href="#icon-' + name + '"></use></svg>'; }
  function firstLanguage() {
    var saved = '';
    try { saved = localStorage.getItem(LANG_KEY); } catch (error) {}
    var candidates = [saved].concat(navigator.languages || [], navigator.language || []);
    for (var i = 0; i < candidates.length; i++) {
      var candidate = String(candidates[i] || '').toLowerCase().split('-')[0];
      if (COPY[candidate]) return candidate;
    }
    return 'en';
  }
  function storageGet(key) { try { return localStorage.getItem(key); } catch (error) { return null; } }
  function storageSet(key, value) { try { localStorage.setItem(key, value); return true; } catch (error) { return false; } }
  function storageRemove(key) { try { localStorage.removeItem(key); } catch (error) {} }
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3000);
  }
  function avatar(player) { return (Library.PERSONAS && Library.PERSONAS[player.a]) || '🙂'; }
  function personaName(player) { return (T.personas && T.personas[player.a]) || player.a; }
  function modeName(player) { return (T.modes && T.modes[player.m]) || player.m; }
  function playerName(player, role) { return player && player.n ? player.n : (role === 'p1' ? t('defaultP1') : t('defaultP2')); }
  function sumScores(scores) {
    if (!Array.isArray(scores)) return 0;
    return scores.reduce(function (total, score) { return total + (typeof score === 'number' && isFinite(score) ? score : 0); }, 0);
  }
  function scenario(id) { return (T.scenarios && T.scenarios[id]) || (COPY.en.scenarios && COPY.en.scenarios[id]); }
  function pageShell(content) { return '<div class="duel-shell">' + content + '</div>'; }
  function clearHash() {
    try { history.replaceState(null, '', location.pathname + location.search); }
    catch (error) { location.hash = ''; }
  }
  function duelUrl(encoded) {
    var url = new URL(location.href);
    url.hash = 'duel=' + encoded;
    return url.href;
  }
  function formatDate(value) {
    try { return new Date(value).toLocaleDateString({ en: 'en-US', fr: 'fr-FR', es: 'es-ES', ar: 'ar' }[language] || 'en-US'); }
    catch (error) { return ''; }
  }

  function hero() {
    return '<section class="duel-hero" aria-labelledby="duelHeroTitle">' +
      '<div class="duel-hero-copy"><p class="duel-kicker">' + icon('spark') + esc(t('heroKicker')) + '</p>' +
      '<h1 id="duelHeroTitle">' + esc(t('heroTitle')) + ' <em>' + esc(t('heroAccent')) + '</em></h1>' +
      '<p class="duel-lede">' + esc(t('heroLede')) + '</p>' +
      '<div class="duel-badges"><span class="duel-badge">' + icon('duel') + esc(t('badgeFormat')) + '</span><span class="duel-badge">' + icon('users') + esc(t('badgeAsync')) + '</span><span class="duel-badge">' + icon('shield') + esc(t('badgePrivate')) + '</span></div></div>' +
      '<div class="duel-versus-art" aria-hidden="true"><div class="duel-orbit"></div><div class="duel-orbit two"></div><div class="duel-orb">' + icon('duel') + '<span>' + esc(t('versus')) + '</span></div><span class="duel-spark one">✦</span><span class="duel-spark two">✦</span></div></section>';
  }

  function avatarPicker() {
    return '<div class="avatar-picker" role="group" aria-label="' + esc(t('ariaAvatar')) + '">' + Core.PERSONAS.map(function (key) {
      return '<button class="avatar-option" type="button" data-persona="' + key + '" aria-pressed="' + String(state.setup.persona === key) + '" aria-label="' + esc((T.personas && T.personas[key]) || key) + '">' + esc(Library.PERSONAS[key]) + '</button>';
    }).join('') + '</div>';
  }
  function modePicker() {
    return '<div class="mode-picker" role="group" aria-label="' + esc(t('ariaMode')) + '">' + Core.MODES.map(function (key) {
      return '<button class="mode-option" type="button" data-mode="' + key + '" aria-pressed="' + String(state.setup.mode === key) + '">' + esc((T.modes && T.modes[key]) || key) + '</button>';
    }).join('') + '</div>';
  }
  function playerForm(buttonLabel) {
    return '<form id="playerForm" class="duel-form">' +
      '<div class="field"><label for="nickname">' + esc(t('nickname')) + '</label><input class="input" id="nickname" name="nickname" type="text" maxlength="24" autocomplete="off" placeholder="' + esc(t('nicknamePlaceholder')) + '" value="' + esc(state.setup.name) + '"><small class="field-help">' + esc(t('nicknameHelp')) + '</small></div>' +
      '<div class="field"><span class="field-label" id="avatarLabel">' + esc(t('avatar')) + '</span>' + avatarPicker() + '</div>' +
      '<div class="field"><span class="field-label" id="modeLabel">' + esc(t('mode')) + '</span>' + modePicker() + '</div>' +
      '<div class="duel-actions"><button class="button duel-primary" type="submit">' + esc(buttonLabel) + '</button></div></form>';
  }
  function privacyDetails() {
    return '<details class="privacy-details"><summary>' + esc(t('privacyTitle')) + '</summary><p>' + esc(t('privacyText')) + '</p><p>' + esc(t('invitationNote')) + '</p></details>';
  }
  function howPanel() {
    return '<section class="duel-panel"><h2>' + esc(t('howTitle')) + '</h2><ol class="duel-steps">' +
      '<li><strong>' + esc(t('how1')) + '</strong>' + esc(t('how1Text')) + '</li>' +
      '<li><strong>' + esc(t('how2')) + '</strong>' + esc(t('how2Text')) + '</li>' +
      '<li><strong>' + esc(t('how3')) + '</strong>' + esc(t('how3Text')) + '</li></ol>' +
      '<h3 style="margin-top:22px">' + esc(t('scoringTitle')) + '</h3><p>' + esc(t('scoringText')) + '</p>' + privacyDetails() + '</section>';
  }

  function loadHistory() {
    try {
      var parsed = JSON.parse(storageGet(HISTORY_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(function (entry) { return entry && typeof entry === 'object'; }).slice(0, 12) : [];
    } catch (error) { return []; }
  }
  function saveHistory(entry) {
    var entries = loadHistory();
    entries.unshift(entry);
    storageSet(HISTORY_KEY, JSON.stringify(entries.slice(0, 12)));
  }
  function historyPanel() {
    var entries = loadHistory();
    var items = entries.map(function (entry, index) {
      var first = entry.p1 || (entry.result && entry.result.p1) || entry.invite;
      var second = entry.p2 || (entry.result && entry.result.p2);
      var name = first && first.n ? first.n : t('playerOne');
      var detail = second && second.n ? name + ' · ' + second.n : name;
      var score = entry.result ? sumScores(entry.result.p1.r) + '–' + sumScores(entry.result.p2.r) : (first && first.r ? sumScores(first.r) + ' / 15' : '');
      var action = entry.result ? '<button class="button duel-ghost" type="button" data-history-result="' + index + '">' + esc(t('view')) + '</button>' : (entry.invite ? '<button class="button duel-ghost" type="button" data-history-invite="' + index + '">' + esc(t('copy')) + '</button>' : '');
      return '<li class="history-item"><div><strong>' + esc(detail) + '</strong><small>' + esc(score) + (score && entry.createdAt ? ' · ' : '') + esc(entry.createdAt ? formatDate(entry.createdAt) : '') + '</small></div>' + action + '</li>';
    }).join('');
    return '<section class="duel-panel" id="history"><div class="duel-section-heading"><div><h2>' + esc(t('historyTitle')) + '</h2><p>' + esc(t('privacyShort')) + '</p></div><button class="button duel-ghost" id="clearHistoryBtn" type="button" ' + (entries.length ? '' : 'disabled') + '>' + esc(t('clearHistory')) + '</button></div>' +
      (entries.length ? '<ul class="history-list">' + items + '</ul>' : '<div class="empty-state">' + esc(t('historyEmpty')) + '</div>') + '</section>';
  }

  function renderSetup() {
    var resume = state.resume ? '<section class="duel-panel"><h2>' + esc(t('resume')) + '</h2><p>' + esc(t('resumeText')) + '</p><div class="duel-actions"><button class="button duel-primary" id="resumeBtn" type="button">' + esc(t('resume')) + '</button></div></section>' : '';
    app.innerHTML = pageShell(hero() + '<div class="duel-grid"><section class="duel-panel"><div class="duel-section-heading"><div><h2>' + esc(t('setupTitle')) + '</h2><p>' + esc(t('setupLede')) + '</p></div></div>' +
      (state.fromQuiz ? '<p class="duel-note">' + icon('spark') + ' ' + esc(t('fromQuiz')) + '</p>' : '') + playerForm(t('start')) + '</section>' + howPanel() + '</div>' + resume + historyPanel());
  }

  function playerFromInvite(invite) { return { n: invite.n, a: invite.a, m: invite.m, r: invite.r.slice() }; }
  function renderInvite() {
    var invite = state.invite;
    if (!invite) { state.view = 'invalid'; return render(); }
    var player = playerFromInvite(invite);
    app.innerHTML = pageShell('<section class="duel-panel"><div class="duel-section-heading"><div><p class="duel-kicker">' + icon('duel') + esc(t('duels')) + '</p><h1 style="margin:0;font:900 clamp(2rem,5vw,3.5rem)/1.1 var(--font-display)">' + esc(t('inviteTitle')) + '</h1><p>' + esc(t('inviteLede')) + '</p></div></div>' +
      '<div class="duel-scoreboard">' + playerCard(player, 'p1', null) + '</div><p class="duel-note">' + esc(t('theirScore')) + ': <strong>' + sumScores(player.r) + ' / 15</strong></p>' +
      '<h2 style="margin:24px 0 14px">' + esc(t('playerTwo')) + '</h2>' + playerForm(t('accept')) + privacyDetails() + '</section>');
  }

  function playerCard(player, role, comparison) {
    player = player || { n: '', a: 'casual', m: 'roast', r: null };
    var isDraw = comparison && comparison.winner === 'draw';
    var isWinner = comparison && comparison.winner === role;
    var isLoser = comparison && comparison.winner !== 'draw' && comparison.winner !== role;
    var className = 'duel-player' + (isWinner ? ' winner' : isLoser ? ' loser' : isDraw ? ' draw' : '');
    var score = 0;
    if (state.game && state.view === 'playing' && state.game.role === role) score = sumScores(state.game.scores);
    else if (player.r) score = sumScores(player.r);
    var wins = comparison ? comparison[role + 'RoundWins'] : '—';
    return '<article class="' + className + '"><div class="duel-player-head"><span class="duel-avatar" aria-hidden="true">' + esc(avatar(player)) + '</span><div class="duel-player-name"><strong>' + esc(playerName(player, role)) + '</strong><small>' + esc(personaName(player)) + ' · ' + esc(modeName(player)) + '</small></div></div>' +
      '<div class="duel-score" aria-label="' + esc(t('ariaScore')) + '">' + score + ' <small>/ 15</small></div><div class="duel-player-meta">' + esc(t('roundsWon')) + ': ' + wins + '</div></article>';
  }
  function scoreboard(comparison) {
    var game = state.game;
    var first = game ? (game.role === 'p1' ? game.currentPlayer : game.opponent) : (state.result ? state.result.p1 : null);
    var second = game ? (game.role === 'p1' ? game.opponent : game.currentPlayer) : (state.result ? state.result.p2 : null);
    if (!first) first = { n: '', a: 'ghost', m: 'roast', r: null };
    if (!second) second = { n: '', a: 'casual', m: 'roast', r: null };
    /* During play, put the current player on the left and the opponent on the right. */
    if (game && game.role === 'p2') { var swap = first; first = second; second = swap; }
    return '<div class="duel-scoreboard">' + playerCard(first, game && game.role === 'p2' ? 'p2' : 'p1', comparison) + playerCard(second, game && game.role === 'p2' ? 'p1' : 'p2', comparison) + '</div>';
  }

  function renderPlaying() {
    var game = state.game;
    if (!game) { state.view = 'setup'; return renderSetup(); }
    var round = game.rounds[game.roundIndex];
    if (!round) { finalizeGame(); return; }
    var content = scenario(round.id);
    var current = game.currentPlayer;
    var opponent = game.opponent || { n: '', a: 'casual', m: 'roast', r: null };
    var options = content.options.map(function (label, index) {
      var classes = 'round-option' + (game.answered && index === round.target ? ' target' : '') + (game.answered && index === game.selected ? ' selected' : '');
      return '<button class="' + classes + '" type="button" data-option="' + index + '" ' + (game.answered ? 'disabled' : '') + '><span class="option-emoji" aria-hidden="true">' + esc(round.options[index] || '✨') + '</span><span>' + esc(label) + '</span></button>';
    }).join('');
    var segments = '';
    for (var i = 0; i < Core.ROUND_COUNT; i++) {
      var className = i < game.roundIndex || (i === game.roundIndex && game.answered) ? 'done' : i === game.roundIndex ? 'current' : '';
      segments += '<span class="round-segment ' + className + '"></span>';
    }
    var feedback = '';
    if (game.answered) {
      var points = game.scores[game.roundIndex];
      var kind = points === 3 ? t('exact') : points === 1 ? t('near') : t('miss');
      feedback = '<div class="round-feedback" role="status"><strong>' + esc(kind) + '</strong><p>' + esc(t('oraclePick')) + ': ' + esc(content.options[round.target]) + ' · ' + points + ' ' + esc(t('points')) + '</p>' +
        (game.selected != null ? '<p>' + esc(content.options[game.selected]) + '</p>' : '') +
        '<div class="duel-actions"><button class="button duel-primary" id="nextRoundBtn" type="button">' + esc(game.roundIndex === Core.ROUND_COUNT - 1 ? t('finish') : t('next')) + '</button></div></div>';
    }
    app.innerHTML = pageShell('<section class="duel-panel"><h1 class="visually-hidden">' + esc(t('gameTitle')) + '</h1><div class="duel-section-heading"><div><p class="duel-kicker">' + esc(t('gameTitle')) + '</p><h2>' + esc(playerName(current, game.role)) + '</h2></div><span class="duel-badge">' + esc(t('badgeFormat')) + '</span></div>' +
      scoreboard(null) + '<div class="round-progress"><span class="round-progress-text">' + esc(t('round')) + ' ' + (game.roundIndex + 1) + ' ' + esc(t('of')) + ' ' + Core.ROUND_COUNT + '</span><div class="round-segments" role="progressbar" aria-label="' + esc(t('ariaProgress')) + '" aria-valuemin="1" aria-valuemax="5" aria-valuenow="' + (game.roundIndex + 1) + '">' + segments + '</div></div>' +
      '<article class="round-card enter"><span class="round-emoji" aria-hidden="true">' + esc(round.emoji) + '</span><h2 class="round-question" id="roundQuestion" tabindex="-1">' + esc(content.prompt) + '</h2><p class="round-hint">' + esc(t('choose')) + '</p><div class="round-options" role="group" aria-label="' + esc(t('ariaOptions')) + '">' + options + '</div>' + feedback + '</article></section>');
  }

  function inviteFromPlayer(seed, player) {
    return { v: Core.VERSION, t: 'i', b: Core.BANK_VERSION, s: seed, n: player.n, a: player.a, m: player.m, r: player.r.slice() };
  }
  function resultFromPlayers(seed, first, second, to) {
    return { v: Core.VERSION, t: 'r', b: Core.BANK_VERSION, s: seed, to: to, p1: first, p2: second };
  }
  function cleanStoredPlayer(player) {
    if (!player) return null;
    return Core.validatePlayer({ n: player.n || '', a: player.a, m: player.m, r: player.r });
  }
  function saveCurrentGame() {
    var game = state.game;
    if (!game || game.finished) return;
    var data = {
      v: 1, seed: game.seed, role: game.role, mode: game.mode, roundIndex: game.roundIndex, answered: game.answered,
      scores: game.scores.map(function (score) { return score == null ? null : score; }),
      current: { n: game.currentPlayer.n, a: game.currentPlayer.a, m: game.currentPlayer.m, r: null },
      opponent: game.opponent ? { n: game.opponent.n, a: game.opponent.a, m: game.opponent.m, r: Core.validScores(game.opponent.r) ? game.opponent.r : null } : null
    };
    storageSet(CURRENT_KEY, JSON.stringify(data));
  }
  function validStoredPlayer(player) {
    if (!player || !Core.isValidName(player.n) || !Core.isPersona(player.a) || !Core.isMode(player.m)) return null;
    if (player.r != null && !Core.validScores(player.r)) return null;
    return { n: player.n, a: player.a, m: player.m, r: player.r ? player.r.slice() : null };
  }
  function loadCurrentGame() {
    try {
      var data = JSON.parse(storageGet(CURRENT_KEY) || 'null');
      if (!data || data.v !== 1 || !Core.isSeed(data.seed) || (data.role !== 'p1' && data.role !== 'p2') || ['initial-host', 'initial-guest', 'rematch-host'].indexOf(data.mode) < 0) return null;
      var current = validStoredPlayer(data.current), opponent = data.opponent ? validStoredPlayer(data.opponent) : null;
      if (!current || (data.opponent && !opponent) || !Array.isArray(data.scores) || data.scores.length !== Core.ROUND_COUNT) return null;
      for (var i = 0; i < data.scores.length; i++) if (data.scores[i] != null && (typeof data.scores[i] !== 'number' || data.scores[i] < 0 || data.scores[i] > 3 || Math.floor(data.scores[i]) !== data.scores[i])) return null;
      if (!Core.isInteger(data.roundIndex) || data.roundIndex < 0 || data.roundIndex >= Core.ROUND_COUNT || typeof data.answered !== 'boolean') return null;
      if (data.answered && data.scores[data.roundIndex] == null) return null;
      return { seed: Core.normalizeSeed(data.seed), role: data.role, mode: data.mode, currentPlayer: current, opponent: opponent, rounds: Core.getRounds(data.seed, Library), roundIndex: data.roundIndex, scores: data.scores.slice(), answered: data.answered, selected: null, finished: false };
    } catch (error) { return null; }
  }
  function clearCurrentGame() { storageRemove(CURRENT_KEY); state.resume = null; }
  function newGame(seed, role, currentPlayer, opponent, mode) {
    return { seed: Core.normalizeSeed(seed), role: role, mode: mode, currentPlayer: currentPlayer, opponent: opponent, rounds: Core.getRounds(seed, Library), roundIndex: 0, scores: [null, null, null, null, null], answered: false, selected: null, finished: false };
  }
  function readSetup() {
    var input = $('nickname');
    if (input) state.setup.name = Core.cleanName(input.value);
  }
  function startHost() {
    readSetup();
    clearCurrentGame();
    var player = { n: state.setup.name, a: state.setup.persona, m: state.setup.mode, r: null };
    state.game = newGame(state.seed, 'p1', player, null, 'initial-host');
    state.localRole = 'p1'; state.view = 'playing'; state.fromQuiz = false;
    clearHash(); saveCurrentGame(); render();
  }
  function startGuest() {
    readSetup();
    if (!state.invite) { state.view = 'invalid'; return render(); }
    clearCurrentGame();
    var player = { n: state.setup.name, a: state.setup.persona, m: state.setup.mode, r: null };
    state.game = newGame(state.invite.s, 'p2', player, playerFromInvite(state.invite), 'initial-guest');
    state.localRole = 'p2'; state.view = 'playing';
    clearHash(); saveCurrentGame(); render();
  }
  function answerRound(option) {
    var game = state.game;
    if (!game || game.answered) return;
    var round = game.rounds[game.roundIndex];
    var points = Core.scoreRound(round, option);
    if (points == null) return;
    game.scores[game.roundIndex] = points;
    game.answered = true; game.selected = option;
    saveCurrentGame(); focusTarget = 'nextRoundBtn'; render();
  }
  function nextRound() {
    var game = state.game;
    if (!game || !game.answered) return;
    if (game.roundIndex < Core.ROUND_COUNT - 1) {
      game.roundIndex++; game.answered = false; game.selected = null;
      saveCurrentGame(); focusTarget = 'roundQuestion'; render();
    } else finalizeGame();
  }
  function finalizeGame() {
    var game = state.game;
    if (!game) return;
    var scored = Core.scoreFromPoints(game.rounds, game.scores);
    if (!scored) { state.view = 'invalid'; return render(); }
    game.currentPlayer.r = scored.scores.slice();
    game.finished = true;
    if (game.mode === 'initial-host' || game.mode === 'rematch-host') {
      state.invite = inviteFromPlayer(game.seed, game.currentPlayer);
      state.view = 'hostComplete';
      saveHistory({ seed: game.seed, p1: cleanStoredPlayer(game.currentPlayer), p2: null, invite: state.invite, result: null, localRole: 'p1', createdAt: new Date().toISOString() });
    } else {
      var first = game.role === 'p1' ? game.currentPlayer : game.opponent;
      var second = game.role === 'p2' ? game.currentPlayer : game.opponent;
      state.result = resultFromPlayers(game.seed, first, second, Core.otherRole(game.role));
      state.invite = null;
      state.localRole = game.role; state.view = 'result';
      saveHistory({ seed: game.seed, p1: cleanStoredPlayer(first), p2: cleanStoredPlayer(second), invite: null, result: state.result, localRole: game.role, createdAt: new Date().toISOString() });
    }
    clearCurrentGame(); render();
  }

  function renderHostComplete() {
    var game = state.game;
    if (!game || !state.invite) { state.view = 'setup'; return renderSetup(); }
    var encoded = Core.encodeInvite(game.seed, game.currentPlayer);
    var url = encoded ? duelUrl(encoded) : '';
    app.innerHTML = pageShell('<h1 class="visually-hidden">' + esc(t('hostTitle')) + '</h1><section class="result-hero"><span class="result-trophy">' + icon('trophy') + '</span><h2>' + esc(t('hostTitle')) + '</h2><p>' + esc(t('hostText')) + '</p></section>' +
      '<section class="duel-panel"><div class="duel-section-heading"><div><h2>' + esc(t('inviteReady')) + '</h2><p>' + esc(t('privacyShort')) + '</p></div></div>' + scoreboard(null) +
      '<div class="invite-box"><label for="inviteLink">' + esc(t('invitationLink')) + '</label><input class="invite-link" id="inviteLink" type="text" readonly value="' + esc(url) + '" aria-label="' + esc(t('ariaLink')) + '"></div>' +
      '<div class="duel-actions" style="margin-top:18px"><button class="button duel-primary" id="shareInviteBtn" type="button">' + icon('share') + esc(t('shareInvite')) + '</button><button class="button duel-ghost" id="copyInviteBtn" type="button">' + icon('copy') + esc(t('copyLink')) + '</button>' + whatsappLink(encoded, 'invite', 'whatsappInviteBtn') + '</div>' + privacyDetails() + '</section>' +
      '<section class="duel-panel"><div class="duel-actions"><button class="button duel-ghost" id="replayBtn" type="button">' + icon('refresh') + esc(t('replay')) + '</button><button class="button duel-ghost" id="newChallengeBtn" type="button">' + esc(t('newChallenge')) + '</button><button class="button duel-ghost" id="anotherFriendBtn" type="button">' + esc(t('challengeAnother')) + '</button></div></section>' + historyPanel());
  }

  function breakdown(result) {
    var rounds = Core.getRounds(result.s, Library);
    var rows = rounds.map(function (round, index) {
      var content = scenario(round.id);
      return '<div class="score-row"><span>' + (index + 1) + ' · ' + esc(content.options[round.target]) + '</span><span class="points">' + result.p1.r[index] + '</span><span class="points">' + result.p2.r[index] + '</span></div>';
    }).join('');
    return '<div class="score-breakdown"><div class="score-row head"><span>' + esc(t('roundBreakdown')) + '</span><span>' + esc(t('playerOne')) + '</span><span>' + esc(t('playerTwo')) + '</span></div>' + rows + '</div>';
  }
  function renderResult() {
    var result = state.result;
    if (!result) { state.view = 'invalid'; return render(); }
    var localRole = state.localRole || result.to;
    var comparison = Core.compareScoreArrays(result.p1.r, result.p2.r);
    if (!comparison) { state.view = 'invalid'; return render(); }
    var winnerRole = comparison.winner;
    var winner = winnerRole === 'draw' ? null : (winnerRole === 'p1' ? result.p1 : result.p2);
    var headline = winnerRole === 'draw' ? t('draw') : playerName(winner, winnerRole) + ' ' + t('winner');
    var message = winnerRole === 'draw' ? t('resultDraw') : fill(t('resultWin'), { name: playerName(winner, winnerRole) });
    var shareTarget = Core.otherRole(localRole);
    var encoded = Core.encodeResult(result.s, result.p1, result.p2, shareTarget);
    var url = encoded ? duelUrl(encoded) : '';
    app.innerHTML = pageShell('<h1 class="visually-hidden">' + esc(t('resultTitle')) + '</h1><section class="result-hero"><span class="result-trophy">' + icon(winnerRole === 'draw' ? 'users' : 'trophy') + '</span><p class="duel-kicker" style="justify-content:center">' + esc(t('resultTitle')) + '</p><h2 id="resultTitle">' + esc(headline) + '</h2><p class="result-message">' + esc(message) + '</p></section>' +
      '<section class="duel-panel"><div class="duel-scoreboard">' + playerCard(result.p1, 'p1', comparison) + playerCard(result.p2, 'p2', comparison) + '</div>' + breakdown(result) +
      '<p class="duel-note">' + esc(t('rematchHint')) + '</p>' +
      '<div class="invite-box"><label for="resultLink">' + esc(t('copyResult')) + '</label><input class="invite-link" id="resultLink" type="text" readonly value="' + esc(url) + '" aria-label="' + esc(t('ariaLink')) + '"></div>' +
      '<div class="duel-actions" style="margin-top:18px"><button class="button duel-primary" id="shareResultBtn" type="button">' + icon('share') + esc(t('shareResult')) + '</button><button class="button duel-ghost" id="copyResultBtn" type="button">' + icon('copy') + esc(t('copyResult')) + '</button>' + whatsappLink(encoded, 'result', 'whatsappResultBtn') + '<button class="button duel-ghost" id="viewCardBtn" type="button">' + esc(t('viewCard')) + '</button></div>' +
      '<div class="duel-actions" style="margin-top:12px"><button class="button duel-ghost" id="rematchBtn" type="button">' + icon('refresh') + esc(t('rematch')) + '</button><button class="button duel-ghost" id="newChallengeBtn" type="button">' + esc(t('newChallenge')) + '</button><button class="button duel-ghost" id="anotherFriendBtn" type="button">' + esc(t('challengeAnother')) + '</button></div>' + privacyDetails() + '</section>' + historyPanel());
  }
  function renderInvalid() {
    app.innerHTML = pageShell('<section class="duel-panel invalid-card"><span class="result-trophy">' + icon('shield') + '</span><h1>' + esc(t('invalidTitle')) + '</h1><p>' + esc(t('invalidText')) + '</p><div class="duel-actions" style="justify-content:center"><button class="button duel-primary" id="newDuelBtn" type="button">' + esc(t('newDuel')) + '</button><a class="button duel-ghost" href="./hub.html">' + esc(t('backHub')) + '</a></div></section>');
  }
  function render() {
    if (!app) return;
    if (state.view === 'setup') renderSetup();
    else if (state.view === 'invite') renderInvite();
    else if (state.view === 'playing') renderPlaying();
    else if (state.view === 'hostComplete') renderHostComplete();
    else if (state.view === 'result') renderResult();
    else renderInvalid();
    if (focusTarget) {
      var target = $(focusTarget); focusTarget = null;
      if (target) setTimeout(function () { target.focus(); }, 0);
    }
  }

  function applyLanguage(shouldRender) {
    T = COPY[language] || COPY.en;
    document.documentElement.lang = language;
    document.documentElement.dir = T.dir;
    document.title = t('pageTitle');
    var description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', t('metaDescription'));
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      var key = element.getAttribute('data-i18n'); if (t(key) !== key) element.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (element) {
      var key = element.getAttribute('data-i18n-aria'); if (t(key) !== key) element.setAttribute('aria-label', t(key));
    });
    document.querySelectorAll('[data-lang]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === language)); });
    cardSheet.setAttribute('aria-label', t('ariaCard'));
    $('cardTitle').textContent = t('cardTitle');
    $('duelCardCanvas').setAttribute('aria-label', t('ariaCard'));
    $('cardHelp').textContent = t('cardHelp');
    $('cardShare').textContent = t('shareCard');
    $('cardClose').textContent = t('close');
    if (shouldRender !== false) render();
  }

  function copyText(text) {
    function fallback() {
      try {
        var area = document.createElement('textarea'); area.value = text; area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(area); area.select();
        var copied = document.execCommand('copy'); document.body.removeChild(area);
        toast(copied ? t('copied') : t('copyFailed'));
      } catch (error) { toast(t('copyFailed')); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(t('copied')); }, fallback);
    else fallback();
  }
  function currentInviteEncoded() {
    if (state.invite && state.invite.t === 'i') return Core.encodePayload(state.invite);
    if (state.result) return Core.encodeInvite(state.result.s, state.result.p1);
    if (state.game && Core.validScores(state.game.currentPlayer.r)) return Core.encodeInvite(state.game.seed, state.game.currentPlayer);
    return null;
  }
  function currentResultEncoded() {
    if (!state.result) return null;
    var localRole = state.localRole || state.result.to;
    return Core.encodeResult(state.result.s, state.result.p1, state.result.p2, Core.otherRole(localRole));
  }
  function shareData(encoded, kind) {
    if (!encoded || (kind === 'result' && !state.result)) return null;
    var url = duelUrl(encoded), text;
    if (kind === 'invite') {
      var invite = state.invite || (state.result && state.result.p1) || (state.game && state.game.currentPlayer);
      text = fill(t('shareInviteText'), { name: playerName(invite, 'p1') });
    } else {
      var comparison = Core.compareScoreArrays(state.result.p1.r, state.result.p2.r);
      if (!comparison) return null;
      var winnerRole = comparison.winner;
      var winner = winnerRole === 'p1' ? state.result.p1 : state.result.p2;
      var score = comparison.p1Total + '–' + comparison.p2Total;
      text = winnerRole === 'draw'
        ? fill(t('shareDrawText'), { score: score })
        : fill(t('shareResultText'), { name: playerName(winner, winnerRole), score: score });
    }
    return { title: t('pageTitle'), text: text, url: url };
  }
  function whatsappLink(encoded, kind, id) {
    var data = shareData(encoded, kind);
    if (!data) return '';
    var href = 'https://wa.me/?text=' + encodeURIComponent(data.text + '\n' + data.url);
    return '<a class="button duel-ghost" id="' + id + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(t('shareWhatsApp')) + '</a>';
  }
  function shareOrCopy(encoded, kind) {
    var data = shareData(encoded, kind);
    if (!data) { toast(t('shareFailed')); return; }
    if (navigator.share) navigator.share(data).catch(function (error) { if (error.name !== 'AbortError') copyText(data.url); });
    else copyText(data.url);
  }

  function startRematch(newSeed) {
    var result = state.result;
    if (!result) return;
    var localRole = state.localRole || result.to;
    var current = result[localRole];
    var seed = newSeed ? Core.createSeed() : result.s;
    clearCurrentGame();
    /* A rematch is another asynchronous round trip, not a replay against an old score.
     * The player who starts it becomes Player One and sends a fresh invitation.
     */
    state.game = newGame(seed, 'p1', { n: current.n, a: current.a, m: current.m, r: null }, null, 'rematch-host');
    state.localRole = 'p1'; state.view = 'playing'; state.result = null; state.invite = null;
    clearHash(); saveCurrentGame(); render();
  }
  function replayHost() {
    var game = state.game;
    if (!game) return;
    var seed = game.seed;
    clearCurrentGame();
    state.game = newGame(seed, 'p1', { n: game.currentPlayer.n, a: game.currentPlayer.a, m: game.currentPlayer.m, r: null }, null, 'initial-host');
    state.localRole = 'p1'; state.view = 'playing'; state.invite = null;
    saveCurrentGame(); render();
  }
  function newHostChallenge() {
    var game = state.game;
    clearCurrentGame();
    state.seed = Core.createSeed();
    state.game = newGame(state.seed, 'p1', { n: game.currentPlayer.n, a: game.currentPlayer.a, m: game.currentPlayer.m, r: null }, null, 'initial-host');
    state.localRole = 'p1'; state.view = 'playing'; state.invite = null;
    saveCurrentGame(); render();
  }
  function challengeAnother() {
    var player = state.result ? state.result[state.localRole || state.result.to] : (state.game && state.game.currentPlayer);
    clearCurrentGame(); clearHash();
    state.game = null; state.result = null; state.invite = null; state.localRole = null;
    state.seed = Core.createSeed(); state.fromQuiz = false; state.view = 'setup';
    if (player) state.setup = { name: player.n, persona: player.a, mode: player.m };
    state.resume = loadCurrentGame(); render();
  }
  function resumeGame() {
    if (!state.resume) return;
    state.game = state.resume; state.resume = null; state.localRole = state.game.role; state.view = 'playing'; render();
  }
  function resetHistory() {
    if (!window.confirm(t('clearConfirm'))) return;
    storageRemove(HISTORY_KEY); storageRemove(CURRENT_KEY); state.resume = null;
    toast(t('cleared')); render();
  }

  function roundedRect(g, x, y, width, height, radius) {
    if (g.roundRect) { g.beginPath(); g.roundRect(x, y, width, height, radius); return; }
    g.beginPath(); g.moveTo(x + radius, y); g.lineTo(x + width - radius, y); g.quadraticCurveTo(x + width, y, x + width, y + radius); g.lineTo(x + width, y + height - radius); g.quadraticCurveTo(x + width, y + height, x + width - radius, y + height); g.lineTo(x + radius, y + height); g.quadraticCurveTo(x, y + height, x, y + height - radius); g.lineTo(x, y + radius); g.quadraticCurveTo(x, y, x + radius, y); g.closePath();
  }
  function wrapText(g, text, maxWidth) {
    var words = String(text).split(/\s+/), lines = [], line = '';
    words.forEach(function (word) {
      var candidate = line ? line + ' ' + word : word;
      if (line && g.measureText(candidate).width > maxWidth) { lines.push(line); line = word; }
      else line = candidate;
    });
    if (line) lines.push(line);
    return lines;
  }
  function drawDuelCard(result) {
    if (!result || !cardCanvas) return;
    var comparison = Core.compareScoreArrays(result.p1.r, result.p2.r);
    var g = cardCanvas.getContext('2d'); if (!g) return;
    var W = cardCanvas.width, H = cardCanvas.height;
    var gradient = g.createLinearGradient(0, 0, W, H); gradient.addColorStop(0, '#1a0b2e'); gradient.addColorStop(1, '#321345'); g.fillStyle = gradient; g.fillRect(0, 0, W, H);
    var glow = g.createRadialGradient(W * .85, H * .08, 0, W * .85, H * .08, W); glow.addColorStop(0, 'rgba(89,220,255,.42)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = T.dir;
    g.fillStyle = '#c9bade'; g.font = '800 34px system-ui, sans-serif'; g.fillText(t('cardBrand'), W / 2, 120);
    var winnerRole = comparison.winner;
    g.fillStyle = winnerRole === 'draw' ? '#59dcff' : '#e6ff3d'; g.font = '900 76px system-ui, sans-serif';
    var headline = winnerRole === 'draw' ? t('draw') : playerName(winnerRole === 'p1' ? result.p1 : result.p2, winnerRole) + ' ' + t('winner');
    wrapText(g, headline, 900).slice(0, 2).forEach(function (line, index) { g.fillText(line, W / 2, 250 + index * 88); });
    [result.p1, result.p2].forEach(function (player, index) {
      var x = index ? W * .72 : W * .28, y = 610;
      g.fillStyle = 'rgba(255,255,255,.08)'; roundedRect(g, x - 190, y - 130, 380, 360, 34); g.fill();
      g.font = '150px system-ui, sans-serif'; g.fillText(avatar(player), x, y + 40);
      g.fillStyle = '#fff3e8';
      g.font = '800 40px system-ui, sans-serif';
      wrapText(g, playerName(player, index ? 'p2' : 'p1'), 330).slice(0, 2).forEach(function (line, lineIndex) { g.fillText(line, x, y + 120 + lineIndex * 46); });
      g.fillStyle = '#59dcff'; g.font = '900 88px system-ui, sans-serif'; g.fillText(sumScores(player.r) + ' / 15', x, y + 245);
    });
    g.fillStyle = '#c9bade'; g.font = '700 32px system-ui, sans-serif'; g.fillText(t('roundBreakdown'), W / 2, 940);
    var rounds = Core.getRounds(result.s, Library);
    rounds.forEach(function (round, index) {
      var y = 1010 + index * 105;
      g.fillStyle = 'rgba(255,255,255,.07)'; roundedRect(g, 100, y - 48, 880, 78, 18); g.fill();
      g.fillStyle = '#fff3e8'; g.font = '700 30px system-ui, sans-serif'; g.textAlign = 'right'; g.fillText((index + 1) + ' · ' + scenario(round.id).options[round.target], 900, y);
      g.textAlign = 'center'; g.fillStyle = '#59dcff'; g.font = '900 38px system-ui, sans-serif'; g.fillText(result.p1.r[index] + '  :  ' + result.p2.r[index], W / 2, y);
    });
    g.textAlign = 'center'; g.fillStyle = '#c9bade'; g.font = '700 28px system-ui, sans-serif'; g.fillText(t('privacyShort'), W / 2, 1650);
    g.fillStyle = '#fff3e8'; g.font = '800 34px system-ui, sans-serif'; g.fillText(location.host, W / 2, 1770);
  }
  function openCard() {
    if (!state.result) return;
    cardResult = state.result; drawDuelCard(cardResult); cardReturnFocus = document.activeElement; cardSheet.hidden = false; $('cardClose').focus();
  }
  function closeCard() {
    if (cardSheet.hidden) return;
    cardSheet.hidden = true;
    if (cardReturnFocus && document.contains(cardReturnFocus)) cardReturnFocus.focus(); cardReturnFocus = null;
  }
  function shareCard() {
    if (!state.result) return;
    drawDuelCard(state.result);
    if (!cardCanvas.toBlob || typeof File === 'undefined') { openCard(); return; }
    cardCanvas.toBlob(function (blob) {
      if (!blob) { openCard(); toast(t('shareFailed')); return; }
      var file = new File([blob], 'oracle-duel.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], text: t('cardTitle') }).catch(function (error) { if (error.name !== 'AbortError') openCard(); });
      } else { openCard(); var encoded = currentResultEncoded(); if (encoded) copyText(duelUrl(encoded)); }
    }, 'image/png');
  }

  function bootFromHash() {
    closeCard();
    var hash = location.hash || '';
    if (hash.indexOf('#new=') === 0) {
      var parts = hash.slice(5).split('-');
      if (parts.length !== 2 || !Core.isMode(parts[0]) || !Core.isPersona(parts[1])) { state.view = 'invalid'; }
      else {
        state.setup.mode = parts[0]; state.setup.persona = parts[1]; state.fromQuiz = true; state.seed = Core.createSeed(); state.view = 'setup';
      }
    } else if (hash.indexOf('#duel=') === 0) {
      var payload = Core.decodePayload(hash.slice(6));
      if (!payload) state.view = 'invalid';
      else if (payload.t === 'i') { state.invite = payload; state.result = null; state.localRole = 'p2'; state.view = 'invite'; }
      else { state.result = payload; state.invite = null; state.localRole = payload.to; state.view = 'result'; }
    } else {
      state.view = 'setup'; state.fromQuiz = false; state.seed = Core.createSeed(); state.resume = loadCurrentGame();
    }
    render();
  }

  app.addEventListener('click', function (event) {
    var button = event.target.closest('button'); if (!button || !app.contains(button)) return;
    if (button.hasAttribute('data-persona')) { state.setup.persona = button.getAttribute('data-persona'); app.querySelectorAll('[data-persona]').forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); }); return; }
    if (button.hasAttribute('data-mode')) { state.setup.mode = button.getAttribute('data-mode'); app.querySelectorAll('[data-mode]').forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); }); return; }
    if (button.hasAttribute('data-option')) { answerRound(Number(button.getAttribute('data-option'))); return; }
    if (button.hasAttribute('data-history-result')) {
      var resultEntry = loadHistory()[Number(button.getAttribute('data-history-result'))];
      if (resultEntry && resultEntry.result) { state.result = resultEntry.result; state.localRole = resultEntry.localRole || resultEntry.result.to; state.view = 'result'; clearHash(); render(); }
      return;
    }
    if (button.hasAttribute('data-history-invite')) {
      var inviteEntry = loadHistory()[Number(button.getAttribute('data-history-invite'))];
      if (inviteEntry && inviteEntry.invite) { var encodedInvite = Core.encodePayload(inviteEntry.invite); if (encodedInvite) copyText(duelUrl(encodedInvite)); }
      return;
    }
    var actions = {
      resumeBtn: resumeGame, nextRoundBtn: nextRound, clearHistoryBtn: resetHistory,
      shareInviteBtn: function () { shareOrCopy(currentInviteEncoded(), 'invite'); },
      copyInviteBtn: function () { var encoded = currentInviteEncoded(); if (encoded) copyText(duelUrl(encoded)); },
      shareResultBtn: function () { shareOrCopy(currentResultEncoded(), 'result'); },
      copyResultBtn: function () { var encoded = currentResultEncoded(); if (encoded) copyText(duelUrl(encoded)); },
      viewCardBtn: openCard, rematchBtn: function () { startRematch(false); }, replayBtn: function () { state.view === 'hostComplete' ? replayHost() : startRematch(false); },
      newChallengeBtn: function () { state.view === 'hostComplete' ? newHostChallenge() : startRematch(true); },
      anotherFriendBtn: challengeAnother, newDuelBtn: challengeAnother
    };
    if (actions[button.id]) actions[button.id]();
  });
  app.addEventListener('input', function (event) { if (event.target.id === 'nickname') state.setup.name = event.target.value; });
  app.addEventListener('submit', function (event) {
    event.preventDefault();
    if (state.view === 'invite') startGuest(); else if (state.view === 'setup') startHost();
  });
  document.querySelector('.lang-switch').addEventListener('click', function (event) {
    var button = event.target.closest('button[data-lang]'); if (!button || !COPY[button.getAttribute('data-lang')]) return;
    language = button.getAttribute('data-lang'); storageSet(LANG_KEY, language); applyLanguage();
  });
  $('cardClose').addEventListener('click', closeCard);
  $('cardShare').addEventListener('click', shareCard);
  cardSheet.addEventListener('click', function (event) { if (event.target === cardSheet) closeCard(); });
  document.addEventListener('keydown', function (event) {
    if (cardSheet.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); closeCard(); return; }
    if (event.key !== 'Tab') return;
    var focusable = cardSheet.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !cardSheet.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !cardSheet.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  });
  window.addEventListener('hashchange', bootFromHash);
  applyLanguage(false);
  bootFromHash();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {}); });
  }
})();
