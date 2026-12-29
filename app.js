/* ==========================================================================
   ОХВАТ — Автономный JS для интерактивности лендинга (без внешних библиотек)
   ========================================================================== */
(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Header scroll state & progress bar
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.lnd-header');
  const progressBar = document.querySelector('.lnd-scroll-progress');

  function updateScrollUI() {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (progressBar) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, y / max));
      progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
    }
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------------
     2. Mobile menu drawer
     ------------------------------------------------------------------------ */
  const burger = document.querySelector('.lnd-header__burger');
  const mobileMenu = document.getElementById('mobile-menu');

  function setMenuOpen(open) {
    if (!burger || !mobileMenu) return;
    burger.setAttribute('aria-expanded', String(open));
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    if (open) {
      mobileMenu.removeAttribute('inert');
      document.body.style.overflow = 'hidden';
    } else {
      mobileMenu.setAttribute('inert', '');
      document.body.style.overflow = '';
    }
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      const isOpen = burger.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });
    mobileMenu.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Reveal on scroll ([data-lnd-reveal], [data-lnd-split="reveal"])
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll('[data-lnd-reveal], [data-lnd-split="reveal"]');
  function showEl(el) {
    el.classList.add('is-in');
  }

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(showEl);
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            showEl(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96) {
        showEl(el);
      } else {
        io.observe(el);
      }
    });
    // Safety fallback so nothing ever stays hidden
    setTimeout(() => revealEls.forEach(showEl), 1200);
  }

  /* ------------------------------------------------------------------------
     4. Subtle magnetic hover on CTA buttons
     ------------------------------------------------------------------------ */
  if (!prefersReduced) {
    document.querySelectorAll('[data-lnd-magnetic]').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.14;
        const y = (e.clientY - r.top - r.height / 2) * 0.18;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Ambient neon-lime particles on .lnd-atmo__canvas
     ------------------------------------------------------------------------ */
  const canvas = document.querySelector('.lnd-atmo__canvas');
  if (canvas && !prefersReduced) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let w = 0;
      let h = 0;
      const dots = Array.from({ length: 28 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.0 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.00018,
        vy: -0.0001 - Math.random() * 0.00022,
        a: 0.12 + Math.random() * 0.28,
      }));

      function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      }
      resize();
      window.addEventListener('resize', resize, { passive: true });

      function tick() {
        ctx.clearRect(0, 0, w, h);
        for (const d of dots) {
          d.x = (d.x + d.vx + 1) % 1;
          d.y = (d.y + d.vy + 1) % 1;
          ctx.beginPath();
          ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(200, 255, 0, ${d.a})`;
          ctx.fill();
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }

  /* ------------------------------------------------------------------------
     6. Section #how — Exploded 4-Layer Switcher
     ------------------------------------------------------------------------ */
  const layerRows = document.querySelectorAll('.lnd-exploded__row');
  const layerPanes = document.querySelectorAll('.lnd-exploded__pane');
  const layerCaption = document.getElementById('exploded-caption-text');

  function setLayer(idx) {
    layerRows.forEach((row, i) => {
      const active = i === idx;
      row.classList.toggle('is-active', active);
      row.setAttribute('aria-pressed', String(active));
      if (active && layerCaption && row.dataset.layerCaption) {
        layerCaption.textContent = row.dataset.layerCaption;
      }
    });
    layerPanes.forEach((pane, i) => {
      pane.classList.toggle('is-active', i === idx);
    });
  }

  layerRows.forEach((row) => {
    row.addEventListener('click', () => {
      const idx = Number(row.dataset.layerIdx || 0);
      setLayer(idx);
    });
  });

  /* ------------------------------------------------------------------------
     7. Section #editor — Trio Cards + AI Director Chat Sync
     ------------------------------------------------------------------------ */
  const editorMeta = {
    trim: {
      status: '9:16 · Хук в начале · −14 сек пауз',
      tc: '00:03 / 00:34',
      scale: '100%',
      playhead: '18%',
      order: { trim: 'center', captions: 'right', zoom: 'left' },
    },
    captions: {
      status: '9:16 · Субтитры Поп',
      tc: '00:08 / 00:48',
      scale: '100%',
      playhead: '42%',
      order: { trim: 'left', captions: 'center', zoom: 'right' },
    },
    zoom: {
      status: '9:16 · Плавный наезд 118%',
      tc: '00:21 / 00:48',
      scale: '118%',
      playhead: '72%',
      order: { trim: 'right', captions: 'left', zoom: 'center' },
    },
  };

  const trioCards = document.querySelectorAll('.lnd-trio__card');
  const chatTurns = document.querySelectorAll('.lnd-cedit__turn');
  const chatPrompts = document.querySelectorAll('.lnd-cedit__prompt');
  const editorStatus = document.getElementById('editor-status');
  const editorTc = document.getElementById('editor-tc');
  const editorScale = document.getElementById('editor-scale');
  const editorTimeline = document.getElementById('editor-timeline');
  const editorPlayhead = document.getElementById('editor-playhead');

  function setEditorMode(mode) {
    const cfg = editorMeta[mode];
    if (!cfg) return;

    trioCards.forEach((card) => {
      const cm = card.dataset.mode;
      const slot = cfg.order[cm];
      const active = cm === mode;
      card.classList.remove('is-slot-left', 'is-slot-center', 'is-slot-right', 'is-active');
      card.classList.add(`is-slot-${slot}`);
      if (active) card.classList.add('is-active');
      card.setAttribute('aria-pressed', String(active));
    });

    chatTurns.forEach((turn) => {
      const active = turn.dataset.mode === mode;
      turn.classList.toggle('is-active', active);
      const btn = turn.querySelector('.lnd-cedit__prompt');
      if (btn) btn.setAttribute('aria-selected', String(active));
      const reply = turn.querySelector('.lnd-cedit__reply');
      if (reply) reply.hidden = !active;
    });

    if (editorStatus) editorStatus.textContent = cfg.status;
    if (editorTc) editorTc.textContent = cfg.tc;
    if (editorScale) editorScale.textContent = cfg.scale;
    if (editorTimeline) {
      editorTimeline.classList.remove('is-trim', 'is-captions', 'is-zoom');
      editorTimeline.classList.add(`is-${mode}`);
    }
    if (editorPlayhead) editorPlayhead.style.left = cfg.playhead;
  }

  trioCards.forEach((card) => {
    card.addEventListener('click', () => setEditorMode(card.dataset.mode));
  });
  chatPrompts.forEach((btn) => {
    btn.addEventListener('click', () => setEditorMode(btn.dataset.mode));
  });

  /* ------------------------------------------------------------------------
     8. Section #studios — Four Studios Switcher
     ------------------------------------------------------------------------ */
  const studioAccents = [
    { accent: '#c8ff00', glow: 'rgba(200, 255, 0, 0.34)', ring: 'rgba(200, 255, 0, 0.52)' },
    { accent: '#a3ff47', glow: 'rgba(163, 255, 71, 0.32)', ring: 'rgba(163, 255, 71, 0.50)' },
    { accent: '#59f58b', glow: 'rgba(89, 245, 139, 0.30)', ring: 'rgba(89, 245, 139, 0.48)' },
    { accent: '#e8ff5a', glow: 'rgba(232, 255, 90, 0.32)', ring: 'rgba(232, 255, 90, 0.50)' },
  ];

  let currentStudio = 0;
  const smorph = document.getElementById('studios-morph');
  const studioTabs = document.querySelectorAll('.lnd-smorph__tab');
  const studioMobileTabs = document.querySelectorAll('.lnd-studios__mtab');
  const studioRows = document.querySelectorAll('.lnd-studio-row');
  const studioDots = document.querySelectorAll('.lnd-studios__dots button');
  const studioEmblems = document.querySelectorAll('.ohv-studio-emblem__item');
  const studioPrev = document.getElementById('studio-prev');
  const studioNext = document.getElementById('studio-next');
  const studioList = document.querySelector('.lnd-studios__list');

  function setStudio(idx, syncScroll = true) {
    currentStudio = Math.max(0, Math.min(3, idx));
    const col = studioAccents[currentStudio];
    if (smorph) {
      smorph.style.setProperty('--smorph-accent', col.accent);
      smorph.style.setProperty('--smorph-glow', col.glow);
      smorph.style.setProperty('--smorph-ring', col.ring);
    }
    studioTabs.forEach((el, i) => {
      el.classList.toggle('is-active', i === currentStudio);
      el.setAttribute('aria-pressed', String(i === currentStudio));
    });
    studioMobileTabs.forEach((el, i) => {
      el.classList.toggle('is-active', i === currentStudio);
      el.setAttribute('aria-selected', String(i === currentStudio));
    });
    studioRows.forEach((el, i) => {
      el.classList.toggle('is-active', i === currentStudio);
    });
    studioDots.forEach((el, i) => {
      el.classList.toggle('is-active', i === currentStudio);
    });
    studioEmblems.forEach((el, i) => {
      el.classList.toggle('is-current', i === currentStudio);
    });
    if (studioPrev) studioPrev.disabled = currentStudio === 0;
    if (studioNext) studioNext.disabled = currentStudio === 3;

    // On mobile horizontal carousel, scroll selected studio card into view
    if (syncScroll && studioList && studioList.scrollWidth > studioList.clientWidth + 10) {
      const target = studioRows[currentStudio];
      if (target) {
        studioList.scrollTo({
          left: target.offsetLeft - studioList.offsetLeft,
          behavior: prefersReduced ? 'auto' : 'smooth',
        });
      }
    }
  }

  if (studioList) {
    let scrollTimer;
    studioList.addEventListener(
      'scroll',
      () => {
        if (studioList.scrollWidth <= studioList.clientWidth + 10) return;
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          const left = studioList.scrollLeft + studioList.clientWidth * 0.35;
          let best = 0;
          let bestDist = Infinity;
          studioRows.forEach((row, i) => {
            const center = row.offsetLeft - studioList.offsetLeft + row.offsetWidth * 0.5;
            const d = Math.abs(center - left);
            if (d < bestDist) {
              bestDist = d;
              best = i;
            }
          });
          if (best !== currentStudio) setStudio(best, false);
        }, 80);
      },
      { passive: true }
    );
  }

  document.querySelectorAll('[data-studio-idx]').forEach((el) => {
    el.addEventListener('click', () => {
      setStudio(Number(el.dataset.studioIdx || 0));
    });
  });
  if (studioPrev) studioPrev.addEventListener('click', () => setStudio(currentStudio - 1));
  if (studioNext) studioNext.addEventListener('click', () => setStudio(currentStudio + 1));

  /* ------------------------------------------------------------------------
     9. Subtle 3D tilt on Studio Emblem & Devices mockup
     ------------------------------------------------------------------------ */
  if (!prefersReduced) {
    if (smorph) {
      smorph.addEventListener('mousemove', (e) => {
        const r = smorph.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        smorph.style.setProperty('--smorph-my', `${(nx * 14).toFixed(2)}deg`);
        smorph.style.setProperty('--smorph-mx', `${(-ny * 12).toFixed(2)}deg`);
      });
      smorph.addEventListener('mouseleave', () => {
        smorph.style.setProperty('--smorph-my', '0deg');
        smorph.style.setProperty('--smorph-mx', '0deg');
      });
    }

    const dev3d = document.getElementById('devices-3d');
    if (dev3d) {
      dev3d.addEventListener('mousemove', (e) => {
        const r = dev3d.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        dev3d.style.setProperty('--dev-tilt-y', `${(nx * 10).toFixed(2)}deg`);
        dev3d.style.setProperty('--dev-tilt-x', `${(-ny * 8).toFixed(2)}deg`);
      });
      dev3d.addEventListener('mouseleave', () => {
        dev3d.style.setProperty('--dev-tilt-y', '0deg');
        dev3d.style.setProperty('--dev-tilt-x', '0deg');
      });
    }
  }

  /* ------------------------------------------------------------------------
     10. Quick-Start / Login Modal
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('ohv-modal');
  const modalPill = document.getElementById('ohv-modal-pill');
  const modalTitle = document.getElementById('ohv-modal-title');
  const modalDesc = document.getElementById('ohv-modal-desc');
  const modalSubmit = document.getElementById('ohv-modal-submit');
  const modalForm = document.getElementById('ohv-modal-form');
  const modalSuccess = document.getElementById('ohv-modal-success');
  const modalInput = document.getElementById('ohv-modal-contact');

  function openModal(type, label) {
    if (!modal) return;
    modalForm.hidden = false;
    modalSuccess.classList.remove('is-visible');
    if (modalInput) modalInput.value = '';

    if (type === 'login') {
      modalPill.textContent = 'Личный кабинет ОХВАТ';
      modalTitle.textContent = 'Вход в студию';
      modalDesc.textContent = 'Введи свой Telegram или email, чтобы войти в проекты ОХВАТ (локальное демо).';
      modalSubmit.textContent = 'Войти в студию';
    } else if (type === 'plan') {
      modalPill.textContent = label || 'Выбранный тариф';
      modalTitle.textContent = 'Подключить пакет ОХВАТ';
      modalDesc.textContent = 'Укажи Telegram или почту — закрепим выбранный тариф и откроем доступ к студиям.';
      modalSubmit.textContent = 'Продолжить';
    } else {
      modalPill.textContent = label || 'Бесплатный первый ролик';
      modalTitle.textContent = 'Начни путь к миллиону просмотров';
      modalDesc.textContent = 'Оставь свой Telegram или почту — откроем доступ к демо-студии ОХВАТ и начислим бесплатный монтаж первого ролика.';
      modalSubmit.textContent = 'Создать видео бесплатно';
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => modalInput && modalInput.focus(), 120);
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-modal]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(el.dataset.openModal, el.dataset.modalLabel);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  if (modalForm) {
    modalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!modalInput || !modalInput.value.trim()) return;
      modalForm.hidden = true;
      modalSuccess.classList.add('is-visible');
    });
  }
})();
