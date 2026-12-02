(() => {
  "use strict";

  const D = window.SITE_DATA;
  if (!D) return;

  const root = document.documentElement;
  const body = document.body;
  const getLang = () => root.getAttribute("data-lang") || "zh";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Scroll Reveal + Top Progress + Fixed Right Linear Chapter Rail + Auto-Inverting Nav */
  const nav = document.querySelector(".site-nav");
  const rail = document.getElementById("chapter-rail");
  const railFill = document.getElementById("rail-fill");
  const railItems = [...document.querySelectorAll(".rail-item[data-rail]")];
  const progressBar = document.querySelector(".scroll-progress i");
  const trackedBlocks = [...document.querySelectorAll("[data-group]")];

  const revealObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add("is-visible");
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

  const infSec = document.getElementById("infinite");
  if (infSec) {
    const triObs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) infSec.classList.add("in-view");
      },
      { threshold: 0.2 }
    );
    triObs.observe(infSec);
  }

  function updateScroll() {
    const max = root.scrollHeight - innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    if (progressBar) progressBar.style.width = `${ratio * 100}%`;

    const marker = scrollY + innerHeight * 0.36;
    let activeIdx = 0;
    trackedBlocks.forEach((blk, idx) => {
      if (marker >= blk.offsetTop) activeIdx = idx;
    });
    const active = trackedBlocks[activeIdx] || trackedBlocks[0];
    const grp = active?.dataset.group;
    const isDark = Boolean(active?.classList.contains("on-ink"));

    document.querySelectorAll("[data-nav]").forEach((a) => {
      a.classList.toggle("is-active", a.dataset.nav === grp);
    });
    nav?.classList.toggle("on-dark", isDark);
    rail?.classList.toggle("on-dark", isDark);

    railItems.forEach((item, idx) => {
      item.classList.toggle("is-active", item.dataset.rail === grp);
      item.classList.toggle("is-passed", idx < activeIdx);
    });
    if (railFill && rail) {
      const trackH = Math.max(0, rail.offsetHeight - 40);
      const pct = railItems.length > 1 ? activeIdx / (railItems.length - 1) : 0;
      railFill.style.height = `${Math.round(trackH * pct)}px`;
    }
  }

  let rafId = 0;
  addEventListener(
    "scroll",
    () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        updateScroll();
        rafId = 0;
      });
    },
    { passive: true }
  );
  addEventListener("resize", updateScroll, { passive: true });
  updateScroll();

  /* 2. Cover Pointer Subtle Parallax */
  const cover = document.querySelector(".cover");
  if (cover && !reduceMotion && matchMedia("(pointer: fine)").matches) {
    cover.addEventListener("pointermove", (e) => {
      const r = cover.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      root.style.setProperty("--wave-x", `${x * 18}px`);
      root.style.setProperty("--wave-y", `${y * 10}px`);
    });
    cover.addEventListener("pointerleave", () => {
      root.style.setProperty("--wave-x", "0px");
      root.style.setProperty("--wave-y", "0px");
    });
  }

  /* 3. Centered Chapter Index Drawer */
  const idxPanel = document.getElementById("index-panel");
  const idxOpen = document.getElementById("index-open-btn");
  const idxClose = document.getElementById("index-close-btn");

  function setIndex(open) {
    idxPanel?.classList.toggle("is-open", open);
    idxPanel?.setAttribute("aria-hidden", String(!open));
    idxOpen?.setAttribute("aria-expanded", String(open));
    body.classList.toggle("index-open", open);
  }
  idxOpen?.addEventListener("click", () => setIndex(true));
  idxClose?.addEventListener("click", () => setIndex(false));
  idxPanel?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setIndex(false)));

  /* 4. Chapter 01: Six Custom Interactive SVG Data Visualizations */
  const THESIS_VIZ = {
    b1: {
      title: "九类训练数据公开成交价标尺（对数尺度）",
      tag: "4 个数量级价差",
      note: "海外年外采约 55–80 亿美元，国内真正流向外部的高阶预算仅约 10–20 亿元，存在明显估值倒挂。",
      svg: `
        <svg class="viz-svg" viewBox="0 0 420 225">
          <g font-size="11" fill="rgba(255,255,255,0.75)">
            <text x="0" y="22">合成偏好 RLAIF</text>
            <rect x="122" y="11" width="18" height="14" rx="4" fill="#64748b"/>
            <text x="148" y="22" fill="#94a3b8" font-size="10.5">&lt; $0.01 / 条</text>

            <text x="0" y="54">人工偏好标注</text>
            <rect x="122" y="43" width="54" height="14" rx="4" fill="#64748b"/>
            <text x="184" y="54" fill="#94a3b8" font-size="10.5">$1 – $5 / 条</text>

            <text x="0" y="86">领域专家工时</text>
            <rect x="122" y="75" width="118" height="14" rx="4" fill="#38bdf8"/>
            <text x="248" y="86" fill="#7dd3fc" font-size="10.5">$81 – $200+ / 时</text>

            <text x="0" y="118">可验证 RL 单任务</text>
            <rect x="122" y="107" width="166" height="14" rx="4" fill="#2dd4bf"/>
            <text x="296" y="118" fill="#5eead4" font-size="10.5">$200 – $2k</text>

            <text x="0" y="150">网站级环境复刻</text>
            <rect x="122" y="139" width="212" height="14" rx="4" fill="#f59e0b"/>
            <text x="342" y="150" fill="#fcd34d" font-size="10.5">~$2 万 / 个</text>

            <text x="0" y="182">Slack 级软件环境</text>
            <rect x="122" y="171" width="252" height="14" rx="4" fill="#e8590c"/>
            <text x="380" y="182" fill="#fb923c" font-size="10.5">~$30 万</text>

            <text x="0" y="214">企业专有运营数据</text>
            <rect x="122" y="203" width="286" height="14" rx="4" fill="#ef4444"/>
            <text x="336" y="214" fill="#fff" font-size="10.5" font-weight="700">$1M – $4M</text>
          </g>
        </svg>
      `
    },
    b2: {
      title: "物理世界与 AI4S 五层数据稀缺结构",
      tag: "壁垒集中在底层三层",
      note: "表层视频随硬件降价迅速普及；真正难采购的是主动干预、97% 未公开失败实验与专家判读。",
      svg: `
        <svg class="viz-svg" viewBox="0 0 420 225">
          <g text-anchor="middle" font-size="11.5" font-weight="700">
            <rect x="95" y="10" width="230" height="32" rx="7" fill="rgba(148,163,184,0.16)" stroke="rgba(148,163,184,0.35)"/>
            <text x="210" y="30" fill="#cbd5e1">L1 表层操作视频（采集降价 · 加速普及）</text>

            <rect x="75" y="50" width="270" height="32" rx="7" fill="rgba(148,163,184,0.22)" stroke="rgba(148,163,184,0.4)"/>
            <text x="210" y="70" fill="#cbd5e1">L2 常规状态与传感器测量（万小时开源释放）</text>

            <line x1="28" y1="93" x2="392" y2="93" stroke="#fbbf24" stroke-dasharray="4 4" stroke-width="1.2"/>
            <text x="210" y="106" fill="#fbbf24" font-size="10">▼ 以下三层算力无法压缩真实物理实验时间 ▼</text>

            <rect x="52" y="114" width="316" height="32" rx="7" fill="rgba(45,212,191,0.16)" stroke="#2dd4bf"/>
            <text x="210" y="134" fill="#5eead4">L3 因果干预数据（主动改工艺 / 抓取变量）</text>

            <rect x="30" y="153" width="360" height="32" rx="7" fill="rgba(232,89,12,0.2)" stroke="#fb923c"/>
            <text x="210" y="173" fill="#fdba74">L4 约 97% 未公开失败实验记录（论文发表偏差之外）</text>

            <rect x="10" y="192" width="400" height="30" rx="7" fill="rgba(239,68,68,0.22)" stroke="#f87171"/>
            <text x="210" y="211" fill="#fecaca">L5 资深研究员仪器异常判读经验（数据不出域共建）</text>
          </g>
        </svg>
      `
    },
    b3: {
      title: "2,047 个公开 Agent 招标项目按采购意图重分类",
      tag: "39.6% 业务应用",
      note: "旧四层分法把大量高校实训和底层平台计入应用；真正高复购需满足高频、跨网点复制与责任明确。",
      svg: `
        <svg class="viz-svg" viewBox="0 0 420 220">
          <g font-size="11.5">
            <rect x="0" y="12" width="166" height="26" rx="5" fill="#2dd4bf"/>
            <rect x="170" y="12" width="99" height="26" rx="5" fill="#f59e0b"/>
            <rect x="273" y="12" width="64" height="26" rx="5" fill="#fb7185"/>
            <rect x="341" y="12" width="79" height="26" rx="5" fill="#475569"/>
            <text x="83" y="29" text-anchor="middle" fill="#0f172a" font-weight="800">39.6%</text>
            <text x="219" y="29" text-anchor="middle" fill="#0f172a" font-weight="800">23.6%</text>
            <text x="305" y="29" text-anchor="middle" fill="#fff" font-weight="800">15.2%</text>
            <text x="380" y="29" text-anchor="middle" fill="#fff" font-weight="700">21.6%</text>

            <g fill="#e2e8f0" transform="translate(0,62)">
              <rect x="0" y="0" width="12" height="12" rx="3" fill="#2dd4bf"/><text x="18" y="10">业务应用（810 项）· 真正买具体任务产出</text>
              <rect x="0" y="26" width="12" height="12" rx="3" fill="#f59e0b"/><text x="18" y="36">能力建设（483 项）· 买平台、算力与工具底座</text>
              <rect x="0" y="52" width="12" height="12" rx="3" fill="#fb7185"/><text x="18" y="62">人才培养（312 项）· 高校教学与 AI 实训室</text>
              <rect x="0" y="78" width="12" height="12" rx="3" fill="#64748b"/><text x="18" y="88">公开信息颗粒度不足（442 项）· 需补采购明细</text>
            </g>

            <rect x="0" y="172" width="420" height="40" rx="8" fill="rgba(94,234,212,0.1)" stroke="rgba(94,234,212,0.35)"/>
            <text x="210" y="196" text-anchor="middle" fill="#5eead4" font-size="11.5" font-weight="700">企业落地路径：私有基准出题 → 线上轨迹回收 → 同策略蒸馏（OPD）</text>
          </g>
        </svg>
      `
    },
    b4: {
      title: "前沿模型成本结构与自建网关切换路径",
      tag: "85% 毛利之外",
      note: "招股书显示训练与临时补购算力在会计毛利之外；API 留存关键在于绑定上下文缓存与年度阶梯协议。",
      svg: `
        <svg class="viz-svg" viewBox="0 0 420 220">
          <g font-size="11">
            <text x="0" y="18" fill="#cbd5e1" font-weight="700">公开招股书口径拆解（2026 样本）</text>
            <rect x="0" y="28" width="358" height="22" rx="5" fill="#2dd4bf"/>
            <rect x="362" y="28" width="58" height="22" rx="5" fill="#475569"/>
            <text x="179" y="43" text-anchor="middle" fill="#0f172a" font-weight="800">85.4% 会计毛利率（仅含交付成本）</text>

            <rect x="0" y="62" width="238" height="22" rx="5" fill="#e8590c"/>
            <rect x="242" y="62" width="178" height="22" rx="5" fill="rgba(251,191,36,0.22)" stroke="#fbbf24"/>
            <text x="119" y="77" text-anchor="middle" fill="#fff" font-weight="700">全部计算费用率 56.6%</text>
            <text x="331" y="77" text-anchor="middle" fill="#fcd34d" font-weight="700">数千亿美元长期算力承诺</text>

            <line x1="0" y1="104" x2="420" y2="104" stroke="rgba(255,255,255,0.12)"/>
            <text x="0" y="124" fill="#cbd5e1" font-weight="700">客户自建统一转发网关后的留存风险</text>

            <rect x="4" y="138" width="112" height="58" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)"/>
            <text x="60" y="163" text-anchor="middle" fill="#f8fafc" font-weight="700">研发团队</text>
            <text x="60" y="181" text-anchor="middle" fill="#94a3b8" font-size="10">写代码 / 单测最稳</text>

            <path d="M 118 167 L 150 167" stroke="#5eead4" stroke-width="2"/>
            <polygon points="155,167 148,163 148,171" fill="#5eead4"/>
            <rect x="156" y="138" width="110" height="58" rx="8" fill="rgba(251,191,36,0.16)" stroke="#fbbf24"/>
            <text x="211" y="163" text-anchor="middle" fill="#fde68a" font-weight="700">客户自建网关</text>
            <text x="211" y="181" text-anchor="middle" fill="#fcd34d" font-size="10">数日内可无感切流</text>

            <path d="M 268 156 L 306 146" stroke="#2dd4bf" stroke-width="2"/>
            <path d="M 268 178 L 306 188" stroke="#f87171" stroke-width="2" stroke-dasharray="4 3"/>
            <rect x="308" y="134" width="108" height="26" rx="6" fill="rgba(45,212,191,0.16)" stroke="#2dd4bf"/>
            <text x="362" y="151" text-anchor="middle" fill="#5eead4" font-size="10.5">供应商 A（缓存绑定）</text>
            <rect x="308" y="172" width="108" height="26" rx="6" fill="rgba(248,113,113,0.16)" stroke="#f87171"/>
            <text x="362" y="189" text-anchor="middle" fill="#fca5a5" font-size="10.5">供应商 B（低价替换）</text>
          </g>
        </svg>
      `
    },
    b5: {
      title: "具身产业链象限：硬件毛利 vs 云端 GPU 消耗",
      tag: "反常识防白跑",
      note: "选客系统根据 135 幅图解规则，自动调低高硬件毛利但低云训练消耗的零件厂，聚焦仿真与基座团队。",
      svg: `
        <svg class="viz-svg" viewBox="0 0 420 220">
          <g font-size="10.5">
            <rect x="36" y="12" width="182" height="88" fill="rgba(148,163,184,0.08)" stroke="rgba(255,255,255,0.12)"/>
            <rect x="218" y="12" width="188" height="88" fill="rgba(45,212,191,0.12)" stroke="rgba(45,212,191,0.35)"/>
            <rect x="36" y="100" width="182" height="88" fill="rgba(248,113,113,0.08)" stroke="rgba(255,255,255,0.12)"/>
            <rect x="218" y="100" width="188" height="88" fill="rgba(251,191,36,0.08)" stroke="rgba(255,255,255,0.12)"/>

            <text x="20" y="102" fill="#94a3b8" transform="rotate(-90 20 102)" text-anchor="middle">硬件与商业壁垒 ↑</text>
            <text x="220" y="208" fill="#94a3b8" text-anchor="middle">真实云端 GPU 训练与仿真消耗 →</text>

            <circle cx="96" cy="48" r="7" fill="#94a3b8"/>
            <text x="108" y="45" fill="#cbd5e1" font-weight="700">谐波减速器龙头</text>
            <text x="108" y="60" fill="#94a3b8" font-size="9.5">高硬件毛利 · 极少用云（自动降权）</text>

            <circle cx="322" cy="44" r="9" fill="#2dd4bf"/>
            <text x="312" y="72" text-anchor="middle" fill="#5eead4" font-weight="800">具身基座与物理仿真（S 级优先）</text>

            <circle cx="106" cy="146" r="7" fill="#f87171"/>
            <text x="118" y="143" fill="#fca5a5" font-weight="700">关联方互采冲量单</text>
            <text x="118" y="158" fill="#94a3b8" font-size="9.5">无持续开机日志（仅配弹性资源）</text>

            <circle cx="316" cy="146" r="7" fill="#fbbf24"/>
            <text x="316" y="170" text-anchor="middle" fill="#fcd34d" font-weight="700">纯视觉演示团队（核验碰撞率）</text>
          </g>
        </svg>
      `
    },
    b6: {
      title: "RSI 公开基准实验：高点后 23 条路径有 18 条退化",
      tag: "执行快于方向判断",
      note: "AI 已能高效跑通代码与训练配方搜索，但挑研究方向与决定何时停止仍需人主导，适合按阶段切入。",
      svg: `
        <svg class="viz-svg" viewBox="0 0 420 220">
          <g font-size="10.5">
            <line x1="36" y1="180" x2="404" y2="180" stroke="rgba(255,255,255,0.2)"/>
            <line x1="36" y1="20" x2="36" y2="180" stroke="rgba(255,255,255,0.2)"/>
            <line x1="196" y1="22" x2="196" y2="180" stroke="#fbbf24" stroke-dasharray="4 4"/>
            <text x="196" y="15" text-anchor="middle" fill="#fbbf24" font-size="10">取得历史最佳结果节点</text>

            <path d="M 40 162 Q 120 112 196 76" fill="none" stroke="#5eead4" stroke-width="3"/>
            <circle cx="196" cy="76" r="5" fill="#fbbf24"/>

            <!-- 5 rising trajectories -->
            <path d="M 196 76 Q 280 54 396 36" fill="none" stroke="#2dd4bf" stroke-width="2.4"/>
            <path d="M 196 76 Q 290 66 396 52" fill="none" stroke="#2dd4bf" stroke-width="1.8" opacity="0.75"/>
            <path d="M 196 76 Q 300 72 396 64" fill="none" stroke="#2dd4bf" stroke-width="1.5" opacity="0.55"/>

            <!-- 18 degrading trajectories -->
            <path d="M 196 76 Q 280 105 396 142" fill="none" stroke="#f87171" stroke-width="2.4"/>
            <path d="M 196 76 Q 290 122 396 164" fill="none" stroke="#f87171" stroke-width="2" opacity="0.78"/>
            <path d="M 196 76 Q 270 132 396 174" fill="none" stroke="#ef4444" stroke-width="1.6" opacity="0.55"/>
            <path d="M 196 76 Q 300 94 396 122" fill="none" stroke="#f87171" stroke-width="1.6" opacity="0.6"/>

            <rect x="268" y="24" width="128" height="24" rx="5" fill="rgba(45,212,191,0.18)" stroke="#2dd4bf"/>
            <text x="332" y="40" text-anchor="middle" fill="#5eead4" font-weight="700">5 条继续提升</text>

            <rect x="256" y="138" width="144" height="26" rx="5" fill="rgba(239,68,68,0.2)" stroke="#f87171"/>
            <text x="328" y="155" text-anchor="middle" fill="#fecaca" font-weight="700">18 条最终退化 (78%)</text>

            <text x="220" y="204" text-anchor="middle" fill="#94a3b8">迭代轮次 →（提前在高校课题组与首轮阶段按实际训练任务切入）</text>
          </g>
        </svg>
      `
    }
  };

  let curBattle = "b1";
  const battlePeek = document.getElementById("battle-peek");
  const battleTabs = [...document.querySelectorAll(".battle-tab[data-battle]")];

  function renderBattle() {
    const item = D.battles[curBattle];
    const viz = THESIS_VIZ[curBattle];
    if (!item || !battlePeek) return;
    const lang = getLang();
    const rawBody = lang === "zh" ? item.bodyZh : item.bodyEn;
    const bodyHtml = rawBody
      .split(/\n\n+/)
      .map((para) => `<p>${para}</p>`)
      .join("");
    battlePeek.innerHTML = `
      <div class="battle-copy-col">
        <small class="mono">${lang === "zh" ? item.metaZh : item.metaEn}</small>
        <h3>${lang === "zh" ? item.titleZh : item.titleEn}</h3>
        <div class="battle-body">${bodyHtml}</div>
        <div class="res">${item.resultZh}</div>
      </div>
      <div class="battle-viz-col">
        <div class="viz-title">
          <strong>${viz.title}</strong>
          <span class="mono">${viz.tag}</span>
        </div>
        ${viz.svg}
        <p class="viz-note">${viz.note}</p>
      </div>
    `;
    battleTabs.forEach((n) => n.classList.toggle("is-active", n.dataset.battle === curBattle));
  }

  battleTabs.forEach((n) => {
    const activate = () => {
      if (curBattle === n.dataset.battle) return;
      curBattle = n.dataset.battle;
      renderBattle();
    };
    n.addEventListener("click", activate);
    n.addEventListener("mouseenter", activate);
  });

  /* 5. Chapter 02: Centered 5-Trait Cards + Clickable Triangle Vertices */
  let curPetal = "fast";
  const readout = document.getElementById("reflection-readout");
  const petalCards = [...document.querySelectorAll(".petal-card[data-petal]")];
  const vertices = [...document.querySelectorAll(".tri-vertex[data-vertex]")];
  const VERTEX_FOR_PETAL = { fast: "transfer", truth: "truth", transfer: "transfer", sixty: "reflect", reflect: "reflect" };

  function renderPetal() {
    const p = D.petals[curPetal];
    if (!p || !readout) return;
    const lang = getLang();
    readout.innerHTML = `
      <h3>${lang === "zh" ? p.titleZh : p.titleEn}</h3>
      <p>${p.bodyZh}</p>
    `;
    petalCards.forEach((b) => b.classList.toggle("is-active", b.dataset.petal === curPetal));
    const litKey = VERTEX_FOR_PETAL[curPetal] || "transfer";
    vertices.forEach((v) => v.classList.toggle("is-lit", v.dataset.vertex === litKey));
  }

  petalCards.forEach((b) => {
    const act = () => {
      curPetal = b.dataset.petal;
      renderPetal();
    };
    b.addEventListener("click", act);
    b.addEventListener("mouseenter", act);
  });

  vertices.forEach((v) => {
    v.addEventListener("click", () => {
      curPetal = v.dataset.vertex;
      renderPetal();
    });
  });

  /* 6. Chapter 03: Bi-Directional Video ↔ 6-Pill Linear Pipeline Sync */
  const wfSteps = [...document.querySelectorAll("#wf-steps-list li")];
  const pipeVideo = document.getElementById("pipeline-video");
  const engSec = document.getElementById("engineering");
  let wfIdx = 0;

  function setWfActive(idx) {
    wfIdx = Math.max(0, Math.min(wfSteps.length - 1, idx));
    wfSteps.forEach((el, i) => el.classList.toggle("is-active", i === wfIdx));
  }

  wfSteps.forEach((li, idx) => {
    li.addEventListener("click", () => {
      setWfActive(idx);
      if (pipeVideo && Number.isFinite(pipeVideo.duration) && pipeVideo.duration > 0) {
        pipeVideo.currentTime = (idx / wfSteps.length) * pipeVideo.duration + 0.15;
        pipeVideo.play().catch(() => {});
      }
    });
  });

  if (pipeVideo && wfSteps.length) {
    pipeVideo.addEventListener("timeupdate", () => {
      if (!Number.isFinite(pipeVideo.duration) || pipeVideo.duration <= 0) return;
      const idx = Math.min(wfSteps.length - 1, Math.floor((pipeVideo.currentTime / pipeVideo.duration) * wfSteps.length));
      if (idx !== wfIdx) setWfActive(idx);
    });
  } else if (engSec && !reduceMotion && wfSteps.length) {
    setInterval(() => setWfActive((wfIdx + 1) % wfSteps.length), 1600);
  }

  /* 7. Chapter 04: 135-Plate Split Dialog Reader with Prev/Next Flipper */
  const dialog = document.getElementById("plate-dialog");
  const dlgClose = document.getElementById("dlg-close");
  const dlgPrev = document.getElementById("dlg-prev");
  const dlgNext = document.getElementById("dlg-next");
  const PLATE_ORDER = ["p001", "p017", "p035", "p073", "p113"];
  let curPlateIdx = 0;

  function openPlate(key) {
    const p = D.plates[key];
    if (!p || !dialog) return;
    curPlateIdx = Math.max(0, PLATE_ORDER.indexOf(key));
    document.getElementById("dlg-img").src = p.img;
    document.getElementById("dlg-img").alt = p.titleZh;
    document.getElementById("dlg-num").textContent = p.num;
    document.getElementById("dlg-title").textContent = p.titleZh;
    document.getElementById("dlg-myth").textContent = p.mythZh;
    document.getElementById("dlg-truth").textContent = p.truthZh;
    document.getElementById("dlg-biz").textContent = p.bizZh;
    if (!dialog.open) dialog.showModal();
    body.classList.add("dialog-open");
  }

  function stepPlate(delta) {
    const nextIdx = (curPlateIdx + delta + PLATE_ORDER.length) % PLATE_ORDER.length;
    openPlate(PLATE_ORDER[nextIdx]);
  }

  function closePlate() {
    dialog?.close();
    body.classList.remove("dialog-open");
  }

  document.querySelectorAll("[data-open-plate]").forEach((el) => {
    el.addEventListener("click", () => openPlate(el.dataset.openPlate));
  });
  dlgPrev?.addEventListener("click", () => stepPlate(-1));
  dlgNext?.addEventListener("click", () => stepPlate(1));
  dlgClose?.addEventListener("click", closePlate);
  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog) closePlate();
  });

  /* 8. Chapter 05: Centered 4-App Live Switcher Stage */
  const APPS = {
    growth: {
      url: "./demos/growth-os/index.html",
      desc: "可以按赛道筛选、拖滑块重算排序，也可以点左侧切换到暖色羊皮纸关系图谱和赛道分布图。"
    },
    compintel: {
      url: "./demos/compintel/index.html",
      desc: "左侧可以切换 18 格全景、行业多云占比条和权限矩阵，左下角随时切换「内部管理账号」和「外部观摩账号」。"
    },
    writing: {
      url: "./demos/writing-skill/index.html",
      desc: "整理自 95 组真实改稿案例：上面看四个场景的前后改动，下面可以直接贴一段中文实时标出套话和伪口语。"
    },
    zaoshen: {
      url: "./demos/zaoshen/index.html",
      desc: "工作之外自己写的桌面木龛《灶神 1.0》（换供品、上香抽签、番茄计时）和情绪冷静小工具「缓一下」。"
    }
  };

  const demoStage = document.getElementById("centered-demo-stage");
  const appIframe = document.getElementById("live-app-iframe");
  const appCaption = document.getElementById("app-caption");
  const openNewTab = document.getElementById("open-new-tab");
  const unlockBtn = document.getElementById("unlock-demo-btn");
  const gateBtn = document.getElementById("demo-gate-btn");

  function setDemoLocked(locked) {
    demoStage?.classList.toggle("is-active", !locked);
    if (unlockBtn) {
      unlockBtn.textContent = locked ? "进入窗口体验" : "退出窗口操作（恢复页面滚动）";
    }
  }

  document.querySelectorAll(".app-tab-btn[data-app]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.app;
      const cfg = APPS[key];
      if (!cfg) return;
      document.querySelectorAll(".app-tab-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (appIframe) appIframe.src = cfg.url;
      if (appCaption) appCaption.textContent = cfg.desc;
      if (openNewTab) openNewTab.href = cfg.url;
      setDemoLocked(false);
    });
  });

  gateBtn?.addEventListener("click", () => setDemoLocked(false));
  unlockBtn?.addEventListener("click", () => {
    const isNowActive = demoStage?.classList.contains("is-active");
    setDemoLocked(Boolean(isNowActive));
  });

  /* 9. Video Viewport Observer */
  if (!reduceMotion) {
    const vidObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const v = e.target;
          if (e.isIntersecting) v.play().catch(() => {});
          else v.pause();
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll("video[autoplay]").forEach((v) => vidObs.observe(v));
  }

  /* 10. Language Toggle, Copy Email & Keyboard Navigation */
  const langBtn = document.getElementById("lang-btn");
  langBtn?.addEventListener("click", () => {
    const next = getLang() === "zh" ? "en" : "zh";
    root.setAttribute("data-lang", next);
    langBtn.textContent = next === "zh" ? "EN" : "中文";
    renderBattle();
    renderPetal();
  });

  const copyBtn = document.getElementById("copy-email-btn");
  copyBtn?.addEventListener("click", async () => {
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

  addEventListener("keydown", (e) => {
    if (dialog?.open) {
      if (e.key === "ArrowLeft") { e.preventDefault(); stepPlate(-1); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); stepPlate(1); return; }
    }
    if (e.key !== "Escape") return;
    if (demoStage?.classList.contains("is-active")) setDemoLocked(true);
    else if (dialog?.open) closePlate();
    else if (idxPanel?.classList.contains("is-open")) setIndex(false);
  });

  renderBattle();
  renderPetal();
})();
