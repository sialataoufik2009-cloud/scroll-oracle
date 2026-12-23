/* Oracle Duels deterministic game and privacy-safe payload logic.
 * This file is dependency-free and works in both the browser and Node tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OracleDuelCore = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = 1;
  var BANK_VERSION = 1;
  var ROUND_COUNT = 5;
  var OPTION_COUNT = 4;
  var MODES = ['roast', 'sweet', 'nerd', 'chaos'];
  var PERSONAS = ['ghost', 'anxious', 'night', 'hoard', 'overthink', 'monk', 'doom', 'early', 'snooze', 'eager', 'squad', 'tidy', 'planner', 'screen', 'unicorn', 'casual'];
  /* These are IDs from the existing Oracle question library. */
  var SCENARIO_IDS = ['wake', 'battery', 'notif', 'text', 'music', 'social', 'work', 'night'];
  var FALLBACK_EMOJI = { wake: '⏰', battery: '🔋', notif: '🔔', text: '💬', music: '🎵', social: '👥', work: '💼', night: '🌙' };

  function isMode(value) { return MODES.indexOf(value) >= 0; }
  function isPersona(value) { return PERSONAS.indexOf(value) >= 0; }
  function isInteger(value) { return typeof value === 'number' && isFinite(value) && Math.floor(value) === value; }
  function isValidName(value) {
    return typeof value === 'string' && value.length <= 24 && !/[\u0000-\u001F\u007F]/.test(value);
  }
  function cleanName(value) {
    if (value == null) return '';
    return String(value).replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  }
  function isSeed(value) { return typeof value === 'string' && /^[A-Za-z0-9_-]{4,64}$/.test(value); }
  function normalizeSeed(value) { return isSeed(value) ? value.toUpperCase() : null; }
  function otherRole(role) { return role === 'p1' ? 'p2' : 'p1'; }

  function createSeed() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var values = new Uint32Array(10);
    var cryptoObject = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    if (cryptoObject && cryptoObject.getRandomValues) cryptoObject.getRandomValues(values);
    else for (var i = 0; i < values.length; i++) values[i] = Math.floor(Math.random() * 4294967296);
    var seed = '';
    for (var j = 0; j < values.length; j++) seed += alphabet[values[j] % alphabet.length];
    return seed;
  }

  function hashSeed(seed) {
    var hash = 2166136261;
    for (var i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  function randomFrom(seed) {
    var state = hashSeed(seed);
    return function () {
      state = (state + 0x6D2B79F5) | 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(items, random) {
    var copy = items.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var temporary = copy[i]; copy[i] = copy[j]; copy[j] = temporary;
    }
    return copy;
  }
  function questionById(library, id) {
    if (!library || !Array.isArray(library.QUESTIONS)) return null;
    for (var i = 0; i < library.QUESTIONS.length; i++) if (library.QUESTIONS[i].id === id) return library.QUESTIONS[i];
    return null;
  }

  /* Both players derive exactly the same five rounds from the invitation seed. */
  function getRounds(seed, library) {
    var normalized = normalizeSeed(seed);
    if (!normalized) return [];
    var random = randomFrom(normalized);
    var bank = SCENARIO_IDS.map(function (id) {
      var question = questionById(library, id);
      return {
        id: id,
        emoji: question ? question.emoji : FALLBACK_EMOJI[id],
        options: question ? question.opts.map(function (option) { return option[0]; }) : []
      };
    });
    return shuffled(bank, random).slice(0, ROUND_COUNT).map(function (scenario, index) {
      return {
        id: scenario.id,
        emoji: scenario.emoji,
        options: scenario.options.slice(),
        target: Math.floor(random() * OPTION_COUNT),
        index: index
      };
    });
  }

  /* Exact Oracle pick = 3, adjacent = 1, opposite = 0. No timers are used. */
  function scoreRound(round, answer) {
    if (!round || !isInteger(round.target) || round.target < 0 || round.target >= OPTION_COUNT || !isInteger(answer) || answer < 0 || answer >= OPTION_COUNT) return null;
    var distance = Math.abs(answer - round.target);
    distance = Math.min(distance, OPTION_COUNT - distance);
    return distance === 0 ? 3 : distance === 1 ? 1 : 0;
  }
  function validScores(scores) {
    if (!Array.isArray(scores) || scores.length !== ROUND_COUNT) return false;
    for (var i = 0; i < scores.length; i++) if (!isInteger(scores[i]) || scores[i] < 0 || scores[i] > 3) return false;
    return true;
  }
  function scoreFromPoints(rounds, scores) {
    if (!Array.isArray(rounds) || rounds.length !== ROUND_COUNT || !validScores(scores)) return null;
    var total = 0;
    var details = rounds.map(function (round, index) {
      total += scores[index];
      return { index: index, id: round.id, target: round.target, points: scores[index] };
    });
    return { scores: scores.slice(), total: total, rounds: details };
  }
  function scoreDuel(rounds, answers) {
    if (!Array.isArray(rounds) || rounds.length !== ROUND_COUNT || !Array.isArray(answers) || answers.length !== ROUND_COUNT) return null;
    var points = [];
    for (var i = 0; i < rounds.length; i++) {
      var score = scoreRound(rounds[i], answers[i]);
      if (score == null) return null;
      points.push(score);
    }
    return scoreFromPoints(rounds, points);
  }

  /* Round wins decide first; total points break a round-win tie; a full tie is a draw. */
  function compareScoreArrays(p1Scores, p2Scores) {
    if (!validScores(p1Scores) || !validScores(p2Scores)) return null;
    var p1Total = 0, p2Total = 0, p1RoundWins = 0, p2RoundWins = 0;
    for (var i = 0; i < ROUND_COUNT; i++) {
      p1Total += p1Scores[i]; p2Total += p2Scores[i];
      if (p1Scores[i] > p2Scores[i]) p1RoundWins++;
      else if (p2Scores[i] > p1Scores[i]) p2RoundWins++;
    }
    var winner = 'draw';
    if (p1RoundWins > p2RoundWins || (p1RoundWins === p2RoundWins && p1Total > p2Total)) winner = 'p1';
    else if (p2RoundWins > p1RoundWins || (p1RoundWins === p2RoundWins && p2Total > p1Total)) winner = 'p2';
    return {
      p1Total: p1Total, p2Total: p2Total,
      p1RoundWins: p1RoundWins, p2RoundWins: p2RoundWins,
      winner: winner,
      totalDifference: Math.abs(p1Total - p2Total)
    };
  }

  function validatePlayer(player) {
    if (!player || typeof player !== 'object' || Array.isArray(player)) return null;
    if (!isValidName(player.n) || !isPersona(player.a) || !isMode(player.m) || !validScores(player.r)) return null;
    return { n: player.n, a: player.a, m: player.m, r: player.r.slice() };
  }
  function validatePayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    if (payload.v !== VERSION || payload.b !== BANK_VERSION || !isSeed(payload.s)) return null;
    var seed = normalizeSeed(payload.s);
    if (seed !== payload.s) return null;
    if (payload.t === 'i') {
      var invitePlayer = validatePlayer({ n: payload.n, a: payload.a, m: payload.m, r: payload.r });
      if (!invitePlayer) return null;
      return { v: VERSION, t: 'i', b: BANK_VERSION, s: seed, n: invitePlayer.n, a: invitePlayer.a, m: invitePlayer.m, r: invitePlayer.r };
    }
    if (payload.t === 'r') {
      if (payload.to !== 'p1' && payload.to !== 'p2') return null;
      var p1 = validatePlayer(payload.p1), p2 = validatePlayer(payload.p2);
      if (!p1 || !p2) return null;
      return { v: VERSION, t: 'r', b: BANK_VERSION, s: seed, to: payload.to, p1: p1, p2: p2 };
    }
    return null;
  }

  function checksum(payload) {
    var json = JSON.stringify(payload), hash = 2166136261;
    for (var i = 0; i < json.length; i++) {
      hash ^= json.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }
  function utf8Bytes(text) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
    var encoded = encodeURIComponent(text), bytes = [];
    for (var i = 0; i < encoded.length; i++) {
      if (encoded.charAt(i) === '%') { bytes.push(parseInt(encoded.substr(i + 1, 2), 16)); i += 2; }
      else bytes.push(encoded.charCodeAt(i));
    }
    return bytes;
  }
  function base64UrlEncode(text) {
    var bytes = utf8Bytes(text), binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    var encoded;
    if (typeof btoa === 'function') encoded = btoa(binary);
    else if (typeof Buffer !== 'undefined') encoded = Buffer.from(bytes).toString('base64');
    else throw new Error('Base64 is unavailable');
    return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function base64UrlDecode(text) {
    var base64 = text.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    if (typeof atob === 'function') {
      var binary = atob(base64), bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
      var encoded = '';
      for (var j = 0; j < bytes.length; j++) encoded += '%' + ('0' + bytes[j].toString(16)).slice(-2);
      return decodeURIComponent(encoded);
    }
    if (typeof Buffer !== 'undefined') return Buffer.from(text, 'base64url').toString('utf8');
    throw new Error('Base64 is unavailable');
  }
  function encodePayload(payload) {
    var clean = validatePayload(payload);
    if (!clean) return null;
    var sealed = {};
    Object.keys(clean).forEach(function (key) { sealed[key] = clean[key]; });
    sealed.c = checksum(clean);
    return base64UrlEncode(JSON.stringify(sealed));
  }
  function decodePayload(encoded) {
    if (typeof encoded !== 'string' || !encoded || encoded.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
    try {
      var parsed = JSON.parse(base64UrlDecode(encoded));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      var supplied = parsed.c;
      var clean = validatePayload(parsed);
      if (!clean || typeof supplied !== 'string' || supplied !== checksum(clean)) return null;
      return clean;
    } catch (error) { return null; }
  }
  function playerInput(player) {
    if (!player) return null;
    return {
      n: player.n != null ? player.n : player.name,
      a: player.a || player.persona,
      m: player.m || player.mode,
      r: player.r || player.scores
    };
  }
  function encodeInvite(seed, player) {
    var normalized = normalizeSeed(seed), input = playerInput(player);
    if (!normalized || !input) return null;
    var clean = validatePlayer(input);
    if (!clean) return null;
    return encodePayload({ v: VERSION, t: 'i', b: BANK_VERSION, s: normalized, n: clean.n, a: clean.a, m: clean.m, r: clean.r });
  }
  function encodeResult(seed, p1, p2, to) {
    var normalized = normalizeSeed(seed), first = playerInput(p1), second = playerInput(p2);
    if (!normalized || !first || !second || (to !== 'p1' && to !== 'p2')) return null;
    var cleanFirst = validatePlayer(first), cleanSecond = validatePlayer(second);
    if (!cleanFirst || !cleanSecond) return null;
    return encodePayload({ v: VERSION, t: 'r', b: BANK_VERSION, s: normalized, to: to, p1: cleanFirst, p2: cleanSecond });
  }

  return {
    VERSION: VERSION, BANK_VERSION: BANK_VERSION, ROUND_COUNT: ROUND_COUNT, OPTION_COUNT: OPTION_COUNT,
    MODES: MODES, PERSONAS: PERSONAS, SCENARIO_IDS: SCENARIO_IDS,
    isMode: isMode, isPersona: isPersona, isValidName: isValidName, cleanName: cleanName, isInteger: isInteger,
    isSeed: isSeed, normalizeSeed: normalizeSeed, otherRole: otherRole, createSeed: createSeed,
    getRounds: getRounds, scoreRound: scoreRound, scoreDuel: scoreDuel, scoreFromPoints: scoreFromPoints,
    compareScoreArrays: compareScoreArrays, validScores: validScores, validatePlayer: validatePlayer,
    validatePayload: validatePayload, checksum: checksum, encodePayload: encodePayload, decodePayload: decodePayload,
    encodeInvite: encodeInvite, encodeResult: encodeResult
  };
}));
