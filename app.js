(() => {
  "use strict";

  const D = window.SITE_DATA;
  if (!D) return;

  const root = document.documentElement;
  const body = document.body;
  const getLang = () => root.getAttribute("data-lang") || "zh";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  /* =========================================================================
     0. SUBTLE WEB AUDIO TACTILE ENGINE (RAUNO HAPTIC MICRO-SOUNDS)
     ========================================================================= */
  let soundEnabled = true;
  let audioCtx = null;
  let lastStepSound = 0;

  function playTick(kind = "click") {
    if (!soundEnabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
        if (audioCtx.state === "suspended") return;
      }
      const now = audioCtx.currentTime;
      if (kind === "step") {
        if (performance.now() - lastStepSound < 85) return;
        lastStepSound = performance.now();
      }
      if (kind === "chime") {
        [528, 792].forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + i * 0.055);
          gain.gain.setValueAtTime(0.0001, now + i * 0.055);
          gain.gain.exponentialRampToValueAtTime(0.022, now + i * 0.055 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.28);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + i * 0.055);
          osc.stop(now + i * 0.055 + 0.3);
        });
        return;
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = kind === "key" ? "sine" : "triangle";
      const map = {
        click:  [880, 420, 0.02, 0.022],
        toggle: [640, 960, 0.022, 0.022],
        step:   [520, 260, 0.018, 0.015],
        key:    [320, 110, 0.032, 0.04],
        ripple: [440, 620, 0.045, 0.014]
      };
      const [f0, f1, dur, vol] = map[kind] || map.click;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.006);
    } catch {
      /* Ignore audio autoplay blocks before user gesture */
    }
  }

  /* =========================================================================
     1. CONTINUOUS SCROLL NAVIGATION + AUTO-INVERTING HUD & DOCK
     ========================================================================= */
  const SECTION_IDS = {
    desk:        "desk-world",
    about:       "about",
    battles:     "battles",
    infinite:    "infinite",
    engineering: "engineering",
    atlas:       "atlas",
    apps:        "live-apps"
  };

  const hudEl = document.getElementById("corner-hud");
  const dockEl = document.getElementById("rauno-dock");
  const dockItems = [...document.querySelectorAll("#rauno-dock .dock-item[data-dock]")];
  const trackedGroups = [...document.querySelectorAll("[data-group]")];

  function syncThemeAndDock(groupKey) {
    const isDark = groupKey === "engineering";
    hudEl?.classList.toggle("on-dark", isDark);
    hudEl?.classList.toggle("is-scrolled", scrollY > 40 && !isDark);
    dockEl?.classList.toggle("on-dark", isDark);
    dockItems.forEach((item) => {
      item.classList.toggle("is-active", item.dataset.dock === groupKey);
    });
  }

  function scrollToSection(key) {
    const id = SECTION_IDS[key] || key;
    const el = document.getElementById(id);
    if (!el) return;
    playTick("click");
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  document.querySelectorAll("[data-scroll-to]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (deskMovedSinceDown) return;
      if (e.target.closest("[data-desk-key]")) return;
      scrollToSection(el.dataset.scrollTo);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        scrollToSection(el.dataset.scrollTo);
      }
    });
  });

  dockItems.forEach((item) => {
    item.addEventListener("click", () => scrollToSection(item.dataset.dock));
  });

  /* =========================================================================
     2. CORNER TELEMETRY + TRUE 3D ISOMETRIC DESK SPRING PHYSICS & RIPPLES
     ========================================================================= */
  const liveClockEl = document.getElementById("live-clock");
  const liveVpEl = document.getElementById("live-vp");
  const panCoordsEl = document.getElementById("pan-coords");
  const resetDeskBtn = document.getElementById("reset-desk-btn");
  const deskWorld = document.getElementById("desk-world");
  const isoPlane = document.getElementById("iso-plane");
  const rippleLayer = document.getElementById("iso-ripple-layer");

  function updateClock() {
    if (!liveClockEl) return;
    try {
      liveClockEl.textContent = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Shanghai",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(new Date());
    } catch {
      liveClockEl.textContent = new Date().toTimeString().slice(0, 8);
    }
  }
  updateClock();
  setInterval(updateClock, 1000);

  let panX = 0, panY = 0;
  let targetPanX = 0, targetPanY = 0;
  let tiltX = 52, tiltZ = -32;
  let targetTiltX = 52, targetTiltZ = -32;
  let deskScale = 0.94;
  let isDraggingDesk = false;
  let deskMovedSinceDown = false;
  let dragStartX = 0, dragStartY = 0, startPanX = 0, startPanY = 0;

  function updateDeskScale() {
    if (liveVpEl) liveVpEl.textContent = `${innerWidth}×${innerHeight}`;
    const sx = innerWidth / 1380;
    const sy = (innerHeight - 64) / 860;
    deskScale = Math.max(0.62, Math.min(1.05, Math.min(sx, sy)));
    isoPlane?.style.setProperty("--desk-scale", deskScale.toFixed(3));
  }
  updateDeskScale();
  addEventListener("resize", () => {
    updateDeskScale();
    resizePhysicsCanvas();
  }, { passive: true });

  function clampPan(v, limit) {
    return Math.max(-limit, Math.min(limit, v));
  }

  function animateDeskPhysics() {
    const deskVisible = scrollY < innerHeight * 1.15;
    if (deskVisible && innerWidth > 820 && isoPlane) {
      const scrollFrac = Math.min(1, Math.max(0, scrollY / innerHeight));
      panX += (targetPanX - panX) * 0.14;
      panY += (targetPanY - panY) * 0.14;
      tiltX += (targetTiltX + scrollFrac * 7 - tiltX) * 0.09;
      tiltZ += (targetTiltZ - tiltZ) * 0.09;
      isoPlane.style.setProperty("--pan-x", `${panX.toFixed(1)}px`);
      isoPlane.style.setProperty("--pan-y", `${(panY - scrollFrac * 36).toFixed(1)}px`);
      isoPlane.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
      isoPlane.style.setProperty("--tilt-z", `${tiltZ.toFixed(2)}deg`);
      const moved = Math.hypot(panX, panY) > 12;
      resetDeskBtn?.classList.toggle("is-needed", moved);
      if (panCoordsEl) {
        panCoordsEl.textContent = moved
          ? `X:${Math.round(panX)} Y:${Math.round(panY)}`
          : "DRAG DESK · SCROLL DOWN";
      }
    }
    requestAnimationFrame(animateDeskPhysics);
  }
  if (!reduceMotion) requestAnimationFrame(animateDeskPhysics);

  if (deskWorld) {
    deskWorld.addEventListener("pointerdown", (e) => {
      if (innerWidth <= 820 || e.button !== 0) return;
      if (e.target.closest("[data-desk-key]") || e.target.closest(".scroll-cue") || e.target.closest("#reset-desk-btn")) return;
      isDraggingDesk = true;
      deskMovedSinceDown = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      startPanX = targetPanX;
      startPanY = targetPanY;
      deskWorld.classList.add("is-dragging");
    });

    addEventListener("pointermove", (e) => {
      if (scrollY > innerHeight || innerWidth <= 820) return;
      if (isDraggingDesk) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        if (Math.hypot(dx, dy) > 6) deskMovedSinceDown = true;
        targetPanX = clampPan(startPanX + dx, 300);
        targetPanY = clampPan(startPanY + dy, 210);
      } else if (finePointer && !reduceMotion) {
        const nx = e.clientX / innerWidth - 0.5;
        const ny = e.clientY / innerHeight - 0.5;
        targetTiltX = 52 - ny * 5.2;
        targetTiltZ = -32 + nx * 6.0;
      }
    });

    addEventListener("pointerup", (e) => {
      if (!isDraggingDesk) return;
      isDraggingDesk = false;
      deskWorld.classList.remove("is-dragging");
      if (!deskMovedSinceDown && !e.target.closest(".iso-artifact") && rippleLayer && isoPlane) {
        const rect = isoPlane.getBoundingClientRect();
        const rx = ((e.clientX - rect.left) / rect.width) * 1120;
        const ry = ((e.clientY - rect.top) / rect.height) * 760;
        const ring = document.createElement("span");
        ring.className = "iso-ripple";
        ring.style.left = `${Math.max(40, Math.min(1080, rx))}px`;
        ring.style.top = `${Math.max(40, Math.min(720, ry))}px`;
        rippleLayer.appendChild(ring);
        playTick("ripple");
        setTimeout(() => ring.remove(), 920);
      }
      setTimeout(() => { deskMovedSinceDown = false; }, 20);
    });

    deskWorld.addEventListener("dblclick", (e) => {
      if (e.target.closest(".iso-artifact")) return;
      targetPanX = 0;
      targetPanY = 0;
      playTick("step");
    });
  }

  resetDeskBtn?.addEventListener("click", () => {
    targetPanX = 0;
    targetPanY = 0;
    playTick("step");
  });

  /* Live Playable 3-7-9 Mechanical Keycaps Right on the 3D Desk */
  const deskTriedKeys = new Set();
  const deskLed = document.getElementById("desk-379-led");
  document.querySelectorAll("#desk-keycaps .d-key").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const k = btn.dataset.deskKey;
      playTick("key");
      deskTriedKeys.add(k);
      document.querySelectorAll("#desk-keycaps .d-key").forEach((b) => b.classList.toggle("is-hit", b === btn));
      btn.classList.add("is-down");
      setTimeout(() => btn.classList.remove("is-down"), 110);
      if (deskLed) {
        deskLed.textContent =
          deskTriedKeys.size === 1
            ? `已按 ${k} · 再换一个数字试试`
            : `换了 ${deskTriedKeys.size} 个数 · 结论重合 96%！`;
      }
    });
  });

  /* =========================================================================
     3. GLOBAL SCROLL RULER + CHAPTER SYNC + SCROLLYTELLING DISPATCHER
     ========================================================================= */
  const rulerEl = document.getElementById("scroll-ruler");
  let rulerTicks = [];
  if (rulerEl) {
    rulerEl.innerHTML = Array.from({ length: 45 }, (_, i) =>
      `<i class="ruler-tick ${i % 5 === 0 ? "is-major" : ""}"></i>`
    ).join("");
    rulerTicks = [...rulerEl.querySelectorAll(".ruler-tick")];
  }

  let updateScrollyFromViewport = () => {};

  function updateGlobalScroll() {
    const max = root.scrollHeight - innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    if (rulerTicks.length) {
      const head = Math.round(ratio * (rulerTicks.length - 1));
      rulerTicks.forEach((t, i) => {
        t.classList.toggle("is-passed", i < head);
        t.classList.toggle("is-head", i === head);
      });
    }
    const markerY = innerHeight * 0.36;
    let activeKey = "desk";
    trackedGroups.forEach((blk) => {
      if (blk.getBoundingClientRect().top <= markerY) activeKey = blk.dataset.group;
    });
    syncThemeAndDock(activeKey);
    updateScrollyFromViewport();
  }

  let scrollRaf = 0;
  addEventListener("scroll", () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      updateGlobalScroll();
      scrollRaf = 0;
    });
  }, { passive: true });

  /* =========================================================================
     4. STUDIO 00: HUMAN / JARGON VOICE TOGGLE + TRANSPARENT PHYSICS CANVAS
     ========================================================================= */
  const leadZhEl = document.getElementById("cover-lead-zh");
  const voiceNoteEl = document.getElementById("cover-voice-note");
  const voiceBtns = [...document.querySelectorAll(".voice-btn[data-voice]")];
  const HUMAN_BIO = leadZhEl ? leadZhEl.innerHTML : "";
  const JARGON_BIO = `作为聚焦前沿 AI 赛道的复合型战略伙伴，本人持续深耕高潜垂直行业生态，<mark class="jargon-hit">以客户成功为抓手</mark>，<mark class="jargon-hit">拉通</mark>产研销<mark class="jargon-hit">全链路协同闭环</mark>；依托心理学与行为经济学<mark class="jargon-hit">底层心智模型</mark>，<mark class="jargon-hit">多维穿透</mark>业务痛点并<mark class="jargon-hit">沉淀可复制的方法论底座</mark>，通过自研数字化工具<mark class="jargon-hit">持续赋能一线</mark>，<mark class="jargon-hit">撬动</mark>增量业务<mark class="jargon-hit">高质量增长飞轮</mark>。`;

  function setCoverVoice(mode) {
    voiceBtns.forEach((b) => b.classList.toggle("is-on", b.dataset.voice === mode));
    if (!leadZhEl) return;
    playTick("toggle");
    leadZhEl.style.opacity = "0";
    setTimeout(() => {
      if (mode === "jargon") {
        leadZhEl.innerHTML = JARGON_BIO;
        leadZhEl.classList.add("is-jargon");
        if (voiceNoteEl) voiceNoteEl.textContent = "↑ 这就是我专门写 95 例中文写作审校工具的原因。点左边切回正常人说话。";
      } else {
        leadZhEl.innerHTML = HUMAN_BIO;
        leadZhEl.classList.remove("is-jargon");
        if (voiceNoteEl) voiceNoteEl.textContent = "";
      }
      leadZhEl.style.opacity = "1";
    }, 140);
  }
  voiceBtns.forEach((b) => b.addEventListener("click", () => setCoverVoice(b.dataset.voice)));

  /* Pure Transparent Generative Spring-Physics Infinity Constellation Canvas */
  const physCanvas = document.getElementById("about-physics-canvas");
  const physCtx = physCanvas?.getContext("2d");
  const PHYS_NODES = [];
  let physW = 960, physH = 170;
  let physMouse = { x: -999, y: -999, active: false };
  let physTime = 0;

  function buildPhysNodes() {
    PHYS_NODES.length = 0;
    const count = 88;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const band = (i % 4) - 1.5;
      PHYS_NODES.push({
        t,
        band,
        x: physW / 2,
        y: physH / 2,
        vx: 0,
        vy: 0,
        hero: i % 15 === 0
      });
    }
  }

  function resizePhysicsCanvas() {
    if (!physCanvas) return;
    const rect = physCanvas.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    physW = rect.width;
    physH = 170;
    physCanvas.width = Math.round(physW * dpr);
    physCanvas.height = Math.round(physH * dpr);
    physCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!PHYS_NODES.length) buildPhysNodes();
  }

  if (physCanvas && physCtx) {
    buildPhysNodes();
    physCanvas.addEventListener("pointermove", (e) => {
      const r = physCanvas.getBoundingClientRect();
      physMouse.x = e.clientX - r.left;
      physMouse.y = e.clientY - r.top;
      physMouse.active = true;
    });
    physCanvas.addEventListener("pointerleave", () => { physMouse.active = false; });
    physCanvas.addEventListener("click", (e) => {
      const r = physCanvas.getBoundingClientRect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      playTick("ripple");
      PHYS_NODES.forEach((n) => {
        const dx = n.x - cx;
        const dy = n.y - cy;
        const d = Math.hypot(dx, dy) + 1;
        if (d < 190) {
          n.vx += (dx / d) * (1 - d / 190) * 14;
          n.vy += (dy / d) * (1 - d / 190) * 14;
        }
      });
    });

    function tickPhysics() {
      const r = physCanvas.getBoundingClientRect();
      const visible = r.bottom > -80 && r.top < innerHeight + 80;
      if (visible && physW > 0) {
        physTime += 0.008;
        physCtx.clearRect(0, 0, physW, physH);
        const ax = Math.min(physW * 0.27, 220);
        const ay = 52;
        const cx = physW / 2;
        const cy = physH / 2;

        PHYS_NODES.forEach((n) => {
          const a = n.t + physTime;
          const denom = 1 + Math.sin(a) * Math.sin(a);
          const ox = cx + (ax * Math.cos(a)) / denom + Math.cos(a * 3) * n.band * 5.2;
          const oy = cy + (ay * Math.sin(a) * Math.cos(a)) / denom * 2.1 + Math.sin(a * 2) * n.band * 5.2;
          n.vx += (ox - n.x) * 0.11;
          n.vy += (oy - n.y) * 0.11;
          if (physMouse.active) {
            const dx = n.x - physMouse.x;
            const dy = n.y - physMouse.y;
            const d = Math.hypot(dx, dy);
            if (d < 92 && d > 1) {
              const f = (1 - d / 92) * 3.8;
              n.vx += (dx / d) * f;
              n.vy += (dy / d) * f;
            }
          }
          n.vx *= 0.82;
          n.vy *= 0.82;
          n.x += n.vx;
          n.y += n.vy;
        });

        /* Hairline connections */
        physCtx.strokeStyle = "rgba(20, 20, 19, 0.14)";
        physCtx.lineWidth = 0.85;
        physCtx.beginPath();
        for (let i = 0; i < PHYS_NODES.length; i++) {
          const a = PHYS_NODES[i];
          const b = PHYS_NODES[(i + 1) % PHYS_NODES.length];
          const c = PHYS_NODES[(i + 4) % PHYS_NODES.length];
          if (Math.hypot(a.x - b.x, a.y - b.y) < 75) {
            physCtx.moveTo(a.x, a.y);
            physCtx.lineTo(b.x, b.y);
          }
          if (Math.hypot(a.x - c.x, a.y - c.y) < 62) {
            physCtx.moveTo(a.x, a.y);
            physCtx.lineTo(c.x, c.y);
          }
        }
        physCtx.stroke();

        /* Crisp editorial beads */
        PHYS_NODES.forEach((n) => {
          physCtx.beginPath();
          physCtx.arc(n.x, n.y, n.hero ? 3.2 : 1.7, 0, Math.PI * 2);
          physCtx.fillStyle = n.hero ? "#D94A27" : "#141413";
          physCtx.fill();
        });
      }
      requestAnimationFrame(tickPhysics);
    }
    if (!reduceMotion) requestAnimationFrame(tickPhysics);
  }

  /* =========================================================================
     5. STUDIO 01: LUPI EDITORIAL CHARTS + SCROLLYTELLING + DIAL SCRUBBER
        + LIVE 23-PARTICLE RSI RACE + DIAL GUESS NEEDLE
     ========================================================================= */
  const rnd = (i, k) => Math.abs(((i * 73856093) ^ (k * 19349663)) % 1000) / 1000;
  const pol = (cx, cy, r, deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  function buildB1Svg() {
    const rows = [
      { label: "合成偏好 RLAIF", lo: -2.2, hi: -2.0, val: "< $0.01 / 条", col: "#6F6E68", note: "规模化模型自生成，边际成本趋近于零，不构成外采壁垒。" },
      { label: "人工偏好标注", lo: 0.0, hi: 0.7, val: "$1 – $5 / 条", col: "#85837C", note: "通用众包标注已充分竞争，单价持续下行。" },
      { label: "领域专家工时", lo: 1.91, hi: 2.35, val: "$81 – $200+ / 时", col: "#A9A79F", note: "STEM、法律与金融博士级人力进入定价主轴，交付受专家产能约束。" },
      { label: "可验证 RL 单任务", lo: 2.3, hi: 3.3, val: "$200 – $2k", col: "#C9C7BE", note: "带自动判分器与沙箱验证的复杂推理任务，实验室按消融提升付费。" },
      { label: "网站级环境复刻", lo: 4.15, hi: 4.4, val: "~$2 万 / 个", col: "#DFDDD5", note: "可交互多步骤网页与工具环境；同一套环境能否复卖多家决定毛利。" },
      { label: "Slack 级软件环境", lo: 5.35, hi: 5.55, val: "~$30 万", col: "#F0EFEB", note: "高拟真多角色协作软件镜像，开发周期长、复用门槛高。" },
      { label: "企业专有运营数据", lo: 6.0, hi: 6.6, val: "$1M – $4M", col: "#F5572F", hero: true, note: "真实生产日志与专有业务轨迹：海外年外采约 55–80 亿美元，是最高壁垒层级。" }
    ];
    const xMap = (lg) => 118 + ((lg + 2.3) / 9.1) * 252;
    const ticks = [
      { lg: -2, lbl: "$0.01" }, { lg: 0, lbl: "$1" }, { lg: 2, lbl: "$100" }, { lg: 4, lbl: "$1万" }, { lg: 6, lbl: "$100万" }
    ];
    const gridSvg = ticks.map((t) => {
      const x = xMap(t.lg).toFixed(1);
      return `<line x1="${x}" y1="24" x2="${x}" y2="244" stroke="#292824" stroke-width="0.75" stroke-dasharray="2 3"/><text x="${x}" y="15" text-anchor="middle" fill="#6F6E68" font-size="9" font-weight="600" class="mono">${t.lbl}</text>`;
    }).join("");
    const xGate = xMap(2.3).toFixed(1);
    const gateSvg = `<line x1="${xGate}" y1="24" x2="${xGate}" y2="244" stroke="rgba(245,87,47,0.38)" stroke-width="0.85" stroke-dasharray="3 3"/><text x="${Number(xGate) + 4}" y="254" fill="#c96b53" font-size="8.5" font-weight="600">▲ $200 专家与环境壁垒拐点</text>`;
    const rowsSvg = rows.map((r, i) => {
      const y = 44 + i * 31;
      const x1 = xMap(r.lo), x2 = xMap(r.hi);
      const isRange = r.hi - r.lo > 0.22;
      const dly = i * 50;
      return `
        <g class="lc-item" data-info-title="${r.label}（${r.val}）" data-info-body="${r.note}" data-hero="${r.hero ? "1" : "0"}">
          <rect x="0" y="${y - 14}" width="460" height="28" fill="transparent"/>
          <line x1="0" y1="${y + 15}" x2="460" y2="${y + 15}" stroke="#23221E" stroke-width="0.6"/>
          <text x="0" y="${y + 3.5}" fill="${r.hero ? "#F0EFEB" : "#C8C6BC"}" font-size="10.8" font-weight="${r.hero ? "700" : "500"}">${r.label}</text>
          <line x1="118" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="#2F2E29" stroke-width="0.75"/>
          <line class="lc-draw" style="animation-delay:${dly}ms" pathLength="1" x1="${x1.toFixed(1)}" y1="${y}" x2="${x2.toFixed(1)}" y2="${y}" stroke="${r.col}" stroke-width="${r.hero ? "2.6" : "2"}" stroke-linecap="round"/>
          ${isRange ? `<circle class="lc-pop" style="animation-delay:${dly + 80}ms" cx="${x1.toFixed(1)}" cy="${y}" r="3" fill="#1C1C1A" stroke="${r.col}" stroke-width="1.5"/>` : ""}
          ${r.hero ? `<circle class="lc-fade" style="animation-delay:${dly + 160}ms" cx="${x2.toFixed(1)}" cy="${y}" r="8.5" fill="none" stroke="rgba(245,87,47,0.36)" stroke-width="1"/>` : ""}
          <circle class="lc-pop" style="animation-delay:${dly + 120}ms" cx="${x2.toFixed(1)}" cy="${y}" r="${r.hero ? "4.3" : "3.4"}" fill="${r.col}"/>
          <text x="458" y="${y + 3.5}" text-anchor="end" fill="${r.hero ? "#F5572F" : "#D6D4CC"}" font-size="10.2" font-weight="800" class="mono">${r.val}</text>
        </g>`;
    }).join("");
    return `<svg class="viz-svg" viewBox="0 0 460 258">${gridSvg}${gateSvg}${rowsSvg}</svg>`;
  }

  function buildB2Svg() {
    const layers = [
      { code: "L1", name: "表层操作视频", sub: "硬件降价 · 加速普及", y: 28, filled: 24, total: 24, col: "#6D6C66", tag: "供给泛滥", note: "表层遥操与第一视角视频随采集硬件降价迅速商品化，很难建立长期壁垒。" },
      { code: "L2", name: "常规传感器测量", sub: "万小时开源释放", y: 69, filled: 16, total: 24, col: "#8C8A83", tag: "开源增多", note: "常规关节状态与力矩流随着开源数据集增多快速扩散，公开可得性越来越高。" },
      { code: "L3", name: "因果干预数据", sub: "主动改工艺 / 抓取变量", y: 129, filled: 6, total: 24, col: "#D8D6CE", tag: "主动实验", note: "需要主动改变工艺参数或物理接触条件才能测出因果边界，无法靠被动录像替代。" },
      { code: "L4", name: "失败实验记录", sub: "论文发表偏差之外", y: 175, special: "fail97", col: "#B4B2A9", tag: "97% 未公开", note: "50 枚圆点各代表 2% 实验：48 枚空心圆为从未公开发表的失败实验，仅约 3% 见诸论文。" },
      { code: "L5", name: "专家异常判读", sub: "仪器与湿实验隐性经验", y: 222, filled: 1, total: 24, col: "#F5572F", hero: true, tag: "不出域共建", note: "最稀缺层级：受限于医院、药企产权与保密边界，只能数据不出实验室定向共建或高通量现产。" }
    ];
    const horizon = `<line x1="0" y1="98" x2="460" y2="98" stroke="#F5572F" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.82"/><text x="192" y="108.5" fill="#F5572F" font-size="8.8" font-weight="700" class="mono">▼ 物理时间分界 · 以下三层算力无法压缩真实实验周期</text>`;
    const rowsSvg = layers.map((ly, idx) => {
      let dots = "";
      if (ly.special === "fail97") {
        for (let i = 0; i < 50; i++) {
          const cx = 194 + (i % 25) * 7.55, cy = ly.y - 4 + Math.floor(i / 25) * 11;
          dots += i >= 48
            ? `<circle class="lc-pop" style="animation-delay:${200 + i * 5}ms" cx="${cx.toFixed(1)}" cy="${cy}" r="2.5" fill="#F0EFEB"/>`
            : `<circle class="lc-pop" style="animation-delay:${160 + i * 4}ms" cx="${cx.toFixed(1)}" cy="${cy}" r="2.2" fill="none" stroke="#8C8A83" stroke-width="1"/>`;
        }
      } else {
        for (let i = 0; i < ly.total; i++) {
          const cx = 195 + (i % 12) * 16.5, cy = ly.y - 4 + Math.floor(i / 12) * 11;
          if (ly.hero && i === 0) {
            dots += `<circle class="lc-fade" style="animation-delay:380ms" cx="${cx.toFixed(1)}" cy="${cy}" r="7.5" fill="none" stroke="rgba(245,87,47,0.45)" stroke-width="0.9"/><circle class="lc-pop" style="animation-delay:300ms" cx="${cx.toFixed(1)}" cy="${cy}" r="3.8" fill="#F5572F"/>`;
          } else if (i < ly.filled) {
            dots += `<circle class="lc-pop" style="animation-delay:${idx * 55 + i * 7}ms" cx="${cx.toFixed(1)}" cy="${cy}" r="${idx < 2 ? "2.4" : "2.9"}" fill="${ly.col}" opacity="${idx < 2 ? "0.75" : "0.95"}"/>`;
          } else {
            dots += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="1.2" fill="#32312C"/>`;
          }
        }
      }
      return `
        <g class="lc-item" data-info-title="${ly.code} · ${ly.name}（${ly.tag}）" data-info-body="${ly.note}" data-hero="${ly.hero ? "1" : "0"}">
          <rect x="0" y="${ly.y - 17}" width="460" height="36" fill="transparent"/>
          <text x="0" y="${ly.y}" fill="${ly.hero ? "#F5572F" : "#7D7C75"}" font-size="9.5" font-weight="700" class="mono">${ly.code}</text>
          <text x="22" y="${ly.y}" fill="${ly.hero ? "#F0EFEB" : "#D8D6CE"}" font-size="11" font-weight="${ly.hero ? "700" : "600"}">${ly.name}</text>
          <text x="22" y="${ly.y + 13}" fill="#76756E" font-size="9.2">${ly.sub}</text>
          ${dots}
          <text x="458" y="${ly.y + 4}" text-anchor="end" fill="${ly.hero ? "#F5572F" : "#9E9C94"}" font-size="9.8" font-weight="700">${ly.tag}</text>
        </g>`;
    }).join("");
    return `<svg class="viz-svg" viewBox="0 0 460 252">${horizon}${rowsSvg}</svg>`;
  }

  function buildB3Svg() {
    const segs = [
      { name: "业务应用", count: "810 项", pct: "39.6%", ticks: 40, col: "#F5572F", hero: true, sub: "真正买具体任务产出", lx: 344, ly: 48, anchor: "start", midDeg: -18, note: "真正为业务产出买单的项目仅占四成；高复购集中于高频、跨网点可复制、责任明确的流程。" },
      { name: "能力建设", count: "483 项", pct: "23.6%", ticks: 24, col: "#E8E6DF", sub: "平台、算力与工具底座", lx: 344, ly: 176, anchor: "start", midDeg: 97, note: "近四分之一预算用于搭建底层算力集群、知识库与平台工具，旧四层分法常把这部分错算进应用。" },
      { name: "人才培养", count: "312 项", pct: "15.2%", ticks: 15, col: "#8D8B84", sub: "高校教学与实训室", lx: 116, ly: 176, anchor: "end", midDeg: 168, note: "高校 AI 实训室与课程建设类采购，与企业生产系统的付费与续费逻辑完全不同。" },
      { name: "信息不足", count: "442 项", pct: "21.6%", ticks: 21, col: "#4F4E49", sub: "公开明细颗粒度不足", lx: 116, ly: 48, anchor: "end", midDeg: 232, note: "公告未披露细项，避免在缺乏证据时强行归类，需结合二次调研补齐采购明细。" }
    ];
    const cx = 230, cy = 114, rIn = 52, rOut = 74;
    let cursor = 0;
    const dialGroups = segs.map((s) => {
      const lines = [];
      for (let k = 0; k < s.ticks; k++) {
        const idx = cursor + k;
        const deg = -90 + idx * 3.6;
        const [x1, y1] = pol(cx, cy, rIn, deg);
        const [x2, y2] = pol(cx, cy, k === 0 || idx % 10 === 0 ? rOut + 4 : rOut, deg);
        lines.push(`<line class="lc-fade" style="animation-delay:${idx * 6}ms" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${s.col}" stroke-width="${s.hero ? "1.9" : "1.5"}" stroke-linecap="round"/>`);
      }
      cursor += s.ticks;
      const [px, py] = pol(cx, cy, rOut + 7, s.midDeg);
      const elbowX = s.anchor === "start" ? s.lx - 8 : s.lx + 8;
      return `
        <g class="lc-item" data-info-title="${s.name}：${s.count}（${s.pct}）" data-info-body="${s.note}" data-center-val="${s.count}" data-center-lbl="${s.name} · ${s.pct}" data-hero="${s.hero ? "1" : "0"}">
          ${lines.join("")}
          <polyline points="${px.toFixed(1)},${py.toFixed(1)} ${elbowX},${s.ly - 4} ${s.anchor === "start" ? s.lx - 4 : s.lx + 4},${s.ly - 4}" fill="none" stroke="${s.hero ? "rgba(245,87,47,0.55)" : "#3C3B36"}" stroke-width="0.8"/>
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${s.col}"/>
          <text x="${s.lx}" y="${s.ly - 1}" text-anchor="${s.anchor}" fill="${s.hero ? "#F5572F" : "#F0EFEB"}" font-size="11.5" font-weight="800" class="mono">${s.pct}</text>
          <text x="${s.lx}" y="${s.ly + 13}" text-anchor="${s.anchor}" fill="#D6D4CC" font-size="10.5" font-weight="600">${s.name} · ${s.count}</text>
          <text x="${s.lx}" y="${s.ly + 25}" text-anchor="${s.anchor}" fill="#76756E" font-size="9">${s.sub}</text>
        </g>`;
    }).join("");
    return `
      <svg class="viz-svg" viewBox="0 0 460 250">
        <circle cx="${cx}" cy="${cy}" r="${rIn - 6}" fill="none" stroke="#292824" stroke-width="0.75" stroke-dasharray="2 3"/>
        ${dialGroups}
        <g class="b3-guess-needle"></g>
        <text class="b3-c-val mono" x="${cx}" y="${cy + 3}" text-anchor="middle" fill="#F0EFEB" font-size="22" font-weight="800">2,047</text>
        <text class="b3-c-lbl" x="${cx}" y="${cy + 19}" text-anchor="middle" fill="#8F8E88" font-size="9.2">公开招标样本</text>
        <line x1="16" y1="224" x2="444" y2="224" stroke="#2A2925" stroke-width="0.75"/>
        <text x="230" y="241" text-anchor="middle" fill="#B4B2A9" font-size="9.8" font-weight="600">持续复购路径：私有基准出题 → 线上轨迹回收 → 同策略蒸馏（OPD）</text>
      </svg>`;
  }

  function buildB4Svg() {
    const yBase = 206, unitPx = 1.65;
    const yAt = (pct) => yBase - pct * unitPx;
    function rungStack(x, loPct, hiPct, col, outline, baseDelay) {
      const n = Math.max(1, Math.round((hiPct - loPct) / 5));
      const yTop = yAt(hiPct), yBot = yAt(loPct), pitch = (yBot - yTop) / n, h = Math.max(3.6, pitch - 2.3);
      let out = "";
      for (let i = 0; i < n; i++) {
        const y = yBot - (i + 1) * pitch + 1.1;
        out += outline
          ? `<rect class="lc-fade" style="animation-delay:${baseDelay + i * 22}ms" x="${x - 16}" y="${y.toFixed(1)}" width="32" height="${h.toFixed(1)}" rx="1.2" fill="none" stroke="${col}" stroke-width="1"/>`
          : `<rect class="lc-fade" style="animation-delay:${baseDelay + i * 22}ms" x="${x - 16}" y="${y.toFixed(1)}" width="32" height="${h.toFixed(1)}" rx="1.2" fill="${col}"/>`;
      }
      return out;
    }
    const cols = [
      { x: 32, lo: 0, hi: 100, col: "#4F4E49", lbl: "总营收", val: "100%", note: "公开招股书基准口径：以总营收为 100%，向下逐层拆出交付成本与真实算力费用。" },
      { x: 92, lo: 85.4, hi: 100, col: "#8F8E88", outline: true, lbl: "交付成本", val: "-14.6%", note: "仅计入已收费服务的推理交付成本，未包含庞大的前沿模型训练与研发集群投入。" },
      { x: 152, lo: 0, hi: 85.4, col: "#E8E6DF", lbl: "会计毛利", val: "85.4%", note: "表面上看有 85.4% 高毛利，但研发训练与临时高价补购算力都在这条线之外。" },
      { x: 214, lo: 28.8, hi: 85.4, col: "#F5572F", hero: true, lbl: "全部算力费用", val: "-56.6%", note: "全部计算费用占营收 56.6%，且表外仍背负长期算力承诺；需求超预期时临时补购会直接吞噬利润。" }
    ];
    const bridges = `
      <line x1="12" y1="${yBase}" x2="246" y2="${yBase}" stroke="#383732" stroke-width="0.9"/>
      <line x1="48" y1="${yAt(100).toFixed(1)}" x2="76" y2="${yAt(100).toFixed(1)}" stroke="#4A4944" stroke-width="0.75" stroke-dasharray="2 2"/>
      <line x1="108" y1="${yAt(85.4).toFixed(1)}" x2="198" y2="${yAt(85.4).toFixed(1)}" stroke="#4A4944" stroke-width="0.75" stroke-dasharray="2 2"/>
      <line x1="194" y1="${yAt(28.8).toFixed(1)}" x2="236" y2="${yAt(28.8).toFixed(1)}" stroke="rgba(245,87,47,0.65)" stroke-width="0.9" stroke-dasharray="2 2"/>
      <text x="214" y="${(yAt(28.8) + 14).toFixed(1)}" text-anchor="middle" fill="#A8A69E" font-size="8.8" font-weight="600" class="mono">余 28.8%</text>
      <text x="12" y="244" fill="#7D7C75" font-size="9">表外压力：数千亿美元长期算力采购承诺</text>`;
    const wfSvg = cols.map((c, idx) => `
      <g class="lc-item" data-info-title="${c.lbl}（${c.val}）" data-info-body="${c.note}" data-hero="${c.hero ? "1" : "0"}">
        <rect x="${c.x - 24}" y="22" width="48" height="205" fill="transparent"/>
        ${rungStack(c.x, c.lo, c.hi, c.col, c.outline, idx * 80)}
        <text x="${c.x}" y="${(yAt(c.hi) - 7).toFixed(1)}" text-anchor="middle" fill="${c.hero ? "#F5572F" : "#F0EFEB"}" font-size="10" font-weight="800" class="mono">${c.val}</text>
        <text x="${c.x}" y="${yBase + 15}" text-anchor="middle" fill="${c.hero ? "#F0EFEB" : "#9E9C94"}" font-size="9.5" font-weight="${c.hero ? "700" : "500"}">${c.lbl}</text>
      </g>`).join("");
    const threadIn = [-16, -10, -4, 2, 8, 14].map((dy, i) => `<path class="lc-draw" style="animation-delay:${200 + i * 32}ms" pathLength="1" d="M 284 ${124 + dy} C 314 ${124 + dy}, 322 ${124 + dy * 0.25}, 348 124" fill="none" stroke="#8C8A83" stroke-width="0.85" opacity="0.65"/>`).join("");
    const threadA = [-8, -4, 0, 4, 8].map((dy, i) => `<path class="lc-draw" style="animation-delay:${320 + i * 36}ms" pathLength="1" d="M 358 122 C 384 ${118 + dy * 0.4}, 392 ${74 + dy}, 424 ${74 + dy}" fill="none" stroke="#E8E6DF" stroke-width="1" opacity="${(0.55 + i * 0.08).toFixed(2)}"/>`).join("");
    const threadB = [-6, -2, 2, 6].map((dy, i) => `<path class="lc-draw" style="animation-delay:${380 + i * 40}ms" pathLength="1" d="M 358 126 C 384 ${132 + dy * 0.4}, 392 ${178 + dy}, 424 ${178 + dy}" fill="none" stroke="#F5572F" stroke-width="1.05" stroke-dasharray="3 2.5" opacity="${(0.65 + i * 0.08).toFixed(2)}"/>`).join("");
    const gwSvg = `
      <line x1="264" y1="18" x2="264" y2="244" stroke="#2B2A26" stroke-width="0.85"/>
      <text x="278" y="22" fill="#8F8E88" font-size="9.5" font-weight="700" class="mono">自建网关切流路径</text>
      ${threadIn}
      <text x="278" y="96" fill="#C8C6BC" font-size="9.8" font-weight="600">研发调用</text>
      <text x="278" y="108" fill="#6F6E68" font-size="8.5">代码 / 单测最稳</text>
      <g class="lc-item" data-info-title="客户自建统一转发网关" data-info-body="大客户普遍自建 API 网关统一转发，单纯靠价格折扣很容易在数日内被平滑切流。">
        <circle cx="353" cy="124" r="10" fill="#1C1C1A" stroke="#F0EFEB" stroke-width="1.4"/><circle cx="353" cy="124" r="3" fill="#F0EFEB"/>
        <text x="353" y="146" text-anchor="middle" fill="#F0EFEB" font-size="9.5" font-weight="700">自建网关</text>
      </g>
      <g class="lc-item" data-info-title="供应商 A · 缓存与协议绑定" data-info-body="用上下文缓存、工具链权限与年度阶梯保底协议绑定工作流，才能把留存做稳。">
        ${threadA}<circle cx="428" cy="74" r="4" fill="#F0EFEB"/>
        <text x="428" y="54" text-anchor="end" fill="#F0EFEB" font-size="10" font-weight="700">供应商 A</text>
        <text x="428" y="65" text-anchor="end" fill="#9E9C94" font-size="8.6">缓存 + 年度保底</text>
      </g>
      <g class="lc-item" data-info-title="供应商 B · 低价无感切流" data-info-body="缺乏工作流绑定时，一旦别家降价或限流，网关数日内即可把主力流量切走。" data-hero="1">
        ${threadB}<circle cx="428" cy="178" r="4.2" fill="#1C1C1A" stroke="#F5572F" stroke-width="1.8"/>
        <text x="428" y="199" text-anchor="end" fill="#F5572F" font-size="10" font-weight="700">供应商 B</text>
        <text x="428" y="210" text-anchor="end" fill="#9E9C94" font-size="8.6">数日内低价切流</text>
      </g>`;
    return `<svg class="viz-svg" viewBox="0 0 460 254">${bridges}${wfSvg}${gwSvg}</svg>`;
  }

  function buildB5Svg() {
    const pts = [
      { name: "谐波减速器龙头", x: 102, y: 44, r: 4.5, hollow: true, col: "#9B9991", lx: 112, ly: 43, anchor: "start", note: "图 017：核心壁垒在薄壁柔轮钢材疲劳寿命与热处理，研发极少用云端 GPU，系统自动降权。" },
      { name: "精密丝杠制造", x: 146, y: 78, r: 3.8, hollow: true, col: "#7A7972", lx: 156, ly: 81, anchor: "start", note: "高精度加工与设备良率驱动，硬件毛利高但几乎不产生持续云训练开销。" },
      { name: "关联方互采冲量单", x: 96, y: 168, r: 4.2, hollow: true, col: "#76756E", dashed: true, lx: 106, ly: 171, anchor: "start", note: "图 113：核对终端开机日志与分期回款，筛除共同投资方互采与压货，仅配弹性资源。" },
      { name: "通用产线集成商", x: 196, y: 144, r: 3.8, col: "#7F7E77", lx: 196, ly: 132, anchor: "middle", note: "偏传统系统集成与单项目交付，算力复购弹性有限。" },
      { name: "灵巧手空载演示", x: 274, y: 164, r: 4.2, col: "#9E9C94", lx: 274, ly: 181, anchor: "middle", note: "图 035：空载比划顺畅不代表产线可用，需重点核查受载温升、磨损与连续作业时长。" },
      { name: "纯视觉演示团队", x: 344, y: 140, r: 4.5, col: "#C8C6BC", lx: 344, ly: 127, anchor: "middle", note: "图 073：画面逼真不等于物理准确，需核验算力是花在演示观感还是降真机碰撞率。" },
      { name: "物理仿真数据引擎", x: 356, y: 74, r: 5.2, col: "#F5572F", hero: true, lx: 344, ly: 77, anchor: "end", note: "S 级优先：持续高密度物理仿真与合成接触数据生产，稳定消耗多机 GPU 集群。" },
      { name: "具身基座大模型", x: 410, y: 42, r: 6.4, col: "#F5572F", hero: true, halo: true, lx: 398, ly: 45, anchor: "end", note: "S 级核心目标：VLA 与真机闭环训练团队，随模型参数与实测规模持续扩容主力卡池。" }
    ];
    const floorY = 212;
    const xTicks = [70, 120, 170, 220, 270, 320, 370, 420].map((tx) => `<line x1="${tx}" y1="${floorY}" x2="${tx}" y2="${floorY + 4}" stroke="#3F3E38" stroke-width="0.8"/>`).join("");
    const frame = `
      <line x1="40" y1="20" x2="40" y2="${floorY}" stroke="#3F3E38" stroke-width="0.85"/>
      <line x1="40" y1="${floorY}" x2="446" y2="${floorY}" stroke="#3F3E38" stroke-width="0.85"/>
      ${xTicks}
      <line x1="238" y1="20" x2="238" y2="${floorY}" stroke="#2D2C27" stroke-width="0.8" stroke-dasharray="3 3"/>
      <line x1="40" y1="114" x2="446" y2="114" stroke="#2D2C27" stroke-width="0.8" stroke-dasharray="3 3"/>
      <text x="48" y="29" fill="#5D5C56" font-size="8.5" class="mono">高硬件毛利 · 低云消耗（自动降权）</text>
      <text x="442" y="29" text-anchor="end" fill="#F5572F" font-size="8.5" font-weight="700" class="mono">S 级优先 · 高仿真训练消耗</text>
      <text x="48" y="205" fill="#5D5C56" font-size="8.5" class="mono">低壁垒 · 严防互采水分</text>
      <text x="442" y="205" text-anchor="end" fill="#5D5C56" font-size="8.5" class="mono">核验真机碰撞与温升</text>
      <text x="15" y="116" fill="#7D7C75" font-size="9.5" transform="rotate(-90 15 116)" text-anchor="middle">硬件与商业壁垒 ↑</text>
      <text x="243" y="236" fill="#7D7C75" font-size="9.5" text-anchor="middle">真实云端 GPU 训练与仿真消耗 →</text>`;
    const dotsSvg = pts.map((p, i) => `
      <g class="lc-item" data-info-title="${p.name}" data-info-body="${p.note}" data-hero="${p.hero ? "1" : "0"}">
        <line class="lc-draw" style="animation-delay:${i * 45}ms" pathLength="1" x1="${p.x}" y1="${p.y + p.r + 1}" x2="${p.x}" y2="${floorY}" stroke="${p.hero ? "rgba(245,87,47,0.48)" : "#3C3B36"}" stroke-width="${p.hero ? "1" : "0.75"}" ${p.dashed ? 'stroke-dasharray="2 2"' : ""}/>
        <circle cx="${p.x}" cy="${floorY}" r="1.6" fill="${p.hero ? "#F5572F" : "#55544E"}"/>
        ${p.halo ? `<circle class="lc-fade" style="animation-delay:420ms" cx="${p.x}" cy="${p.y}" r="12" fill="none" stroke="rgba(245,87,47,0.35)" stroke-width="0.9"/>` : ""}
        <circle class="lc-pop" style="animation-delay:${90 + i * 50}ms" cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${p.hollow ? "#1C1C1A" : p.col}" stroke="${p.col}" stroke-width="${p.hollow ? "1.6" : "0"}"/>
        <text x="${p.lx}" y="${p.ly}" text-anchor="${p.anchor}" fill="${p.hero ? "#F0EFEB" : "#B8B6AE"}" font-size="${p.hero ? "10.2" : "9.4"}" font-weight="${p.hero ? "700" : "500"}">${p.name}</text>
      </g>`).join("");
    return `<svg class="viz-svg" viewBox="0 0 460 246">${frame}${dotsSvg}</svg>`;
  }

  function buildB6Svg(filterMode = "all") {
    const peakX = 156, peakY = 82, endX = 368, baseY = 204;
    const upTargets = [30, 44, 54, 64, 73];
    const upPaths = upTargets.map((ty, i) => {
      const isTop = i === 0;
      const c1x = peakX + 58 + rnd(i + 1, 7) * 32;
      const c1y = peakY - (peakY - ty) * (0.35 + rnd(i + 2, 11) * 0.25);
      const c2x = peakX + 130 + rnd(i + 3, 13) * 30;
      const c2y = ty + (peakY - ty) * 0.14;
      const dim = filterMode === "down" ? 0.1 : 1;
      return `
        <g class="lc-item" data-group="up" style="opacity:${dim}" data-info-title="提升路径 #${i + 1} / 5" data-info-body="仅 5 条路径（22%）在突破历史最佳节点后继续获得有效增益，高度依赖高质量研究方向假设。" data-hero="${isTop ? "1" : "0"}">
          <path class="lc-draw rsi-track" data-outcome="up" style="animation-delay:${200 + i * 50}ms" pathLength="1" d="M ${peakX} ${peakY} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX} ${ty}" fill="none" stroke="${isTop ? "#F5572F" : "#DCDAD2"}" stroke-width="${isTop ? "2.1" : "1.15"}" opacity="${isTop ? "1" : "0.72"}"/>
          ${isTop ? `<circle class="lc-fade" style="animation-delay:600ms" cx="${endX}" cy="${ty}" r="7" fill="none" stroke="rgba(245,87,47,0.4)" stroke-width="0.9"/>` : ""}
          <circle class="lc-pop" style="animation-delay:${480 + i * 35}ms" cx="${endX}" cy="${ty}" r="${isTop ? "3.4" : "2.2"}" fill="${isTop ? "#F5572F" : "#F0EFEB"}"/>
        </g>`;
    }).join("");
    const downPaths = Array.from({ length: 18 }, (_, i) => {
      const ty = 98 + (i / 17) * 96 + (rnd(i + 10, 5) - 0.5) * 4;
      const c1x = peakX + 46 + rnd(i + 11, 3) * 48;
      const c1y = peakY + (ty - peakY) * (0.22 + rnd(i + 17, 7) * 0.35);
      const c2x = peakX + 122 + rnd(i + 23, 9) * 44;
      const c2y = ty - (ty - peakY) * (0.08 + rnd(i + 29, 13) * 0.16);
      const dim = filterMode === "up" ? 0.1 : 1;
      const op = (0.34 + rnd(i + 5, 19) * 0.28).toFixed(2);
      return `
        <g class="lc-item" data-group="down" style="opacity:${dim}" data-info-title="退化路径 #${i + 1} / 18（占比 78%）" data-info-body="23 条继续探索路径中有 18 条越改越差：AI 跑实验与写代码很快，但选研究方向与判断何时止损仍需人主导。">
          <path class="lc-draw rsi-track" data-outcome="down" style="animation-delay:${240 + i * 24}ms" pathLength="1" d="M ${peakX} ${peakY} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX} ${ty.toFixed(1)}" fill="none" stroke="#85837C" stroke-width="0.88" opacity="${op}"/>
          <circle class="lc-pop" style="animation-delay:${520 + i * 16}ms" cx="${endX}" cy="${ty.toFixed(1)}" r="1.8" fill="#1C1C1A" stroke="#85837C" stroke-width="0.9"/>
        </g>`;
    }).join("");
    const preBeads = [[36, 182], [62, 162], [86, 138], [110, 120], [134, 98]].map(([px, py], i) => `<circle class="lc-pop" style="animation-delay:${i * 35}ms" cx="${px}" cy="${py}" r="2" fill="#8F8E88"/>`).join("");
    const axis = `
      <line x1="34" y1="${baseY}" x2="374" y2="${baseY}" stroke="#383732" stroke-width="0.85"/>
      <line x1="34" y1="22" x2="34" y2="${baseY}" stroke="#383732" stroke-width="0.85"/>
      <line x1="34" y1="${peakY}" x2="374" y2="${peakY}" stroke="#3A3933" stroke-width="0.8" stroke-dasharray="2 3"/>
      <line x1="${peakX}" y1="22" x2="${peakX}" y2="${baseY}" stroke="#6B6A64" stroke-width="0.85" stroke-dasharray="3 3"/>
      <text x="${peakX}" y="15" text-anchor="middle" fill="#C8C6BC" font-size="9" font-weight="700" class="mono">PEAK · 历史最佳结果节点</text>
      <text x="36" y="218" fill="#6F6E68" font-size="8.5" class="mono">Iter 01</text>
      <text x="${peakX}" y="218" text-anchor="middle" fill="#B4B2A9" font-size="8.5" class="mono">Peak</text>
      <text x="262" y="218" text-anchor="middle" fill="#6F6E68" font-size="8.5" class="mono">+15 轮</text>
      <text x="${endX}" y="218" text-anchor="end" fill="#6F6E68" font-size="8.5" class="mono">终局</text>
      <text x="14" y="114" fill="#7D7C75" font-size="9" transform="rotate(-90 14 114)" text-anchor="middle">基准评测得分 ↑</text>
      <path class="lc-draw" pathLength="1" d="M 36 182 Q 92 128 ${peakX} ${peakY}" fill="none" stroke="#F0EFEB" stroke-width="2.1"/>
      ${preBeads}
      <circle cx="${peakX}" cy="${peakY}" r="4.5" fill="#1C1C1A" stroke="#F0EFEB" stroke-width="1.8"/>
      <path d="M 378 30 L 383 30 L 383 74 L 378 74" fill="none" stroke="#F5572F" stroke-width="1"/>
      <text class="rsi-up-cnt mono" x="389" y="50" fill="#F5572F" font-size="11.5" font-weight="800">5 条提升</text>
      <text x="389" y="64" fill="#9E9C94" font-size="9" class="mono">22% · 继续优化</text>
      <path d="M 378 98 L 383 98 L 383 194 L 378 194" fill="none" stroke="#6E6D66" stroke-width="1"/>
      <text class="rsi-dn-cnt mono" x="389" y="144" fill="#D6D4CC" font-size="11.5" font-weight="800">18 条退化</text>
      <text x="389" y="158" fill="#85837C" font-size="9" class="mono">78% · 越改越差</text>`;
    return `<svg class="viz-svg" viewBox="0 0 460 232">${axis}${downPaths}${upPaths}<g class="rsi-race-layer"></g></svg>`;
  }

  const THESIS_VIZ = {
    b1: { title: "训练数据成交价横跨 4 个数量级，壁垒集中在 $200 以上的专家与环境层", sub: '对数刻度 · <span class="u-ink">○</span> 区间下限 · <span class="u-ink">●</span> 区间上限 · <span class="u-hero">橙色</span> = 最高壁垒层级', defaultReadout: "<strong>关键结论</strong>海外年外采约 55–80 亿美元，国内流向外部的高阶预算仅约 10–20 亿元，存在明显估值倒挂；悬停任意一行看定价逻辑。", source: "LOG RANGE LADDER · PUBLIC DEALS 2026", build: () => buildB1Svg() },
    b2: { title: "五层物理与 AI4S 数据中，真正稀缺集中在算力无法压缩的底层三层", sub: '点数代表公开可得供给密度 · L4 每点 = 2% 实验（<span class="u-ink">○</span> 未公开失败 · <span class="u-ink">●</span> 已发表）· <span class="u-hero">橙点</span> = 不出域共建', defaultReadout: "<strong>关键结论</strong>表层视频随硬件降价迅速普及；真实壁垒在因果干预、97% 未发表失败实验与专家判读。悬停各层看获取方式。", source: "UNIT DENSITY MATRIX · 1,100+ BIOTECH AUDIT", build: () => buildB2Svg() },
    b3: { title: "逐条核对 2,047 个 Agent 招标后，真正买具体业务产出的占 39.6%", sub: '1 刻度 = 1%（共 100 刻度）· <span class="u-hero">橙色 40 刻度</span> = 业务应用（810 项）· 拖动下方滑块押注对比真相', defaultReadout: "<strong>关键结论</strong>旧四层分法常把高校实训与底层平台错计入应用；真正高复购需满足高频、跨网点复制与责任明确。", source: "100-TICK RADIAL DIAL · 2,047 PUBLIC TENDERS", hasGuess: true, build: () => buildB3Svg() },
    b4: { title: "85.4% 会计毛利之外压着 56.6% 全算力费用，且自建网关数日可切流", sub: '左：每格 = 5% 营收 · <span class="u-hero">橙色阶梯</span> = 全算力费用冲击 · 右：自建网关流量分发与切流风险', defaultReadout: "<strong>关键结论</strong>研发写代码与单测付费最稳，但必须用上下文缓存与年度阶梯保底绑定，防范统一网关低价切流。", source: "RUNG WATERFALL + THREADS · S-1 FILINGS 2026", build: () => buildB4Svg() },
    b5: { title: "硬件高毛利不等于高云消耗：按 135 幅图解规则自动筛选 S 级算力团队", sub: '每点向底轴垂落导轨线 · <span class="u-ink">○</span> 自动降权/限配 · <span class="u-ink">●</span> 核验观察 · <span class="u-hero">橙色</span> = S 级优先集群', defaultReadout: "<strong>关键结论</strong>精密减速器等高毛利零件厂极少用云端 GPU 训练，系统自动降权，把精力集中到物理仿真与基座团队。", source: "PLUMB-LINE SCATTER · 135 ROBOTICS PLATES", build: () => buildB5Svg() },
    b6: { title: "RSI 公开基准实测：高点后继续探索的 23 条路径里，有 18 条最终退化", sub: '1 条发丝线 = 1 条真实实验轨迹 · 点击「现场跑 20 轮」看 23 枚粒子实时分叉赛跑', defaultReadout: "<strong>关键结论</strong>AI 跑实验与改代码进步极快，但挑研究方向与判断何时停止仍靠人；适合在课题组与首轮按训练任务提前切入。", source: "23-TRAJECTORY FAN · EMPIRICAL BENCHMARK", filters: [{ k: "all", lbl: "全部 23" }, { k: "up", lbl: "提升 5" }, { k: "down", lbl: "退化 18" }], hasRunBtn: true, build: (m) => buildB6Svg(m) }
  };

  const BATTLE_ORDER = ["b1", "b2", "b3", "b4", "b5", "b6"];
  let curBattle = "b1";
  let curB6Filter = "all";
  let curB3Guess = 65;
  let rsiRaceRaf = 0;
  let scrollyLockUntil = 0;

  const scrollyStepsEl = document.getElementById("scrolly-steps");
  const scrollyStageEl = document.getElementById("scrolly-stage");

  function buildVizCardHtml(key, filterMode, guessVal, isInline = false) {
    const viz = THESIS_VIZ[key];
    if (!viz) return "";
    const filterHtml = viz.filters
      ? viz.filters.map((f) => `<button type="button" class="viz-chip mono ${filterMode === f.k ? "is-on" : ""}" data-viz-filter="${f.k}">${f.lbl}</button>`).join("")
        + (viz.hasRunBtn ? `<button type="button" class="b6-run-btn viz-chip is-hero mono">▶ 现场跑 20 轮</button>` : "")
      : "";
    const guessHtml = viz.hasGuess
      ? `<div class="viz-interact-bar">
           <span>猜猜真正买业务应用的占比：</span>
           <div style="display:flex;align-items:center;gap:8px">
             <input class="b3-guess-slider" type="range" min="10" max="90" value="${guessVal}" />
             <span class="b3-guess-val viz-guess-val mono">${guessVal}%</span>
             <button class="b3-guess-check viz-chip is-hero mono" type="button">对比真相</button>
           </div>
         </div>`
      : "";
    return `
      <div class="battle-viz-col">
        <div>
          <div class="viz-head">
            <h4>${viz.title}</h4>
            <div class="viz-controls"><button class="viz-replay viz-chip mono" type="button" title="重播图表动效">↻</button></div>
          </div>
          <p class="viz-sub">${viz.sub}</p>
          ${filterHtml ? `<div class="viz-filter-row">${filterHtml}</div>` : ""}
          ${guessHtml}
        </div>
        <div class="viz-stage">${viz.build(filterMode)}</div>
        <div>
          <div class="viz-readout">${viz.defaultReadout}</div>
          <div class="viz-source mono"><span>${viz.source}</span><span>${isInline ? "TAP TO INSPECT" : "DRAG DIAL OR SCROLL"}</span></div>
        </div>
      </div>`;
  }

  /* Live 23-Particle Animated RSI Race along real SVG Bezier curves! */
  function launchRsiParticleRace(targetHost) {
    cancelAnimationFrame(rsiRaceRaf);
    const host =
      targetHost ||
      (innerWidth <= 1024 ? document.querySelector('[data-inline-viz="b6"]') : scrollyStageEl);
    const svg = host?.querySelector(".viz-svg");
    const layer = svg?.querySelector(".rsi-race-layer");
    const paths = [...(svg?.querySelectorAll("path.rsi-track") || [])];
    const upLbl = svg?.querySelector(".rsi-up-cnt");
    const dnLbl = svg?.querySelector(".rsi-dn-cnt");
    const rd = host?.querySelector(".viz-readout");
    if (!layer || !paths.length) return;

    layer.innerHTML = "";
    const NS = "http://www.w3.org/2000/svg";
    const racers = paths.map((p, i) => {
      const len = p.getTotalLength();
      const isUp = p.dataset.outcome === "up";
      const isBest = isUp && i === paths.length - 5;
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("r", isBest ? "4.6" : isUp ? "3.2" : "2.4");
      dot.setAttribute("fill", isBest ? "#F5572F" : isUp ? "#F0EFEB" : "#9E9C94");
      dot.setAttribute("stroke", isBest ? "#fff" : "#141413");
      dot.setAttribute("stroke-width", isBest ? "1.2" : "0.6");
      layer.appendChild(dot);
      return { p, len, dot, isUp, speed: 0.85 + rnd(i + 3, 17) * 0.3, done: false };
    });

    const t0 = performance.now();
    const duration = 2000;
    let finishedUp = 0, finishedDn = 0;

    function frame(now) {
      const elapsed = (now - t0) / duration;
      let anyRunning = false;
      racers.forEach((r) => {
        const prog = Math.min(1, elapsed * r.speed);
        const eased = 1 - Math.pow(1 - prog, 2.4);
        const pt = r.p.getPointAtLength(eased * r.len);
        r.dot.setAttribute("cx", pt.x.toFixed(1));
        r.dot.setAttribute("cy", pt.y.toFixed(1));
        if (prog < 1) anyRunning = true;
        else if (!r.done) {
          r.done = true;
          if (r.isUp) finishedUp++;
          else finishedDn++;
        }
      });
      if (upLbl) upLbl.textContent = `${finishedUp} 条提升`;
      if (dnLbl) dnLbl.textContent = `${finishedDn} 条退化`;
      if (anyRunning) {
        rsiRaceRaf = requestAnimationFrame(frame);
      } else {
        playTick("chime");
        if (rd) {
          rd.innerHTML = `<strong class="r-accent">23 条粒子轨迹赛跑结束</strong>仅 5 条继续走高，18 条（78%）越改越差——AI 跑实验很快，但选研究方向和判断何时止损仍靠人。`;
        }
      }
    }
    rsiRaceRaf = requestAnimationFrame(frame);
  }

  function bindVizCardInteractions(containerEl, key, rerenderFn) {
    const viz = THESIS_VIZ[key];
    if (!containerEl || !viz) return;
    const svg = containerEl.querySelector(".viz-svg");
    const readoutEl = containerEl.querySelector(".viz-readout");
    const items = [...containerEl.querySelectorAll(".viz-svg .lc-item")];
    const b3Val = containerEl.querySelector(".b3-c-val");
    const b3Lbl = containerEl.querySelector(".b3-c-lbl");

    items.forEach((g) => {
      const inspectItem = () => {
        svg?.classList.add("has-focus");
        items.forEach((x) => x.classList.toggle("is-hl", x === g));
        const t = g.dataset.infoTitle, b = g.dataset.infoBody, isHero = g.dataset.hero === "1";
        if (readoutEl && t && b) readoutEl.innerHTML = `<strong class="${isHero ? "r-accent" : ""}">${t}</strong>${b}`;
        if (b3Val && g.dataset.centerVal) {
          b3Val.textContent = g.dataset.centerVal;
          b3Val.setAttribute("fill", isHero ? "#F5572F" : "#F0EFEB");
          if (b3Lbl) b3Lbl.textContent = g.dataset.centerLbl || "";
        }
      };
      g.addEventListener("mouseenter", inspectItem);
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        playTick("click");
        inspectItem();
      });
    });

    svg?.addEventListener("mouseleave", () => {
      svg.classList.remove("has-focus");
      items.forEach((x) => x.classList.remove("is-hl"));
      if (readoutEl) readoutEl.innerHTML = viz.defaultReadout;
      if (b3Val) {
        b3Val.textContent = "2,047";
        b3Val.setAttribute("fill", "#F0EFEB");
        if (b3Lbl) b3Lbl.textContent = "公开招标样本";
      }
    });

    containerEl.querySelector(".viz-replay")?.addEventListener("click", (e) => {
      e.stopPropagation();
      playTick("click");
      rerenderFn();
    });

    containerEl.querySelectorAll("[data-viz-filter]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        playTick("click");
        curB6Filter = btn.dataset.vizFilter;
        rerenderFn();
      });
    });

    containerEl.querySelector(".b6-run-btn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      playTick("toggle");
      if (curB6Filter !== "all") {
        curB6Filter = "all";
        rerenderFn();
      }
      launchRsiParticleRace(containerEl);
    });

    const guessSlider = containerEl.querySelector(".b3-guess-slider");
    const guessValEl = containerEl.querySelector(".b3-guess-val");
    const guessBtn = containerEl.querySelector(".b3-guess-check");
    guessSlider?.addEventListener("input", (e) => {
      curB3Guess = Number(e.target.value);
      if (guessValEl) guessValEl.textContent = `${curB3Guess}%`;
    });
    guessBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      playTick("toggle");
      const diff = +(curB3Guess - 39.6).toFixed(1);
      const absDiff = Math.abs(diff);
      const msg =
        absDiff <= 5
          ? `<strong class="r-accent">直觉很准（猜 ${curB3Guess}% vs 真实 39.6%）</strong>误差不到 5 个百分点——你大概也在一线核对过真实招标公告。`
          : diff > 0
          ? `<strong class="r-accent">高估了 ${absDiff} 个百分点（猜 ${curB3Guess}% vs 真实 39.6%）</strong>行业里常把高校实训室（15.2%）和底层平台（23.6%）也算进了应用。`
          : `<strong class="r-accent">比真实略保守（猜 ${curB3Guess}% vs 真实 39.6%）</strong>真正买业务产出的约占四成（810 项），集中于高频、可跨网点复制的场景。`;
      if (readoutEl) readoutEl.innerHTML = msg;
      const needleHost = svg?.querySelector(".b3-guess-needle");
      if (needleHost) {
        const deg = -90 + curB3Guess * 3.6;
        const [x1, y1] = pol(230, 114, 48, deg);
        const [x2, y2] = pol(230, 114, 86, deg);
        needleHost.innerHTML = `
          <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#fff" stroke-width="1.6" stroke-dasharray="3 2"/>
          <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.5" fill="#fff" stroke="#F5572F" stroke-width="1.6"/>
        `;
      }
      const appArc = items[0];
      if (svg && appArc) {
        svg.classList.add("has-focus");
        items.forEach((x) => x.classList.toggle("is-hl", x === appArc));
        if (b3Val) { b3Val.textContent = "39.6%"; b3Val.setAttribute("fill", "#F5572F"); }
        if (b3Lbl) b3Lbl.textContent = `你的猜测 ${curB3Guess}%`;
      }
    });
  }

  function renderInlineMobileViz(slotEl, key) {
    if (!slotEl || !THESIS_VIZ[key]) return;
    slotEl.innerHTML = buildVizCardHtml(key, key === "b6" ? curB6Filter : "all", curB3Guess, true);
    bindVizCardInteractions(slotEl, key, () => renderInlineMobileViz(slotEl, key));
  }

  function renderScrollySteps() {
    if (!scrollyStepsEl) return;
    const lang = getLang();
    scrollyStepsEl.innerHTML = BATTLE_ORDER.map((key) => {
      const item = D.battles[key];
      const bodyHtml = (lang === "zh" ? item.bodyZh : item.bodyEn)
        .split(/\n\n+/)
        .map((p) => `<p>${p}</p>`)
        .join("");
      return `
        <article class="scrolly-step ${key === curBattle ? "is-active" : ""}" data-step-key="${key}" id="thesis-${key}">
          <span class="scrolly-step-meta mono">${lang === "zh" ? item.metaZh : item.metaEn}</span>
          <h3>${lang === "zh" ? item.titleZh : item.titleEn}</h3>
          <div class="mobile-inline-viz" data-inline-viz="${key}"></div>
          <div class="scrolly-step-body">${bodyHtml}</div>
          <div class="scrolly-res">${item.resultZh}</div>
        </article>`;
    }).join("");

    scrollyStepsEl.querySelectorAll(".mobile-inline-viz[data-inline-viz]").forEach((slot) => {
      const key = slot.dataset.inlineViz;
      renderInlineMobileViz(slot, key);
      slot.addEventListener("click", (e) => e.stopPropagation());
    });

    scrollyStepsEl.querySelectorAll(".scrolly-step").forEach((el) => {
      el.addEventListener("click", () => {
        if (innerWidth <= 1024) return;
        const key = el.dataset.stepKey;
        if (!key) return;
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        if (curBattle !== key) {
          curBattle = key;
          curB6Filter = "all";
          syncScrollyActiveClass();
          renderBattle(true);
        }
      });
    });
  }

  function syncScrollyActiveClass() {
    scrollyStepsEl?.querySelectorAll(".scrolly-step").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.stepKey === curBattle);
    });
  }

  function renderBattle(withStepTick = false) {
    cancelAnimationFrame(rsiRaceRaf);
    const viz = THESIS_VIZ[curBattle];
    if (!viz || !scrollyStageEl) return;
    if (withStepTick) playTick("step");
    const idx = BATTLE_ORDER.indexOf(curBattle);
    const activeNotch = idx * 6;
    const notchesHtml = Array.from({ length: 31 }, (_, i) => {
      const isStop = i % 6 === 0;
      const isAct = i === activeNotch;
      return `<i class="scrub-notch ${isStop ? "is-stop" : ""} ${isAct ? "is-active" : ""}"></i>`;
    }).join("");
    const pillsHtml = BATTLE_ORDER.map((k, i) =>
      `<button type="button" class="stage-pill mono ${k === curBattle ? "is-on" : ""}" data-jump-key="${k}">0${i + 1}</button>`
    ).join("");
    scrollyStageEl.innerHTML = `
      <div class="scrub-bar">
        <div class="stage-pills" role="tablist" aria-label="六篇专题快速跳转">${pillsHtml}</div>
        <div id="scrub-track" class="scrub-track" title="左右拖动拨盘快速切换 01–06">${notchesHtml}</div>
      </div>
      ${buildVizCardHtml(curBattle, curB6Filter, curB3Guess, false)}`;

    /* Tactile Drag-to-Scrub Notched Dial Bar (Desktop) */
    const scrubTrack = scrollyStageEl.querySelector("#scrub-track");
    if (scrubTrack) {
      let scrubbing = false;
      const pickAtClientX = (cx) => {
        const r = scrubTrack.getBoundingClientRect();
        const frac = Math.max(0, Math.min(0.999, (cx - r.left) / r.width));
        const key = BATTLE_ORDER[Math.floor(frac * BATTLE_ORDER.length)];
        if (key && key !== curBattle) {
          curBattle = key;
          curB6Filter = "all";
          syncScrollyActiveClass();
          renderBattle(true);
          document.getElementById(`thesis-${key}`)?.scrollIntoView({ behavior: "auto", block: "center" });
        }
      };
      scrubTrack.addEventListener("pointerdown", (e) => {
        scrubbing = true;
        scrubTrack.setPointerCapture?.(e.pointerId);
        pickAtClientX(e.clientX);
      });
      scrubTrack.addEventListener("pointermove", (e) => {
        if (scrubbing) pickAtClientX(e.clientX);
      });
      scrubTrack.addEventListener("pointerup", () => { scrubbing = false; });
      scrubTrack.addEventListener("pointercancel", () => { scrubbing = false; });
    }
    scrollyStageEl.querySelectorAll(".stage-pill[data-jump-key]").forEach((pill) => {
      pill.addEventListener("click", () => jumpToThesis(pill.dataset.jumpKey));
    });

    bindVizCardInteractions(scrollyStageEl, curBattle, () => renderBattle(false));
  }

  updateScrollyFromViewport = () => {
    if (!scrollyStepsEl || innerWidth <= 1024) return;
    if (performance.now() < scrollyLockUntil) return;
    const sec = document.getElementById("battles");
    if (sec) {
      const sr = sec.getBoundingClientRect();
      if (sr.bottom < 0 || sr.top > innerHeight) return;
    }
    const steps = [...scrollyStepsEl.querySelectorAll(".scrolly-step")];
    if (!steps.length) return;
    const targetY = innerHeight * 0.42;
    let bestKey = curBattle, bestDist = Infinity;
    steps.forEach((step) => {
      const r = step.getBoundingClientRect();
      const mid = r.top + Math.min(r.height * 0.35, 130);
      const dist = Math.abs(mid - targetY);
      if (dist < bestDist) { bestDist = dist; bestKey = step.dataset.stepKey; }
    });
    if (bestKey && bestKey !== curBattle) {
      curBattle = bestKey;
      curB6Filter = "all";
      syncScrollyActiveClass();
      renderBattle(true);
    }
  };

  function jumpToThesis(key) {
    if (!THESIS_VIZ[key]) return;
    scrollyLockUntil = performance.now() + 750;
    curBattle = key;
    curB6Filter = "all";
    syncScrollyActiveClass();
    renderBattle(false);
    document.getElementById(`thesis-${key}`)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  }

  /* =========================================================================
     6. STUDIO 02: HABITS LEDGER + ORBITAL SVG + 3-7-9 CONTROL LAB
     ========================================================================= */
  let curPetal = "fast";
  let curMindMode = "orbit";
  let activeDisc = "psych";
  const tried379 = new Set();
  let last379 = null;

  const readout = document.getElementById("reflection-readout");
  const mindCanvas = document.getElementById("mind-canvas");
  const petalCards = [...document.querySelectorAll(".petal-card[data-petal]")];
  const mindTabs = [...document.querySelectorAll(".mind-tab[data-mind]")];

  const PETAL_META = {
    fast:     { num: "01", disc: "psych", mix: [4, 4, 3], notes: ["问清谁用", "问清谁付钱", "快速搭原型"] },
    truth:    { num: "02", disc: "acct",  mix: [4, 5, 3], notes: ["3-7-9对照", "查日志/账本", "50轮盲测"] },
    transfer: { num: "03", disc: "psych", mix: [5, 5, 5], notes: ["一屏降阻力", "查关联交易", "写库写页面"] },
    sixty:    { num: "04", disc: "code",  mix: [3, 3, 5], notes: ["诚实不硬撑", "抓核心逻辑", "先出原型"] },
    reflect:  { num: "05", disc: "code",  mix: [4, 3, 5], notes: ["留松弛节奏", "拆清分工", "7道检查脚本"] }
  };

  function buildOrbitSvg(focusDisc) {
    const cx = 210, cy = 158;
    const anchors = [
      { id: "psych", x: 210, y: 40,  lbl: "心理学", sub: "理解人的使用阻力", lx: 210, ly: 8,   anchor: "middle" },
      { id: "acct",  x: 102, y: 222, lbl: "会计学", sub: "算清成本、毛利与回款", lx: 96,  ly: 252, anchor: "middle" },
      { id: "code",  x: 318, y: 222, lbl: "写代码", sub: "自己搭库做小工具", lx: 324, ly: 252, anchor: "middle" }
    ];
    const items = [
      { name: "一屏降阻力", x: 258, y: 112, discs: ["psych", "code"] },
      { name: "《灶神 1.0》", x: 298, y: 146, discs: ["psych", "code"] },
      { name: "「缓一下」", x: 256, y: 80,  discs: ["psych", "code"] },
      { name: "3-7-9 对照", x: 158, y: 106, discs: ["psych", "acct"] },
      { name: "50 轮盲测",  x: 122, y: 146, discs: ["psych", "acct"] },
      { name: "关联交易核查", x: 144, y: 176, discs: ["acct"] },
      { name: "7 道检查脚本", x: 210, y: 214, discs: ["acct", "code"] },
      { name: "权限与排期", x: 248, y: 236, discs: ["acct", "code"] },
      { name: "18 格看板",  x: 280, y: 186, discs: ["acct", "code"] }
    ];
    const ticks = Array.from({ length: 36 }, (_, i) => {
      const [x1, y1] = pol(cx, cy, 118, i * 10);
      const [x2, y2] = pol(cx, cy, i % 3 === 0 ? 124 : 121, i * 10);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#D4D2C9" stroke-width="0.8"/>`;
    }).join("");
    const anchorMap = Object.fromEntries(anchors.map((a) => [a.id, a]));
    const threads = items.map((it) => {
      const lit = !focusDisc || it.discs.includes(focusDisc);
      const paths = it.discs.map((did) => {
        const a = anchorMap[did];
        const mx = (it.x + a.x) / 2 + (cx - it.x) * 0.12;
        const my = (it.y + a.y) / 2 + (cy - it.y) * 0.12;
        return `<path class="orbit-thread ${lit ? "is-lit" : ""}" d="M ${a.x} ${a.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${it.x} ${it.y}" fill="none" stroke="${lit && did === focusDisc ? "#D94A27" : "#C4C2B9"}" stroke-width="${lit && did === focusDisc ? "1.15" : "0.75"}"/>`;
      }).join("");
      const isRight = it.x >= cx;
      return `${paths}<line class="orbit-thread ${lit ? "is-lit" : ""}" x1="${it.x}" y1="${it.y}" x2="${cx}" y2="${cy}" stroke="#DFDDD5" stroke-width="0.6" stroke-dasharray="2 2"/>
        <g class="orbit-thread ${lit ? "is-lit" : ""}">
          <circle cx="${it.x}" cy="${it.y}" r="${lit ? "3.2" : "2.4"}" fill="${lit ? "#141413" : "#B4B2A9"}"/>
          <text x="${it.x + (isRight ? 7 : -7)}" y="${it.y + 3}" text-anchor="${isRight ? "start" : "end"}" fill="${lit ? "#363632" : "#9E9C94"}" font-size="9.5" font-weight="${lit ? "650" : "500"}">${it.name}</text>
        </g>`;
    }).join("");
    const anchorsSvg = anchors.map((a) => {
      const isSel = a.id === focusDisc;
      return `
        <g class="orbit-anchor" data-disc="${a.id}">
          ${isSel ? `<circle cx="${a.x}" cy="${a.y}" r="14" fill="none" stroke="rgba(217,74,39,0.34)" stroke-width="1"/>` : ""}
          <circle cx="${a.x}" cy="${a.y}" r="${isSel ? "7" : "5.5"}" fill="${isSel ? "#D94A27" : "#141413"}" stroke="#F8F7F3" stroke-width="2"/>
          <text x="${a.lx}" y="${a.ly}" text-anchor="${a.anchor}" fill="${isSel ? "#D94A27" : "#141413"}" font-size="12.5" font-weight="800">${a.lbl}</text>
          <text x="${a.lx}" y="${a.ly + 14}" text-anchor="${a.anchor}" fill="#7A7972" font-size="9.6">${a.sub}</text>
        </g>`;
    }).join("");
    return `
      <svg class="orbit-svg ${focusDisc ? "has-disc" : ""}" viewBox="0 -10 420 304">
        <circle cx="${cx}" cy="${cy}" r="118" fill="none" stroke="#E2E0D8" stroke-width="0.8"/>
        <circle cx="${cx}" cy="${cy}" r="76" fill="none" stroke="#E5E3DC" stroke-width="0.75" stroke-dasharray="2 3"/>
        <circle cx="${cx}" cy="${cy}" r="36" fill="none" stroke="#EAE8E1" stroke-width="0.7"/>
        ${ticks}${threads}
        <circle cx="${cx}" cy="${cy}" r="5" fill="#F8F7F3" stroke="#D94A27" stroke-width="1.8"/>
        <text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="#8F8E88" font-size="8.8" font-weight="700" class="mono">串在一起用</text>
        ${anchorsSvg}
        <text x="210" y="284" text-anchor="middle" fill="#9B9991" font-size="8.8" class="mono">点击任意学科圆点聚焦对应实战产物</text>
      </svg>`;
  }

  function buildLab379() {
    const responses = {
      3: { prefix: "你报了「3」——三生万物，木火相生之象。", body: '近期事业<span class="same-span">表面顺遂实则暗藏变数，会有关键贵人出现，但切忌操之过急、多听内心直觉</span>，年底前可见分晓。' },
      7: { prefix: "你报了「7」——七星定局，转折起势之兆。", body: '近期事业<span class="same-span">表面顺遂实则暗藏变数，会有关键贵人出现，但切忌操之过急、多听内心直觉</span>，年底前可见分晓。' },
      9: { prefix: "你报了「9」——九九归一，阳极生变之数。", body: '近期事业<span class="same-span">表面顺遂实则暗藏变数，会有关键贵人出现，但切忌操之过急、多听内心直觉</span>，年底前可见分晓。' }
    };
    const nTried = tried379.size;
    const verdict =
      nTried === 0 ? "点上面任意一个数字，看看「两头堵的话」怎么回应你"
      : nTried === 1 ? `已试 ${nTried}/3 组 · 再换一个数字点一次，对比两句结论有什么区别`
      : `已试 ${nTried}/3 组对照 · 核心结论重合度 96% → 判定：两头堵，不可信`;
    const outHtml = last379
      ? `<small class="mono">模拟「算命 / 空泛研报」输出 · 输入数字 = ${last379}</small>${responses[last379].prefix}<br/>${responses[last379].body}`
      : `<small class="mono">3-7-9 CONTROL TEST · 盲测对照实验</small>我平时测性格测试、算卦或空泛行业判断时，常故意把随机数字从 3 换成 7 再换成 9——如果换了输入对方照样能圆回来，这句话大概率就没信息量。`;
    return `
      <div class="lab379">
        <p class="lab379-intro">任选一个数字报给下面的「玄学/套话解签机」，连续换着点两个试试：</p>
        <div class="lab379-dials">
          ${[3, 7, 9].map((num) => `
            <button type="button" class="dial379 ${last379 === num ? "is-active" : ""}" data-num="${num}">
              <b class="mono">${num}</b>
              <span>${tried379.has(num) ? "已测对照组" : "点我报数"}</span>
            </button>`).join("")}
        </div>
        <div class="lab379-out">${outHtml}</div>
        <div class="lab379-meter"><span>对照进度：${nTried} / 3</span><strong>${verdict}</strong></div>
      </div>`;
  }

  function renderMindStage() {
    if (!mindCanvas) return;
    mindTabs.forEach((t) => t.classList.toggle("is-on", t.dataset.mind === curMindMode));
    if (curMindMode === "orbit") {
      mindCanvas.innerHTML = buildOrbitSvg(activeDisc);
      mindCanvas.querySelectorAll(".orbit-anchor[data-disc]").forEach((el) => {
        el.addEventListener("click", () => {
          playTick("click");
          activeDisc = activeDisc === el.dataset.disc ? "" : el.dataset.disc;
          renderMindStage();
        });
      });
    } else {
      mindCanvas.innerHTML = buildLab379();
      mindCanvas.querySelectorAll(".dial379[data-num]").forEach((btn) => {
        btn.addEventListener("click", () => {
          playTick("key");
          const n = Number(btn.dataset.num);
          tried379.add(n);
          last379 = n;
          renderMindStage();
        });
      });
    }
  }

  function renderPetal() {
    const p = D.petals[curPetal];
    const meta = PETAL_META[curPetal] || PETAL_META.fast;
    if (!p || !readout) return;
    const discNames = ["心理学", "会计学", "写代码"];
    const mixRows = meta.mix.map((score, idx) => `
      <div class="disc-mix-row">
        <span>${discNames[idx]}</span>
        <div class="disc-dots">${Array.from({ length: 5 }, (_, k) => `<i class="${k < score ? (score === 5 ? "on hero" : "on") : ""}"></i>`).join("")}</div>
        <small>${meta.notes[idx]}</small>
      </div>`).join("");
    readout.innerHTML = `
      <span class="ref-kicker mono">${meta.num} / WORKING HABIT &amp; REFLECTION</span>
      <h3>${getLang() === "zh" ? p.titleZh : p.titleEn}</h3>
      <p>${p.bodyZh}</p>
      <div class="disc-mix"><div class="disc-mix-head mono">这条习惯背后的三学科占比</div>${mixRows}</div>`;
    petalCards.forEach((b) => {
      const on = b.dataset.petal === curPetal;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    activeDisc = meta.disc;
    renderMindStage();
  }

  petalCards.forEach((b) => {
    const act = () => { curPetal = b.dataset.petal; renderPetal(); };
    b.addEventListener("click", () => { playTick("click"); act(); });
    b.addEventListener("mouseenter", act);
  });
  mindTabs.forEach((t) => t.addEventListener("click", () => {
    playTick("toggle");
    curMindMode = t.dataset.mind;
    renderMindStage();
  }));

  const rhythmFill = document.getElementById("rhythm-fill");
  const RHYTHM_SCALES = [0.06, 0.36, 0.68, 1];
  document.querySelectorAll("#rhythm-track .rhythm-step").forEach((st, idx) => {
    const fn = () => { if (rhythmFill) rhythmFill.style.transform = `scaleX(${RHYTHM_SCALES[idx] ?? 1})`; };
    st.addEventListener("mouseenter", fn);
    st.addEventListener("click", () => { playTick("step"); fn(); });
  });

  /* =========================================================================
     7. STUDIO 03: DARK SPOTLIGHT LEDGER + 6-STEP PIPELINE VIDEO SCRUBBER
     ========================================================================= */
  if (!reduceMotion && finePointer) {
    document.querySelectorAll(".repo-col").forEach((col) => {
      col.addEventListener("pointermove", (e) => {
        const r = col.getBoundingClientRect();
        col.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
        col.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
      });
    });
  }

  const wfSteps = [...document.querySelectorAll("#wf-steps-list li")];
  const pipeVideo = document.getElementById("pipeline-video");
  let wfIdx = 0;
  function setWfActive(idx) {
    wfIdx = Math.max(0, Math.min(wfSteps.length - 1, idx));
    wfSteps.forEach((el, i) => el.classList.toggle("is-active", i === wfIdx));
  }
  wfSteps.forEach((li, idx) => {
    li.addEventListener("click", () => {
      playTick("click");
      setWfActive(idx);
      if (pipeVideo && Number.isFinite(pipeVideo.duration) && pipeVideo.duration > 0) {
        pipeVideo.currentTime = (idx / wfSteps.length) * pipeVideo.duration + 0.15;
        pipeVideo.play().catch(() => {});
      }
    });
  });
  pipeVideo?.addEventListener("timeupdate", () => {
    if (!Number.isFinite(pipeVideo.duration) || pipeVideo.duration <= 0) return;
    const idx = Math.min(wfSteps.length - 1, Math.floor((pipeVideo.currentTime / pipeVideo.duration) * wfSteps.length));
    if (idx !== wfIdx) setWfActive(idx);
  });

  /* =========================================================================
     8. STUDIO 04: 135-PLATE LIVE 2.1× OPTICAL X-RAY LOUPE WORKBENCH
     ========================================================================= */
  const PLATE_ORDER = ["p001", "p017", "p035", "p073", "p113"];
  const PLATE_TIERS = {
    p001: { tier: "先定工位节拍与容错率", badge: "2.1× X-RAY · 控制闭环" },
    p017: { tier: "GPU 优先级：自动降权", badge: "2.1× X-RAY · 钢材寿命/降权" },
    p035: { tier: "S 级观察 · 核查受载温升", badge: "2.1× X-RAY · 核查受载温升" },
    p073: { tier: "S 级优先 · 核验真机碰撞率", badge: "2.1× X-RAY · 物理接触精度" },
    p113: { tier: "财务风控 · 核查开机与回款", badge: "2.1× X-RAY · 挤掉互采水分" }
  };
  let curPlateKey = "p017";

  const loupeStage = document.getElementById("loupe-stage");
  const loupeImg = document.getElementById("loupe-img");
  const loupeLens = document.getElementById("loupe-lens");
  const loupeBadge = document.getElementById("loupe-badge");
  const loupeNotes = document.getElementById("loupe-notes");

  function renderLoupePlate(key) {
    const p = D.plates[key];
    if (!p) return;
    curPlateKey = key;
    const meta = PLATE_TIERS[key] || PLATE_TIERS.p017;
    if (loupeImg) { loupeImg.src = p.img; loupeImg.alt = p.titleZh; }
    if (loupeLens) loupeLens.style.backgroundImage = `url("${p.img}")`;
    if (loupeBadge) loupeBadge.textContent = meta.badge;
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt("lp-num", p.num);
    setTxt("lp-tier", meta.tier);
    setTxt("lp-title", p.titleZh);
    setTxt("lp-myth", p.mythZh);
    setTxt("lp-truth", p.truthZh);
    setTxt("lp-biz", p.bizZh);
    document.querySelectorAll("#atlas-strip .atlas-thumb").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.plate === key);
    });
  }

  if (loupeStage && loupeImg && loupeLens) {
    const ZOOM = 2.1;
    const loupePrompt = loupeStage.querySelector(".loupe-prompt");
    let touchLoupeArmed = false;

    const positionLoupe = (clientX, clientY, isTouch) => {
      const sr = loupeStage.getBoundingClientRect();
      const ir = loupeImg.getBoundingClientRect();
      const half = loupeLens.offsetWidth / 2 || 96;
      const lx = Math.max(20, Math.min(sr.width - 20, clientX - sr.left));
      const rawLy = clientY - sr.top;
      const ly = isTouch ? Math.max(half * 0.6, rawLy - 72) : Math.max(20, Math.min(sr.height - 20, rawLy));
      const ix = clientX - ir.left;
      const iy = clientY - ir.top;
      loupeLens.style.left = `${lx.toFixed(1)}px`;
      loupeLens.style.top = `${ly.toFixed(1)}px`;
      loupeLens.style.backgroundSize = `${(ir.width * ZOOM).toFixed(1)}px ${(ir.height * ZOOM).toFixed(1)}px`;
      loupeLens.style.backgroundPosition = `${(half - ix * ZOOM).toFixed(1)}px ${(half - iy * ZOOM).toFixed(1)}px`;
    };

    if (!finePointer && loupePrompt) {
      loupePrompt.textContent = "🔍 点此开启 2.1× 触摸透视镜";
      loupePrompt.addEventListener("click", (e) => {
        e.stopPropagation();
        playTick("toggle");
        touchLoupeArmed = !touchLoupeArmed;
        loupeStage.classList.toggle("is-touch-loupe", touchLoupeArmed);
        loupePrompt.textContent = touchLoupeArmed ? "✓ 已开启 · 手指在图上拖动放大（再点关闭）" : "🔍 点此开启 2.1× 触摸透视镜";
        if (!touchLoupeArmed) loupeStage.classList.remove("is-loupe-on");
      });
    }

    loupeStage.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      loupeStage.classList.add("is-loupe-on");
      loupeLens.style.backgroundImage = `url("${loupeImg.src}")`;
    });
    loupeStage.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || !touchLoupeArmed) return;
      loupeStage.classList.add("is-loupe-on");
      loupeLens.style.backgroundImage = `url("${loupeImg.src}")`;
      positionLoupe(e.clientX, e.clientY, true);
    });
    loupeStage.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") {
        positionLoupe(e.clientX, e.clientY, false);
      } else if (touchLoupeArmed && loupeStage.classList.contains("is-loupe-on")) {
        positionLoupe(e.clientX, e.clientY, true);
      }
    });
    loupeStage.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") loupeStage.classList.remove("is-loupe-on");
    });
    loupeStage.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") loupeStage.classList.remove("is-loupe-on");
    });
  }

  document.querySelectorAll("#atlas-strip .atlas-thumb").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTick("click");
      renderLoupePlate(btn.dataset.plate);
    });
  });
  document.getElementById("lp-prev")?.addEventListener("click", () => {
    playTick("step");
    const i = PLATE_ORDER.indexOf(curPlateKey);
    renderLoupePlate(PLATE_ORDER[(i - 1 + PLATE_ORDER.length) % PLATE_ORDER.length]);
  });
  document.getElementById("lp-next")?.addEventListener("click", () => {
    playTick("step");
    const i = PLATE_ORDER.indexOf(curPlateKey);
    renderLoupePlate(PLATE_ORDER[(i + 1) % PLATE_ORDER.length]);
  });
  document.querySelectorAll(".lens-btn[data-lens]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTick("toggle");
      document.querySelectorAll(".lens-btn").forEach((b) => b.classList.toggle("is-on", b === btn));
      loupeNotes?.classList.toggle("is-hype-focus", btn.dataset.lens === "hype");
    });
  });

  /* =========================================================================
     9. STUDIO 05: FOUR LIVE INTERACTIVE DEMOS
     ========================================================================= */
  const APPS = {
    growth:    { url: "./demos/growth-os/index.html", desc: "可以按赛道筛选、拖滑块重算排序，也可以点左侧切换到暖色羊皮纸关系图谱和赛道分布图。" },
    compintel: { url: "./demos/compintel/index.html", desc: "左侧可以切换 18 格全景、行业多云占比条和权限矩阵，左下角随时切换「内部管理账号」和「外部观摩账号」。" },
    writing:   { url: "./demos/writing-skill/index.html", desc: "整理自 95 组真实改稿案例：上面看四个场景的前后改动，下面可以直接贴一段中文实时标出套话和伪口语。" },
    zaoshen:   { url: "./demos/zaoshen/index.html", desc: "工作之外自己写的桌面木龛《灶神 1.0》（换供品、上香抽签、番茄计时）和情绪冷静小工具「缓一下」。" }
  };
  const demoStage = document.getElementById("centered-demo-stage");
  const appIframe = document.getElementById("live-app-iframe");
  const appCaption = document.getElementById("app-caption");
  const openNewTab = document.getElementById("open-new-tab");
  const unlockBtn = document.getElementById("unlock-demo-btn");
  const gateBtn = document.getElementById("demo-gate-btn");

  function setDemoLocked(locked) {
    demoStage?.classList.toggle("is-active", !locked);
    if (unlockBtn) unlockBtn.textContent = locked ? "进入窗口体验" : "退出窗口操作（恢复页面滚动）";
  }

  function switchDemoApp(key) {
    const cfg = APPS[key];
    if (!cfg) return;
    document.querySelectorAll(".app-tab-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.app === key));
    if (appIframe) appIframe.src = cfg.url;
    if (appCaption) appCaption.textContent = cfg.desc;
    if (openNewTab) openNewTab.href = cfg.url;
    setDemoLocked(false);
  }

  document.querySelectorAll(".app-tab-btn[data-app]").forEach((btn) => {
    btn.addEventListener("click", () => {
      playTick("click");
      switchDemoApp(btn.dataset.app);
    });
  });

  gateBtn?.addEventListener("click", () => { playTick("click"); setDemoLocked(false); });
  unlockBtn?.addEventListener("click", () => {
    playTick("toggle");
    setDemoLocked(Boolean(demoStage?.classList.contains("is-active")));
  });

  /* =========================================================================
     10. RAUNO SPRING-MAGNIFICATION DOCK + SOUND TOGGLE + ZAOSHEN DRAWER
     ========================================================================= */
  const allDockBtns = [...document.querySelectorAll("#rauno-dock .dock-item")];
  if (dockEl && allDockBtns.length && !reduceMotion && finePointer) {
    dockEl.addEventListener("pointermove", (e) => {
      allDockBtns.forEach((item) => {
        const r = item.getBoundingClientRect();
        const d = e.clientX - (r.left + r.width / 2);
        const w = Math.exp(-(d * d) / (2 * 64 * 64));
        item.style.setProperty("--dock-s", (1 + 0.38 * w).toFixed(3));
        item.style.setProperty("--dock-y", `${(-9 * w).toFixed(1)}px`);
      });
    });
    dockEl.addEventListener("pointerleave", () => {
      allDockBtns.forEach((item) => {
        item.style.setProperty("--dock-s", "1");
        item.style.setProperty("--dock-y", "0px");
      });
    });
  }

  const soundBtn = document.getElementById("dock-sound");
  function setSoundState(on) {
    soundEnabled = on;
    soundBtn?.classList.toggle("is-sound-on", on);
    soundBtn?.setAttribute("aria-pressed", String(on));
    soundBtn?.setAttribute("data-tip", on ? "微触感音效：开" : "微触感音效：关");
    if (on) playTick("toggle");
  }
  soundBtn?.addEventListener("click", () => setSoundState(!soundEnabled));

  const zsTrigger = document.getElementById("zs-trigger");
  const zsPopover = document.getElementById("zs-popover");
  const zsTag = document.getElementById("zs-tag");
  const zsQuote = document.getElementById("zs-quote");
  const FORTUNES = [
    { tag: "上上签 · 实证", q: "听到宏大叙事或没来由的数字，先问两句：谁在用？谁付钱？" },
    { tag: "中上签 · 行动", q: "把握有六七成就先做出原型或约人聊起来，别把怕出错错当成严谨。" },
    { tag: "上吉签 · 具身", q: "硬件毛利高不等于云端 GPU 买得多，先看清原理再排优先级。" },
    { tag: "明察签 · 3-7-9", q: "如果换 3、7、9 三个数字对方都能圆回来，这句话大概率没信息量。" },
    { tag: "定心签 · 留白", q: "把标准写成 7 道检查脚本，才能既守住质量，又给自己留出喘气的节奏。" },
    { tag: "清朗签 · 写作", q: "删掉「赋能、抓手、闭环」，把主语、动作和数字写全，话自然就好懂了。" },
    { tag: "远见签 · 前置", q: "等到发公开招投标再进场，大多只剩比价；好机会藏在课题组和首轮里。" }
  ];
  let curFortune = 0;

  function drawNextFortune() {
    curFortune = (curFortune + 1) % FORTUNES.length;
    if (zsTag) zsTag.textContent = FORTUNES[curFortune].tag;
    if (zsQuote) zsQuote.textContent = FORTUNES[curFortune].q;
    playTick("chime");
  }
  function setZaoshenOpen(open) {
    zsPopover?.classList.toggle("is-open", open);
    zsPopover?.setAttribute("aria-hidden", String(!open));
    zsTrigger?.setAttribute("aria-expanded", String(open));
  }
  zsTrigger?.addEventListener("click", () => {
    const isOpen = zsPopover?.classList.contains("is-open");
    if (!isOpen) drawNextFortune();
    setZaoshenOpen(!isOpen);
  });
  document.getElementById("zs-close")?.addEventListener("click", () => setZaoshenOpen(false));
  document.getElementById("zs-draw")?.addEventListener("click", drawNextFortune);
  document.getElementById("zs-jump")?.addEventListener("click", () => {
    setZaoshenOpen(false);
    scrollToSection("apps");
    switchDemoApp("zaoshen");
  });

  /* =========================================================================
     11. LANGUAGE TOGGLE, COPY EMAIL & ⌘K COMMAND PALETTE
     ========================================================================= */
  const langBtn = document.getElementById("lang-btn");
  function toggleLanguage() {
    const next = getLang() === "zh" ? "en" : "zh";
    root.setAttribute("data-lang", next);
    if (langBtn) langBtn.textContent = next === "zh" ? "EN" : "中文";
    playTick("toggle");
    renderScrollySteps();
    renderBattle(false);
    renderPetal();
  }
  langBtn?.addEventListener("click", toggleLanguage);

  const copyBtn = document.getElementById("copy-email-btn");
  copyBtn?.addEventListener("click", async () => {
    playTick("click");
    try {
      await navigator.clipboard.writeText("parispan97@163.com");
      copyBtn.textContent = getLang() === "zh" ? "已复制 ✓" : "Copied ✓";
    } catch {
      copyBtn.textContent = "parispan97@163.com";
    }
    setTimeout(() => {
      copyBtn.innerHTML = '<span data-zh>复制邮箱</span><span data-en>Copy Email</span>';
    }, 2000);
  });

  const cmdOverlay = document.getElementById("cmd-palette");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");
  const cmdOpenBtn = document.getElementById("cmd-open-btn");

  const CMD_ITEMS = [
    { group: "彩蛋与互动", title: "回到顶部 3D 空间工作台", hint: "TOP DESK", keys: "3d 桌面 工作台 顶部 home desk", run: () => scrollToSection("desk") },
    { group: "彩蛋与互动", title: "跳到简介并切换「大厂黑话翻译」", hint: "EASTER EGG", keys: "黑话 人话 jargon bio 简介", run: () => { scrollToSection("about"); setCoverVoice(leadZhEl?.classList.contains("is-jargon") ? "human" : "jargon"); } },
    { group: "彩蛋与互动", title: "打开「3-7-9 验真机」盲测实验", hint: "02 · LAB", keys: "379 3-7-9 算卦 验真 两头堵", run: () => { curPetal = "truth"; curMindMode = "test379"; renderPetal(); scrollToSection("infinite"); } },
    { group: "彩蛋与互动", title: "启动「RSI 23 条粒子轨迹赛跑」", hint: "01 · LIVE SIM", keys: "rsi 23 粒子 赛跑 实验 b6", run: () => { jumpToThesis("b6"); setTimeout(launchRsiParticleRace, 450); } },
    { group: "彩蛋与互动", title: "打开「2.1× 光学 X-Ray 透视镜」查 135 图", hint: "04 · LOUPE", keys: "透视镜 放大镜 xray 具身 谐波 135", run: () => scrollToSection("atlas") },
    { group: "彩蛋与互动", title: "给《灶神 1.0》上香抽一签", hint: "ZAOSHEN", keys: "灶神 抽签 上香 zaoshen fortune", run: () => { drawNextFortune(); setZaoshenOpen(true); } },
    { group: "彩蛋与互动", title: "开关微触感音效（Web Audio）", hint: "SOUND", keys: "声音 音效 静音 sound mute", run: () => setSoundState(!soundEnabled) },
    { group: "彩蛋与互动", title: "切换界面语言（中文 / EN）", hint: "LANG", keys: "英文 中文 lang english", run: () => toggleLanguage() },

    { group: "六篇一线研究直达", title: "01 · 训练数据价差为什么能拉到一万倍", hint: "LOG LADDER", keys: "训练数据 rl 环境 b1", run: () => jumpToThesis("b1") },
    { group: "六篇一线研究直达", title: "02 · 物理与生命科学稀缺的三层数据", hint: "DENSITY", keys: "物理 生命科学 ai4s 97 b2", run: () => jumpToThesis("b2") },
    { group: "六篇一线研究直达", title: "03 · 逐条核对 2,047 个 Agent 招标（猜占比）", hint: "RADIAL DIAL", keys: "agent 招标 2047 39.6 b3", run: () => jumpToThesis("b3") },
    { group: "六篇一线研究直达", title: "04 · 85.4% 会计毛利与自建网关切流", hint: "WATERFALL", keys: "毛利 token 网关 招股书 b4", run: () => jumpToThesis("b4") },
    { group: "六篇一线研究直达", title: "05 · 135 张机械原理图与具身算力分级", hint: "SCATTER", keys: "具身 机械 谐波 135 b5", run: () => jumpToThesis("b5") },
    { group: "六篇一线研究直达", title: "06 · RSI 23 条路径实测与课题组拓展", hint: "23-PATH FAN", keys: "rsi 课题组 23 18 b6", run: () => jumpToThesis("b6") },

    { group: "章节与在线体验", title: "03 · GitHub 三个仓库与 7 道导入检查", hint: "SECTION 03", keys: "github 仓库 代码 sqlite 流水线", run: () => scrollToSection("engineering") },
    { group: "章节与在线体验", title: "体验：AI GROWTH OS 选客与图谱 (v904)", hint: "DEMO 01", keys: "growth os 选客 图谱", run: () => { scrollToSection("apps"); switchDemoApp("growth"); } },
    { group: "章节与在线体验", title: "体验：CompIntel 多云与行级权限 (v406)", hint: "DEMO 02", keys: "compintel 多云 权限", run: () => { scrollToSection("apps"); switchDemoApp("compintel"); } },
    { group: "章节与在线体验", title: "体验：中文自然写作审校台 (95 例)", hint: "DEMO 03", keys: "写作 审校 去ai味 95", run: () => { scrollToSection("apps"); switchDemoApp("writing"); } },
    { group: "章节与在线体验", title: "体验：《灶神 1.0》与「缓一下」", hint: "DEMO 04", keys: "灶神 缓一下 木龛", run: () => { scrollToSection("apps"); switchDemoApp("zaoshen"); } }
  ];

  let cmdFiltered = CMD_ITEMS, cmdSelIdx = 0;

  function renderCmdList() {
    if (!cmdList) return;
    const q = (cmdInput?.value || "").trim().toLowerCase();
    cmdFiltered = q ? CMD_ITEMS.filter((it) => `${it.title} ${it.keys} ${it.hint} ${it.group}`.toLowerCase().includes(q)) : CMD_ITEMS;
    cmdSelIdx = Math.min(cmdSelIdx, Math.max(0, cmdFiltered.length - 1));
    if (!cmdFiltered.length) {
      cmdList.innerHTML = `<div class="cmd-empty">没找到匹配项，试试输入「3D」「黑话」「3-7-9」「RSI」或「透视镜」</div>`;
      return;
    }
    let lastGrp = "";
    cmdList.innerHTML = cmdFiltered.map((it, i) => {
      const g = it.group !== lastGrp ? `<div class="cmd-group-lbl mono">${it.group}</div>` : "";
      lastGrp = it.group;
      return `${g}<button type="button" class="cmd-item ${i === cmdSelIdx ? "is-sel" : ""}" data-cmd-idx="${i}"><span>${it.title}</span><small class="mono">${it.hint}</small></button>`;
    }).join("");
    cmdList.querySelectorAll(".cmd-item").forEach((btn) => {
      btn.addEventListener("click", () => runCmdAt(Number(btn.dataset.cmdIdx)));
      btn.addEventListener("mouseenter", () => {
        cmdSelIdx = Number(btn.dataset.cmdIdx);
        cmdList.querySelectorAll(".cmd-item").forEach((x, idx) => x.classList.toggle("is-sel", idx === cmdSelIdx));
      });
    });
  }

  function runCmdAt(idx) {
    const it = cmdFiltered[idx];
    if (!it) return;
    setCmdOpen(false);
    it.run();
  }

  function setCmdOpen(open) {
    cmdOverlay?.classList.toggle("is-open", open);
    cmdOverlay?.setAttribute("aria-hidden", String(!open));
    cmdOpenBtn?.setAttribute("aria-expanded", String(open));
    body.classList.toggle("cmd-open", open);
    if (open) {
      playTick("click");
      if (cmdInput) cmdInput.value = "";
      cmdSelIdx = 0;
      renderCmdList();
      setTimeout(() => cmdInput?.focus(), 30);
    }
  }

  cmdOpenBtn?.addEventListener("click", () => setCmdOpen(true));
  document.getElementById("dock-cmd")?.addEventListener("click", () => setCmdOpen(true));
  document.getElementById("cmd-close")?.addEventListener("click", () => setCmdOpen(false));
  cmdOverlay?.addEventListener("click", (e) => { if (e.target === cmdOverlay) setCmdOpen(false); });
  cmdInput?.addEventListener("input", () => { cmdSelIdx = 0; renderCmdList(); });

  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      setCmdOpen(!cmdOverlay?.classList.contains("is-open"));
      return;
    }
    if (cmdOverlay?.classList.contains("is-open")) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdSelIdx = (cmdSelIdx + 1) % Math.max(1, cmdFiltered.length); renderCmdList(); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); cmdSelIdx = (cmdSelIdx - 1 + Math.max(1, cmdFiltered.length)) % Math.max(1, cmdFiltered.length); renderCmdList(); return; }
      if (e.key === "Enter") { e.preventDefault(); runCmdAt(cmdSelIdx); return; }
      if (e.key === "Escape") { e.preventDefault(); setCmdOpen(false); return; }
    }
    if (e.key === "Escape") {
      if (zsPopover?.classList.contains("is-open")) setZaoshenOpen(false);
      else if (demoStage?.classList.contains("is-active")) setDemoLocked(true);
    }
  });

  /* Initial Render */
  resizePhysicsCanvas();
  renderScrollySteps();
  renderBattle(false);
  renderPetal();
  renderLoupePlate("p017");
  updateGlobalScroll();
})();
