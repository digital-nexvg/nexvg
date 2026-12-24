/* NEXVG — script.js */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ── Revelação ao rolar (o conteúdo permanece visível sem JavaScript) ── */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion && revealEls.length) {
    root.classList.add('reveal-on');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(function (el) {
      var siblings = $$('[data-reveal]', el.parentElement).filter(function (s) { return s.parentElement === el.parentElement; });
      var i = siblings.indexOf(el);
      if (i > 0) el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's');
      io.observe(el);
    });
  }

  /* ── Cabeçalho ── */
  var header = $('#header');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 12); }
  if (header) {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Menu de soluções (desktop) ── */
  var menu = $('.has-menu');
  if (menu) {
    var trigger = $('.menu-trigger', menu);
    var closeTimer;
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    trigger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('mouseenter', function () { clearTimeout(closeTimer); if (window.matchMedia('(hover: hover)').matches) setMenu(true); });
    menu.addEventListener('mouseleave', function () { closeTimer = setTimeout(function () { setMenu(false); }, 160); });
    menu.addEventListener('focusout', function (e) { if (!menu.contains(e.relatedTarget)) setMenu(false); });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); trigger.focus(); }
    });
  }

  /* ── Menu mobile ── */
  var burger = $('#hamburger');
  var mobileNav = $('#mobileNav');
  if (burger && mobileNav) {
    var setNav = function (open) {
      burger.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      mobileNav.classList.toggle('open', open);
      mobileNav.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function () { setNav(!mobileNav.classList.contains('open')); });
    $$('a', mobileNav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mobileNav.classList.contains('open')) setNav(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setNav(false); });
  }

  /* ── Busca de segmentos ── */
  var segSearch = $('#segSearch');
  if (segSearch) {
    var segClear = $('#segClear');
    var segEmpty = $('#segEmpty');
    var segStatus = $('#segStatus');
    var segCards = $$('.seg-card');
    var normalize = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var haystacks = segCards.map(function (c) { return normalize(c.textContent + ' ' + (c.getAttribute('data-keywords') || '')); });

    var filter = function () {
      var q = normalize(segSearch.value.trim());
      var found = 0;
      segCards.forEach(function (card, i) {
        var match = !q || haystacks[i].indexOf(q) !== -1;
        card.hidden = !match;
        if (match) found++;
      });
      segClear.hidden = !q;
      segEmpty.hidden = found !== 0;
      segStatus.textContent = q ? (found === 0 ? 'Nenhum segmento encontrado' : found + (found === 1 ? ' segmento encontrado' : ' segmentos encontrados')) : '';
    };
    segSearch.addEventListener('input', filter);
    segClear.addEventListener('click', function () { segSearch.value = ''; filter(); segSearch.focus(); });
  }

  /* ── Depoimentos ── */
  var track = $('#tcTrack');
  if (track) {
    var slides = $$('.tc-slide', track);
    var dotsWrap = $('#tcDots');
    var prev = $('#tcPrev');
    var next = $('#tcNext');
    var tc = $('#tc');
    var current = 0;
    var timer = null;
    var DELAY = 7000;

    var dots = slides.map(function (_, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'tc-dot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', 'Ir para o depoimento ' + (i + 1));
      d.addEventListener('click', function () { go(i, true); });
      dotsWrap.appendChild(d);
      return d;
    });

    var render = function () {
      track.style.transform = 'translateX(-' + current * 100 + '%)';
      dots.forEach(function (d, i) { d.classList.toggle('active', i === current); });
      slides.forEach(function (s, i) { s.setAttribute('aria-hidden', i === current ? 'false' : 'true'); });
    };
    var stop = function () { clearInterval(timer); timer = null; };
    var start = function () {
      if (reduceMotion) return;
      stop();
      timer = setInterval(function () { go(current + 1); }, DELAY);
    };
    var go = function (i, user) {
      current = (i + slides.length) % slides.length;
      render();
      if (user) start();
    };

    prev.addEventListener('click', function () { go(current - 1, true); });
    next.addEventListener('click', function () { go(current + 1, true); });

    var x0 = null;
    tc.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    tc.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1), true);
      x0 = null;
    });
    tc.addEventListener('mouseenter', stop);
    tc.addEventListener('mouseleave', start);
    tc.addEventListener('focusin', stop);
    tc.addEventListener('focusout', start);
    tc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') go(current - 1, true);
      if (e.key === 'ArrowRight') go(current + 1, true);
    });

    render();
    start();
  }

  /* ── Formulário de diagnóstico (Formspree) ── */
  var form = $('#leadForm');
  if (form) {
    var msg = $('#formMsg');
    var btn = $('.lead-submit', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.hidden = true;
      btn.disabled = true;
      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      }).then(function (res) {
        if (res.ok) {
          window.location.href = '/obrigado/';
        } else {
          throw new Error('request failed');
        }
      }).catch(function () {
        msg.textContent = 'Não foi possível enviar agora. Tente novamente ou fale conosco pelo WhatsApp.';
        msg.hidden = false;
        btn.disabled = false;
      });
    });
  }
})();
