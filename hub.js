/* Hub language preference is shared with the original quiz. No data leaves the device. */
(function () {
  'use strict';

  var STORAGE_KEY = 'scroll-oracle-lang';
  var copy = {
    en: {
      pageTitle: 'Scroll Oracle Hub',
      metaDescription: 'Explore the Scroll Oracle universe: a local-first personality quiz and a connected collection of digital entertainment experiences.',
      skip: 'Skip to content', universe: 'Universe', language: 'Language', navigation: 'Product navigation',
      home: 'Home', quiz: 'Oracle Quiz', duels: 'Oracle Duels', wrapped: 'Scroll Wrapped', focus: 'Focus Quest', studio: 'Oracle Studio', arcade: 'Oracle Arcade',
      soon: 'Soon', eyebrow: 'Your local-first playground', heroTitle: 'One oracle.', heroAccent: 'Many ways to play.',
      heroLede: 'A connected digital entertainment universe built around your personality, your habits, and your device—not a server.',
      openQuiz: 'Open Oracle Quiz', explore: 'Explore the universe', localFirst: 'Free and local-first', noBackend: 'No backend required', fourLanguages: 'Four languages, one brand',
      universeEyebrow: 'The universe', productsTitle: 'Choose your next experience', productsLede: 'The original quiz is ready to play. The rest of the universe is taking shape, one thoughtful experience at a time.',
      available: 'Available', planned: 'Planned', quizDesc: 'Swipe through quick cards, discover your personality, and challenge a friend with your result.', playNow: 'Play now',
      duelsDesc: 'A fair five-round duel with identical seeded scenarios, shareable invitations, and rematches.', comingSoon: 'Coming soon',
      wrappedDesc: 'A private recap of your saved quiz history and digital-habits stories.', focusDesc: 'A positive seven-day digital-balance challenge with missions and badges.',
      studioDesc: 'A creative result-card editor with templates, colors, and shareable formats.', arcadeDesc: 'A growing collection of short, entertaining personality quizzes.',
      privacy: 'Privacy', privacyTitle: 'Your progress stays on your device.', privacyText: 'No account, no tracking, and no invasive permissions. Saved preferences stay in this browser.', quizLink: 'Return to the quiz',
      footerNote: 'Made for playful moments, not surveillance.'
    },
    fr: {
      pageTitle: 'Scroll Oracle Hub',
      metaDescription: 'Explorez l’univers Scroll Oracle : un quiz de personnalité local et une collection d’expériences numériques connectées.',
      skip: 'Aller au contenu', universe: 'Univers', language: 'Langue', navigation: 'Navigation des produits',
      home: 'Accueil', quiz: 'Quiz Oracle', duels: 'Duels Oracle', wrapped: 'Scroll Wrapped', focus: 'Focus Quest', studio: 'Oracle Studio', arcade: 'Oracle Arcade',
      soon: 'Bientôt', eyebrow: 'Votre terrain de jeu local', heroTitle: 'Un oracle.', heroAccent: 'Plein de façons de jouer.',
      heroLede: 'Un univers de divertissement numérique connecté, centré sur votre personnalité, vos habitudes et votre appareil — pas sur un serveur.',
      openQuiz: 'Ouvrir le quiz Oracle', explore: 'Explorer l’univers', localFirst: 'Gratuit et local', noBackend: 'Aucun serveur requis', fourLanguages: 'Quatre langues, une même marque',
      universeEyebrow: 'L’univers', productsTitle: 'Choisissez votre prochaine expérience', productsLede: 'Le quiz original est prêt à jouer. Le reste de l’univers prend forme, une expérience avec soin à la fois.',
      available: 'Disponible', planned: 'Prévu', quizDesc: 'Faites défiler de rapides cartes, découvrez votre personnalité et défiez un ami avec votre résultat.', playNow: 'Jouer maintenant',
      duelsDesc: 'Un duel équitable de cinq manches avec des scénarios identiques, des invitations à partager et des revanches.', comingSoon: 'Bientôt disponible',
      wrappedDesc: 'Un récapitulatif privé de votre historique de quiz et de vos habitudes numériques.', focusDesc: 'Un défi positif de sept jours pour un équilibre numérique, avec missions et badges.',
      studioDesc: 'Un éditeur de cartes de résultat avec modèles, couleurs et formats à partager.', arcadeDesc: 'Une collection grandissante de courts quiz de personnalité divertissants.',
      privacy: 'Confidentialité', privacyTitle: 'Votre progression reste sur votre appareil.', privacyText: 'Aucun compte, aucun suivi et aucune permission invasive. Vos préférences sont enregistrées dans ce navigateur.', quizLink: 'Retour au quiz',
      footerNote: 'Conçu pour les moments ludiques, pas pour la surveillance.'
    },
    es: {
      pageTitle: 'Scroll Oracle Hub',
      metaDescription: 'Explora el universo Scroll Oracle: un quiz de personalidad local y una colección de experiencias digitales conectadas.',
      skip: 'Saltar al contenido', universe: 'Universo', language: 'Idioma', navigation: 'Navegación de productos',
      home: 'Inicio', quiz: 'Quiz Oracle', duels: 'Duelos Oracle', wrapped: 'Scroll Wrapped', focus: 'Focus Quest', studio: 'Oracle Studio', arcade: 'Oracle Arcade',
      soon: 'Pronto', eyebrow: 'Tu espacio de juego local', heroTitle: 'Un oráculo.', heroAccent: 'Muchas formas de jugar.',
      heroLede: 'Un universo de entretenimiento digital conectado, creado alrededor de tu personalidad, tus hábitos y tu dispositivo—no de un servidor.',
      openQuiz: 'Abrir el quiz Oracle', explore: 'Explorar el universo', localFirst: 'Gratis y local', noBackend: 'Sin servidor requerido', fourLanguages: 'Cuatro idiomas, una misma marca',
      universeEyebrow: 'El universo', productsTitle: 'Elige tu próxima experiencia', productsLede: 'El quiz original ya está listo. El resto del universo toma forma, una experiencia cuidadosa a la vez.',
      available: 'Disponible', planned: 'Planificado', quizDesc: 'Desliza por tarjetas rápidas, descubre tu personalidad y reta a un amigo con tu resultado.', playNow: 'Jugar ahora',
      duelsDesc: 'Un duelo justo de cinco rondas con escenarios idénticos, invitaciones para compartir y revanchas.', comingSoon: 'Próximamente',
      wrappedDesc: 'Un resumen privado de tu historial de quizzes y tus hábitos digitales.', focusDesc: 'Un reto positivo de siete días para el equilibrio digital, con misiones y medallas.',
      studioDesc: 'Un editor creativo de tarjetas de resultado con plantillas, colores y formatos para compartir.', arcadeDesc: 'Una colección creciente de quizzes de personalidad cortos y entretenidos.',
      privacy: 'Privacidad', privacyTitle: 'Tu progreso se queda en tu dispositivo.', privacyText: 'Sin cuenta, sin seguimiento y sin permisos invasivos. Tus preferencias se guardan en este navegador.', quizLink: 'Volver al quiz',
      footerNote: 'Creado para momentos divertidos, no para la vigilancia.'
    },
    ar: {
      pageTitle: 'مركز Scroll Oracle',
      metaDescription: 'استكشف عالم Scroll Oracle: اختبار شخصية محلي ومجموعة من التجارب الرقمية المتصلة.',
      skip: 'انتقل إلى المحتوى', universe: 'العالم', language: 'اللغة', navigation: 'التنقل بين المنتجات',
      home: 'الرئيسية', quiz: 'اختبار العرّاف', duels: 'منافسات العرّاف', wrapped: 'ملخص التمرير', focus: 'رحلة التركيز', studio: 'استوديو العرّاف', arcade: 'نادي العرّاف',
      soon: 'قريبًا', eyebrow: 'مساحة لعبك المحلية', heroTitle: 'عرّاف واحد.', heroAccent: 'طرق عديدة للعب.',
      heroLede: 'عالم رقمي متصل للترفيه، مبني حول شخصيتك وعاداتك وجهازك—لا حول خادم.',
      openQuiz: 'افتح اختبار العرّاف', explore: 'استكشف العالم', localFirst: 'مجاني ومحلي', noBackend: 'لا حاجة إلى خادم', fourLanguages: 'أربع لغات، علامة واحدة',
      universeEyebrow: 'العالم', productsTitle: 'اختر تجربتك القادمة', productsLede: 'الاختبار الأصلي جاهز للعب. بقية العالم تتشكل تجربة بعد أخرى.',
      available: 'متاح', planned: 'مخطط له', quizDesc: 'مرّر عبر بطاقات سريعة، اكتشف شخصيتك، وتحدى صديقك بنتيجتك.', playNow: 'ابدأ اللعب',
      duelsDesc: 'منافسة عادلة من خمس جولات بسيناريوهات متطابقة، ودعوات للمشاركة، وإعادة المواجهة.', comingSoon: 'قريبًا',
      wrappedDesc: 'ملخص خاص لتاريخ اختباراتك وعاداتك الرقمية.', focusDesc: 'تحدي إيجابي لمدة سبعة أيام للتوازن الرقمي مع مهام وأوسمة.',
      studioDesc: 'محرر إبداعي لبطاقات النتائج مع قوالب وألوان وتنسيقات للمشاركة.', arcadeDesc: 'مجموعة متنامية من اختبارات شخصية قصيرة وممتعة.',
      privacy: 'الخصوصية', privacyTitle: 'يبقى تقدمك على جهازك.', privacyText: 'لا حساب ولا تتبع ولا أذونات مزعجة. تُحفظ تفضيلاتك في هذا المتصفح.', quizLink: 'العودة إلى الاختبار',
      footerNote: 'صُنع للحظات المرح، لا للمراقبة.'
    }
  };

  function supported(language) { return Object.prototype.hasOwnProperty.call(copy, language); }
  function initialLanguage() {
    var saved = '';
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    var candidates = [saved].concat(navigator.languages || [], navigator.language || []);
    for (var i = 0; i < candidates.length; i++) {
      var language = String(candidates[i] || '').toLowerCase().split('-')[0];
      if (supported(language)) return language;
    }
    return 'en';
  }

  var language = initialLanguage();
  function applyLanguage() {
    var words = copy[language];
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = words.pageTitle;
    var description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', words.metaDescription);
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      var key = element.getAttribute('data-i18n');
      if (Object.prototype.hasOwnProperty.call(words, key)) element.textContent = words[key];
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (element) {
      var key = element.getAttribute('data-i18n-aria');
      if (Object.prototype.hasOwnProperty.call(words, key)) element.setAttribute('aria-label', words[key]);
    });
    document.querySelectorAll('[data-lang]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === language));
    });
  }

  document.querySelector('.lang-switch').addEventListener('click', function (event) {
    var button = event.target.closest('button[data-lang]');
    if (!button) return;
    var next = button.getAttribute('data-lang');
    if (!supported(next)) return;
    language = next;
    try { localStorage.setItem(STORAGE_KEY, language); } catch (e) {}
    applyLanguage();
  });

  applyLanguage();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
    });
  }
})();
