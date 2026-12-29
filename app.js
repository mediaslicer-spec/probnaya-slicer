/* ==========================================================================
   ОХВАТ — Автономный JS для интерактивности лендинга
   + WebGL-фон в стиле «лава-лампы» (Neon Lime + Electric Violet) с частичной
     плавающей подсветкой на чисто чёрном фоне
   ========================================================================== */
(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Helper: render inline word "ОХВАТ" with the Reference 3 SVG wordmark
     ------------------------------------------------------------------------ */
  const BRAND_WORD_HTML =
    '<span class="ohv-brand-word" aria-label="ОХВАТ"><svg class="ohv-word-svg" viewBox="0 0 582 100" aria-hidden="true"><use href="#ohv-wordmark"/></svg></span>';

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setBrandHTML(el, text) {
    if (!el) return;
    el.innerHTML = escapeHTML(text).replace(/ОХВАТ/g, BRAND_WORD_HTML);
  }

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
     5. Liquid Lava-Lamp Background (WebGL 1.0 shader + Canvas 2D fallback)
        Pure black base + muted Neon Lime & Electric Violet liquid folds
        + 3 drifting spotlight pools creating smooth partial illumination
     ------------------------------------------------------------------------ */
  const canvas = document.querySelector('.lnd-atmo__canvas');
  if (canvas) {
    const startedWebGL = initLavaWebGL(canvas);
    if (!startedWebGL) {
      initLavaFallback2D(canvas);
    }
  }

  function initLavaWebGL(cvs) {
    const gl = cvs.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;

    const vertSrc = `
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision highp float;
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uScroll;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        float aspect = uRes.x / max(uRes.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 1.9;
        float t = uTime * 0.14;

        // Gentle vertical drift tied subtly to scroll
        p.y -= uScroll * 0.65;

        // 2-stage domain warping for glossy lava-lamp liquid folds
        vec2 q = vec2(
          fbm(p + vec2(0.0, t * 0.9)),
          fbm(p + vec2(5.2, 1.3 - t * 0.7))
        );
        vec2 r = vec2(
          fbm(p + 2.35 * q + vec2(1.7, 9.2) + t * 0.55),
          fbm(p + 2.35 * q + vec2(8.3, 2.8) - t * 0.45)
        );
        float f = fbm(p + 1.85 * r);

        // Smooth molten ribbons / specular rim contours like Ref 4
        float ridgeA = smoothstep(0.42, 0.56, abs(sin((f * 3.1 + r.x * 0.7) * 3.14159)));
        float ridgeB = pow(clamp(1.0 - abs(sin((f * 2.7 - r.y * 0.6) * 3.14159)), 0.0, 1.0), 5.0);
        float blob = smoothstep(0.32, 0.82, f);

        // Dual palette: Neon Lime (#c8ff00) + Electric Violet (#8b53fe)
        vec3 deepLime   = vec3(0.09, 0.22, 0.02);
        vec3 neonLime   = vec3(0.72, 0.96, 0.05);
        vec3 deepViolet = vec3(0.16, 0.05, 0.34);
        vec3 elecViolet = vec3(0.54, 0.32, 0.99);

        float colorMix = smoothstep(0.28, 0.74, q.x * 0.65 + r.y * 0.35 + sin(t * 0.5) * 0.08);
        vec3 baseCol = mix(deepLime, deepViolet, colorMix);
        vec3 rimCol  = mix(neonLime, elecViolet, smoothstep(0.25, 0.78, 1.0 - colorMix + 0.15 * sin(t * 0.7 + p.x)));

        vec3 fluid = baseCol * blob * 0.85 + rimCol * (ridgeB * 0.72 + (1.0 - ridgeA) * 0.18);

        // Dynamic partial illumination: 3 drifting soft light pools revealing & hiding folds
        vec2 l1 = vec2(0.5 + 0.34 * sin(uTime * 0.17), 0.42 + 0.28 * cos(uTime * 0.13));
        vec2 l2 = vec2(0.5 + 0.38 * cos(uTime * 0.11 + 2.1), 0.62 + 0.26 * sin(uTime * 0.15 + 1.0));
        vec2 l3 = vec2(0.5 + 0.26 * sin(uTime * 0.09 + 4.3), 0.28 + 0.24 * cos(uTime * 0.12 + 3.2));

        vec2 d1 = (uv - l1) * vec2(aspect * 0.85, 1.0);
        vec2 d2 = (uv - l2) * vec2(aspect * 0.85, 1.0);
        vec2 d3 = (uv - l3) * vec2(aspect * 0.85, 1.0);

        float light1 = exp(-dot(d1, d1) * 4.2);
        float light2 = exp(-dot(d2, d2) * 3.6);
        float light3 = exp(-dot(d3, d3) * 5.0);

        // Muted illumination envelope so text always stays ultra crisp
        float illumination = 0.065 + 0.36 * light1 + 0.30 * light2 + 0.22 * light3;

        // Soft edge vignette keeps corners deeply black
        float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(1.05, 1.15)));
        vec3 col = fluid * illumination * (0.58 + 0.42 * vig);

        // Slight filmic softness & pitch-black floor
        col = clamp(col, 0.0, 0.44);
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uScroll = gl.getUniformLocation(prog, 'uScroll');

    function resize() {
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * 0.72;
      const w = Math.max(320, Math.floor(window.innerWidth * scale));
      const h = Math.max(240, Math.floor(window.innerHeight * scale));
      if (cvs.width !== w || cvs.height !== h) {
        cvs.width = w;
        cvs.height = h;
      }
      gl.viewport(0, 0, w, h);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let smoothScroll = 0;
    const start = performance.now();

    function render(now) {
      const elapsed = (now - start) * 0.001;
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const targetS = (window.scrollY || 0) / maxS;
      smoothScroll += (targetS - smoothScroll) * 0.08;

      gl.uniform2f(uRes, cvs.width, cvs.height);
      gl.uniform1f(uTime, prefersReduced ? 4.2 : elapsed + 4.2);
      gl.uniform1f(uScroll, smoothScroll);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (!prefersReduced) requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
    return true;
  }

  function initLavaFallback2D(cvs) {
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const blobs = [
      { cx: 0.25, cy: 0.3, r: 0.42, c: 'rgba(200, 255, 0, 0.16)', sx: 0.13, sy: 0.09, p: 0.0 },
      { cx: 0.76, cy: 0.38, r: 0.46, c: 'rgba(139, 83, 254, 0.18)', sx: 0.11, sy: 0.12, p: 1.8 },
      { cx: 0.42, cy: 0.76, r: 0.44, c: 'rgba(139, 83, 254, 0.14)', sx: 0.08, sy: 0.11, p: 3.1 },
      { cx: 0.72, cy: 0.78, r: 0.38, c: 'rgba(200, 255, 0, 0.13)', sx: 0.10, sy: 0.08, p: 4.5 },
    ];

    function resize() {
      cvs.width = Math.max(320, Math.floor(window.innerWidth * 0.7));
      cvs.height = Math.max(240, Math.floor(window.innerHeight * 0.7));
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const start = performance.now();
    function frame(now) {
      const t = prefersReduced ? 2.0 : (now - start) * 0.001;
      const w = cvs.width;
      const h = cvs.height;
      const m = Math.max(w, h);

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';
      for (const b of blobs) {
        const x = (b.cx + Math.sin(t * b.sx + b.p) * 0.22) * w;
        const y = (b.cy + Math.cos(t * b.sy + b.p) * 0.18) * h;
        const rad = b.r * m;
        const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, b.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Soft sweeping darkness mask (partial illumination)
      ctx.globalCompositeOperation = 'source-over';
      const lx = (0.5 + 0.32 * Math.sin(t * 0.15)) * w;
      const ly = (0.48 + 0.24 * Math.cos(t * 0.12)) * h;
      const mask = ctx.createRadialGradient(lx, ly, m * 0.06, lx, ly, m * 0.62);
      mask.addColorStop(0, 'rgba(0,0,0,0.0)');
      mask.addColorStop(1, 'rgba(0,0,0,0.68)');
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, w, h);

      if (!prefersReduced) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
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
     8. Section #studios — Four Studios Switcher (Lime + Electric Violet)
     ------------------------------------------------------------------------ */
  const studioAccents = [
    { accent: '#c8ff00', glow: 'rgba(200, 255, 0, 0.34)', ring: 'rgba(200, 255, 0, 0.52)' },
    { accent: '#8b53fe', glow: 'rgba(139, 83, 254, 0.36)', ring: 'rgba(139, 83, 254, 0.56)' },
    { accent: '#deff4d', glow: 'rgba(222, 255, 77, 0.32)', ring: 'rgba(222, 255, 77, 0.50)' },
    { accent: '#a77bff', glow: 'rgba(167, 123, 255, 0.36)', ring: 'rgba(167, 123, 255, 0.54)' },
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
     10. Quick-Start / Login Modal (uses brand SVG wordmark for "ОХВАТ")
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
      setBrandHTML(modalPill, 'Личный кабинет ОХВАТ');
      setBrandHTML(modalTitle, 'Вход в студию');
      setBrandHTML(modalDesc, 'Введи свой Telegram или email, чтобы войти в проекты ОХВАТ (локальное демо).');
      modalSubmit.textContent = 'Войти в студию';
    } else if (type === 'plan') {
      setBrandHTML(modalPill, label || 'Выбранный тариф');
      setBrandHTML(modalTitle, 'Подключить пакет ОХВАТ');
      setBrandHTML(modalDesc, 'Укажи Telegram или почту — закрепим выбранный тариф и откроем доступ к студиям.');
      modalSubmit.textContent = 'Продолжить';
    } else {
      setBrandHTML(modalPill, label || 'Бесплатный первый ролик');
      setBrandHTML(modalTitle, 'Начни путь к миллиону просмотров');
      setBrandHTML(modalDesc, 'Оставь свой Telegram или почту — откроем доступ к демо-студии ОХВАТ и начислим бесплатный монтаж первого ролика.');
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
