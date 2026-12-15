/* ==========================================================================
   TEGG Engineering — ポートフォリオ

   担当: ナビの開閉 / ヘッダーの罫 / スクロール表示 / できることの立体図の追従 /
         実績の横送り / FAQ開閉 / 問い合わせ送信。
   動き（冒頭演出・名前の組み上げ・GSAP）は motion.js が持つ。
   ========================================================================== */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- ナビ */

  // 幅が狭いときは右上のボタンで全画面の一覧として開く
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('navMenu');
  var header = document.querySelector('.hdr');

  if (toggle && menu) {
    var setNav = function (open) {
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    };

    toggle.addEventListener('click', function () {
      setNav(!menu.classList.contains('is-open'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setNav(false);
        toggle.focus();
      }
    });
  }

  /* ------------------------------------------- 画面のスクロールに合わせる処理 */

  // ヘッダーの下罫（少しでも下がったら出す）と、できることの立体図の追従をまとめて1回で計算する
  var svc = document.querySelector('[data-svc]');
  var svcItems = svc ? Array.prototype.slice.call(svc.querySelectorAll('[data-svc-item]')) : [];
  var visual = svc ? svc.querySelector('.svc__visual') : null;
  var tiles = svc ? svc.querySelectorAll('[data-tile]') : [];
  var shades = svc ? svc.querySelectorAll('[data-shade]') : [];
  var bars = svc ? svc.querySelectorAll('[data-bar]') : [];
  var active = -1;

  function setActive(i) {
    if (i === active) return;
    active = i;
    Array.prototype.forEach.call(tiles, function (el, n) { el.classList.toggle('is-on', n === i); });
    Array.prototype.forEach.call(shades, function (el, n) { el.classList.toggle('is-on', n === i); });
    Array.prototype.forEach.call(bars, function (el, n) {
      el.classList.toggle('is-on', n === i);
      el.classList.toggle('is-done', n < i);
    });
  }

  function trackService() {
    if (!svcItems.length) return;
    // 判定の線。横並びのときは画面の中央、縦積み（図が上に留まる）ときは図の下の見えている範囲の上寄り
    var vh = window.innerHeight;
    var line = vh * 0.5;
    if (visual && getComputedStyle(visual).order === '-1') {
      var vb = visual.getBoundingClientRect().bottom;
      line = vb + (vh - vb) * 0.35;
    }
    var i = 0;
    svcItems.forEach(function (item, n) {
      if (item.getBoundingClientRect().top < line) i = n;
    });
    setActive(i);
  }

  // 立体図の縮尺。面の幅と高さのうち窮屈な方に合わせる
  function fitIso() {
    if (!visual) return;
    var s = Math.min(visual.clientWidth / 640, visual.clientHeight / 640);
    visual.style.setProperty('--s', Math.max(0.42, Math.min(s, 1.25)).toFixed(3));
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 4);
      trackService();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { fitIso(); onScroll(); });
  fitIso();
  setActive(0);
  onScroll();

  /* ------------------------------------------------------- スクロール表示 */

  var risers = document.querySelectorAll('.rise');

  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(risers, function (el) { el.classList.add('is-in'); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    Array.prototype.forEach.call(risers, function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------- 実績の横送り */

  // 左右のボタンでカード1枚ぶんずつ送る。端に着いたら、その向きのボタンを押せなくする。
  // マウスでは列をつかんで横に送れる（指はそのままスクロールする）
  (function carousel() {
    var row = document.querySelector('[data-car]');
    if (!row) return;
    var steps = document.querySelectorAll('[data-car-step]');

    function stepWidth() {
      var card = row.querySelector('.car__item');
      if (!card) return row.clientWidth;
      var gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    }

    function update() {
      var max = row.scrollWidth - row.clientWidth - 2;
      Array.prototype.forEach.call(steps, function (btn) {
        var d = +btn.getAttribute('data-car-step');
        btn.disabled = d < 0 ? row.scrollLeft <= 2 : row.scrollLeft >= max;
      });
    }

    Array.prototype.forEach.call(steps, function (btn) {
      btn.addEventListener('click', function () {
        row.scrollBy({ left: +btn.getAttribute('data-car-step') * stepWidth(), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    row.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();

    var down = false, moved = false, sx = 0, sl = 0;
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = e.clientX; sl = row.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var d = e.clientX - sx;
      if (!moved && Math.abs(d) > 5) { moved = true; row.style.scrollSnapType = 'none'; }
      if (moved) row.scrollLeft = sl - d;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      row.style.scrollSnapType = '';
    });
    // つかんで動かしたあとのクリックでは詳細へ移らない
    row.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); moved = false; }
    }, true);
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });
  })();

  /* ---------------------------------------------------------------- FAQ */

  Array.prototype.forEach.call(document.querySelectorAll('.faq__q'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      panel.style.maxHeight = open ? '' : panel.scrollHeight + 'px';
    });
  });

  /* --------------------------------------------------- お問い合わせフォーム */

  var form = document.getElementById('contactForm');
  if (!form) return;

  var submit = document.getElementById('contactSubmit');
  var submitLabel = submit.querySelector('[data-label]') || submit;
  var message = document.getElementById('formMessage');

  function show(text, ok) {
    message.textContent = text;
    message.className = 'form__msg ' + (ok ? 'is-ok' : 'is-err');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      inquiry_type: (form.querySelector('input[name="inquiry_type"]:checked') || {}).value || '',
      budget: form.budget ? form.budget.value : '',
      message: form.message.value.trim()
    };

    if (!data.name || !data.email || !data.message) {
      show('お名前・メールアドレス・ご相談内容は必須です。', false);
      return;
    }

    submit.disabled = true;
    submitLabel.textContent = '送信中';
    message.className = 'form__msg';

    fetch('/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (res) { return res.json().then(function (body) { return { ok: res.ok, body: body }; }); })
      .then(function (result) {
        if (result.ok && result.body.success) {
          show(result.body.message, true);
          form.reset();
        } else {
          show(result.body.message || '送信に失敗しました。時間をおいて再度お試しください。', false);
        }
      })
      .catch(function () {
        show('通信に失敗しました。ネットワークをご確認のうえ再度お試しください。', false);
      })
      .then(function () {
        submit.disabled = false;
        submitLabel.textContent = '送信する';
      });
  });
})();
