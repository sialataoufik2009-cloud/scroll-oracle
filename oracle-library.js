/* Shared Oracle question and persona library. Loaded by the quiz and Oracle Duels. */
(function (root) {
  'use strict';

  var VM = {
    roast: { emoji: '🔥', hex: '#ff5a45' },
    sweet: { emoji: '💖', hex: '#ff9bd2' },
    nerd: { emoji: '📊', hex: '#59dcff' },
    chaos: { emoji: '🌀', hex: '#e6ff3d' }
  };

  var QUESTIONS = [
    { id: 'wake', emoji: '⏰', opts: [['📱', { early: 2 }], ['🚽', { early: 1 }], ['😴', { snooze: 2 }], ['🧘', { monk: 2 }]] },
    { id: 'battery', emoji: '🔋', opts: [['🪫', { anxious: 2 }], ['🟡', { anxious: 1 }], ['🟢', { planner: 1 }], ['🔌', { planner: 2 }]] },
    { id: 'notif', emoji: '🔔', opts: [['✨', { tidy: 2 }], ['📚', { tidy: 1 }], ['🐉', { hoard: 2 }], ['🔕', { monk: 1 }]] },
    { id: 'text', emoji: '💬', opts: [['⚡', { eager: 2 }], ['✍️', { overthink: 2 }], ['👻', { ghost: 2 }], ['📞', { squad: 2 }]] },
    { id: 'public', emoji: '🚶', opts: [['🌤️', { monk: 1 }], ['🗓️', {}], ['🤷', { doom: 2 }], ['🚧', { doom: 2 }]] },
    { id: 'night', emoji: '🌙', opts: [['1️⃣', {}], ['5️⃣', { night: 1 }], ['🔟', { night: 2 }], ['🌅', { night: 2 }]] }
  ];
  QUESTIONS.push(
    { id: 'music', emoji: '🎵', opts: [['🎧', { eager: 1 }], ['🔇', { monk: 2 }], ['📻', { night: 1 }], ['🎮', { eager: 2 }]] },
    { id: 'social', emoji: '👥', opts: [['📞', { squad: 2 }], ['✍️', { overthink: 2 }], ['👻', { ghost: 2 }], ['🌤️', { monk: 1 }]] },
    { id: 'work', emoji: '💼', opts: [['⏰', { planner: 2 }], ['🔋', { anxious: 1 }], ['😴', { snooze: 2 }], ['⚡', { eager: 2 }]] },
    { id: 'sleep', emoji: '😴', opts: [['🌙', { night: 2 }], ['⏰', { snooze: 1 }], ['📱', { eager: 1 }], ['🧘', { monk: 2 }]] }
  );

  var PERSONAS = {
    ghost: '👻', anxious: '🪫', night: '🌙', hoard: '🐉', overthink: '✍️', monk: '🧘', doom: '🚶', early: '🌅',
    snooze: '⏰', eager: '⚡', squad: '🗳️', tidy: '✨', planner: '🔋', screen: '🐲', unicorn: '🦄', casual: '🙂'
  };

  var api = { VM: VM, QUESTIONS: QUESTIONS, PERSONAS: PERSONAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ScrollOracleLibrary = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
