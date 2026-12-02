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

  /* 4. Chapter 01: Six Lieflat / Lupi Editorial + Wire SVG Data Visualizations */
  const rnd = (i, k) => Math.abs(((i * 73856093) ^ (k * 19349663)) % 1000) / 1000;
  const pol = (cx, cy, r, deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  function buildB1Svg() {
    const rows = [
      { id: "r1", label: "合成偏好 RLAIF", lo: -2.2, hi: -2.0, val: "< $0.01 / 条", col: "#6F6E68", note: "规模化模型自生成，边际成本趋近于零，不构成外采壁垒。" },
      { id: "r2", label: "人工偏好标注", lo: 0.0, hi: 0.7, val: "$1 – $5 / 条", col: "#85837C", note: "通用众包标注已充分竞争，单价持续下行。" },
      { id: "r3", label: "领域专家工时", lo: 1.91, hi: 2.35, val: "$81 – $200+ / 时", col: "#A9A79F", note: "STEM、法律与金融博士级人力进入定价主轴，交付受专家产能约束。" },
      { id: "r4", label: "可验证 RL 单任务", lo: 2.3, hi: 3.3, val: "$200 – $2k", col: "#C9C7BE", note: "带自动判分器与沙箱验证的复杂推理任务，实验室按消融提升付费。" },
      { id: "r5", label: "网站级环境复刻", lo: 4.15, hi: 4.4, val: "~$2 万 / 个", col: "#DFDDD5", note: "可交互多步骤网页与工具环境；同一套环境能否复卖多家决定毛利。" },
      { id: "r6", label: "Slack 级软件环境", lo: 5.35, hi: 5.55, val: "~$30 万", col: "#F0EFEB", note: "高拟真多角色协作软件镜像，开发周期长、复用门槛高。" },
      { id: "r7", label: "企业专有运营数据", lo: 6.0, hi: 6.6, val: "$1M – $4M", col: "#F5572F", hero: true, note: "真实生产日志与专有业务轨迹：海外年外采约 55–80 亿美元，是最高壁垒层级。" }
    ];
    const xMap = (lg) => 118 + ((lg + 2.3) / 9.1) * 252;
    const ticks = [
      { lg: -2, lbl: "$0.01" },
      { lg: 0, lbl: "$1" },
      { lg: 2, lbl: "$100" },
      { lg: 4, lbl: "$1万" },
      { lg: 6, lbl: "$100万" }
    ];
    const gridSvg = ticks.map((t) => {
      const x = xMap(t.lg).toFixed(1);
      return `
        <line x1="${x}" y1="24" x2="${x}" y2="244" stroke="#292824" stroke-width="0.75" stroke-dasharray="2 3"/>
        <text x="${x}" y="15" text-anchor="middle" fill="#6F6E68" font-size="9" font-weight="600" class="mono">${t.lbl}</text>
      `;
    }).join("");

    const xGate = xMap(2.3).toFixed(1);
    const gateSvg = `
      <line x1="${xGate}" y1="24" x2="${xGate}" y2="244" stroke="rgba(245,87,47,0.38)" stroke-width="0.85" stroke-dasharray="3 3"/>
      <text x="${Number(xGate) + 4}" y="254" fill="#c96b53" font-size="8.5" font-weight="600">▲ $200 专家与环境壁垒拐点</text>
    `;

    const rowsSvg = rows.map((r, i) => {
      const y = 44 + i * 31;
      const x1 = xMap(r.lo);
      const x2 = xMap(r.hi);
      const isRange = r.hi - r.lo > 0.22;
      const dly = (i * 55).toFixed(0);
      const midTicks = [];
      for (let m = Math.ceil(r.lo); m <= Math.floor(r.hi); m++) {
        const xm = xMap(m);
        if (xm > x1 + 4 && xm < x2 - 4) {
          midTicks.push(`<line x1="${xm.toFixed(1)}" y1="${y - 3.5}" x2="${xm.toFixed(1)}" y2="${y + 3.5}" stroke="${r.col}" stroke-width="1"/>`);
        }
      }
      return `
        <g class="lc-item" data-info-title="${r.label}（${r.val}）" data-info-body="${r.note}" data-hero="${r.hero ? "1" : "0"}">
          <rect x="0" y="${y - 14}" width="460" height="28" fill="transparent"/>
          <line x1="0" y1="${y + 15}" x2="460" y2="${y + 15}" stroke="#23221E" stroke-width="0.6"/>
          <text x="0" y="${y + 3.5}" fill="${r.hero ? "#F0EFEB" : "#C8C6BC"}" font-size="10.8" font-weight="${r.hero ? "700" : "500"}">${r.label}</text>
          <line x1="118" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="#2F2E29" stroke-width="0.75"/>
          <line class="lc-draw" style="animation-delay:${dly}ms" pathLength="1" x1="${x1.toFixed(1)}" y1="${y}" x2="${x2.toFixed(1)}" y2="${y}" stroke="${r.col}" stroke-width="${r.hero ? "2.6" : "2"}" stroke-linecap="round"/>
          ${midTicks.join("")}
          ${isRange ? `<circle class="lc-pop" style="animation-delay:${Number(dly) + 90}ms" cx="${x1.toFixed(1)}" cy="${y}" r="3" fill="#1C1C1A" stroke="${r.col}" stroke-width="1.5"/>` : ""}
          ${r.hero ? `<circle class="lc-fade" style="animation-delay:${Number(dly) + 180}ms" cx="${x2.toFixed(1)}" cy="${y}" r="8.5" fill="none" stroke="rgba(245,87,47,0.36)" stroke-width="1"/>` : ""}
          <circle class="lc-pop" style="animation-delay:${Number(dly) + 140}ms" cx="${x2.toFixed(1)}" cy="${y}" r="${r.hero ? "4.3" : "3.4"}" fill="${r.col}"/>
          <text x="458" y="${y + 3.5}" text-anchor="end" fill="${r.hero ? "#F5572F" : "#D6D4CC"}" font-size="10.2" font-weight="800" class="mono">${r.val}</text>
        </g>
      `;
    }).join("");

    return `<svg class="viz-svg" viewBox="0 0 460 258">${gridSvg}${gateSvg}${rowsSvg}</svg>`;
  }

  function buildB2Svg() {
    const layers = [
      { id: "l1", code: "L1", name: "表层操作视频", sub: "硬件降价 · 加速普及", y: 28, filled: 24, total: 24, col: "#6D6C66", tag: "供给泛滥", note: "表层遥操与第一视角视频随采集硬件降价迅速商品化，很难建立长期壁垒。" },
      { id: "l2", code: "L2", name: "常规传感器测量", sub: "万小时开源释放", y: 69, filled: 16, total: 24, col: "#8C8A83", tag: "开源增多", note: "常规关节状态与力矩流随着开源数据集增多快速扩散，公开可得性越来越高。" },
      { id: "l3", code: "L3", name: "因果干预数据", sub: "主动改工艺 / 抓取变量", y: 129, filled: 6, total: 24, col: "#D8D6CE", tag: "主动实验", note: "需要主动改变工艺参数或物理接触条件才能测出因果边界，无法靠被动录像替代。" },
      { id: "l4", code: "L4", name: "失败实验记录", sub: "论文发表偏差之外", y: 175, special: "fail97", col: "#B4B2A9", tag: "97% 未公开", note: "50 枚圆点各代表 2% 实验：48 枚空心圆为从未公开发表的失败实验，仅约 3% 见诸论文。" },
      { id: "l5", code: "L5", name: "专家异常判读", sub: "仪器与湿实验隐性经验", y: 222, filled: 1, total: 24, col: "#F5572F", hero: true, tag: "不出域共建", note: "最稀缺层级：受限于医院、药企产权与保密边界，只能数据不出实验室定向共建或高通量现产。" }
    ];

    const horizon = `
      <line x1="0" y1="98" x2="460" y2="98" stroke="#F5572F" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.82"/>
      <text x="192" y="108.5" fill="#F5572F" font-size="8.8" font-weight="700" class="mono">▼ 物理时间分界 · 以下三层算力无法压缩真实实验周期</text>
    `;

    const rowsSvg = layers.map((ly, idx) => {
      let dots = "";
      if (ly.special === "fail97") {
        for (let i = 0; i < 50; i++) {
          const row = Math.floor(i / 25);
          const col = i % 25;
          const cx = 194 + col * 7.55;
          const cy = ly.y - 4 + row * 11;
          const isPub = i >= 48;
          dots += isPub
            ? `<circle class="lc-pop" style="animation-delay:${220 + i * 5}ms" cx="${cx.toFixed(1)}" cy="${cy}" r="2.5" fill="#F0EFEB"/>`
            : `<circle class="lc-pop" style="animation-delay:${180 + i * 4}ms" cx="${cx.toFixed(1)}" cy="${cy}" r="2.2" fill="none" stroke="#8C8A83" stroke-width="1"/>`;
        }
      } else {
        for (let i = 0; i < ly.total; i++) {
          const row = Math.floor(i / 12);
          const col = i % 12;
          const cx = 195 + col * 16.5;
          const cy = ly.y - 4 + row * 11;
          const isOn = i < ly.filled;
          if (ly.hero && i === 0) {
            dots += `
              <circle class="lc-fade" style="animation-delay:420ms" cx="${cx.toFixed(1)}" cy="${cy}" r="7.5" fill="none" stroke="rgba(245,87,47,0.45)" stroke-width="0.9"/>
              <circle class="lc-pop" style="animation-delay:340ms" cx="${cx.toFixed(1)}" cy="${cy}" r="3.8" fill="#F5572F"/>
            `;
          } else if (isOn) {
            dots += `<circle class="lc-pop" style="animation-delay:${idx * 65 + i * 8}ms" cx="${cx.toFixed(1)}" cy="${cy}" r="${idx < 2 ? "2.4" : "2.9"}" fill="${ly.col}" opacity="${idx < 2 ? "0.75" : "0.95"}"/>`;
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
        </g>
      `;
    }).join("");

    return `<svg class="viz-svg" viewBox="0 0 460 252">${horizon}${rowsSvg}</svg>`;
  }

  function buildB3Svg() {
    const segs = [
      { id: "s1", name: "业务应用", count: "810 项", pct: "39.6%", ticks: 40, col: "#F5572F", hero: true, sub: "真正买具体任务产出", lx: 344, ly: 48, anchor: "start", midDeg: -18, note: "真正为业务产出买单的项目仅占四成；高复购集中于高频、跨网点可复制、责任明确的流程。" },
      { id: "s2", name: "能力建设", count: "483 项", pct: "23.6%", ticks: 24, col: "#E8E6DF", sub: "平台、算力与工具底座", lx: 344, ly: 176, anchor: "start", midDeg: 97, note: "近四分之一预算用于搭建底层算力集群、知识库与平台工具，旧四层分法常把这部分错算进应用。" },
      { id: "s3", name: "人才培养", count: "312 项", pct: "15.2%", ticks: 15, col: "#8D8B84", sub: "高校教学与实训室", lx: 116, ly: 176, anchor: "end", midDeg: 168, note: "高校 AI 实训室与课程建设类采购，与企业生产系统的付费与续费逻辑完全不同。" },
      { id: "s4", name: "信息不足", count: "442 项", pct: "21.6%", ticks: 21, col: "#4F4E49", sub: "公开明细颗粒度不足", lx: 116, ly: 48, anchor: "end", midDeg: 232, note: "公告未披露细项，避免在缺乏证据时强行归类，需结合二次调研补齐采购明细。" }
    ];

    const cx = 230, cy = 114, rIn = 52, rOut = 74;
    let cursor = 0;
    const dialGroups = segs.map((s) => {
      const lines = [];
      for (let k = 0; k < s.ticks; k++) {
        const idx = cursor + k;
        const deg = -90 + idx * 3.6;
        const isMajor = k === 0 || idx % 10 === 0;
        const [x1, y1] = pol(cx, cy, rIn, deg);
        const [x2, y2] = pol(cx, cy, isMajor ? rOut + 4 : rOut, deg);
        lines.push(`<line class="lc-fade" style="animation-delay:${idx * 7}ms" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${s.col}" stroke-width="${s.hero ? "1.9" : "1.5"}" stroke-linecap="round"/>`);
      }
      cursor += s.ticks;

      const [px, py] = pol(cx, cy, rOut + 7, s.midDeg);
      const elbowX = s.anchor === "start" ? s.lx - 8 : s.lx + 8;
      const leader = `
        <polyline points="${px.toFixed(1)},${py.toFixed(1)} ${elbowX},${s.ly - 4} ${s.anchor === "start" ? s.lx - 4 : s.lx + 4},${s.ly - 4}" fill="none" stroke="${s.hero ? "rgba(245,87,47,0.55)" : "#3C3B36"}" stroke-width="0.8"/>
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${s.col}"/>
      `;
      const lbl = `
        <text x="${s.lx}" y="${s.ly - 1}" text-anchor="${s.anchor}" fill="${s.hero ? "#F5572F" : "#F0EFEB"}" font-size="11.5" font-weight="800" class="mono">${s.pct}</text>
        <text x="${s.lx}" y="${s.ly + 13}" text-anchor="${s.anchor}" fill="#D6D4CC" font-size="10.5" font-weight="600">${s.name} · ${s.count}</text>
        <text x="${s.lx}" y="${s.ly + 25}" text-anchor="${s.anchor}" fill="#76756E" font-size="9">${s.sub}</text>
      `;
      return `
        <g class="lc-item" data-info-title="${s.name}：${s.count}（${s.pct}）" data-info-body="${s.note}" data-center-val="${s.count}" data-center-lbl="${s.name} · ${s.pct}" data-hero="${s.hero ? "1" : "0"}">
          ${lines.join("")}
          ${leader}
          ${lbl}
        </g>
      `;
    }).join("");

    const footerTrack = `
      <line x1="16" y1="224" x2="444" y2="224" stroke="#2A2925" stroke-width="0.75"/>
      <text x="230" y="241" text-anchor="middle" fill="#B4B2A9" font-size="9.8" font-weight="600">
        持续复购路径：私有基准出题 → 线上轨迹回收 → 同策略蒸馏（OPD）
      </text>
    `;

    return `
      <svg class="viz-svg" viewBox="0 0 460 250">
        <circle cx="${cx}" cy="${cy}" r="${rIn - 6}" fill="none" stroke="#292824" stroke-width="0.75" stroke-dasharray="2 3"/>
        ${dialGroups}
        <text id="b3-c-val" x="${cx}" y="${cy + 3}" text-anchor="middle" fill="#F0EFEB" font-size="22" font-weight="800" class="mono">2,047</text>
        <text id="b3-c-lbl" x="${cx}" y="${cy + 19}" text-anchor="middle" fill="#8F8E88" font-size="9.2">公开招标样本</text>
        ${footerTrack}
      </svg>
    `;
  }

  function buildB4Svg() {
    /* Left: Countable-Rung Waterfall (1 rung = 5%) | Right: Lupi Gateway Hairline Threads */
    const yBase = 206;
    const unitPx = 1.65; // 100% = 165px
    const yAt = (pct) => yBase - pct * unitPx;

    function rungStack(x, loPct, hiPct, col, outline, baseDelay) {
      const n = Math.max(1, Math.round((hiPct - loPct) / 5));
      const yTop = yAt(hiPct);
      const yBot = yAt(loPct);
      const pitch = (yBot - yTop) / n;
      const h = Math.max(3.6, pitch - 2.3);
      let out = "";
      for (let i = 0; i < n; i++) {
        const y = yBot - (i + 1) * pitch + 1.1;
        out += outline
          ? `<rect class="lc-fade" style="animation-delay:${baseDelay + i * 24}ms" x="${x - 16}" y="${y.toFixed(1)}" width="32" height="${h.toFixed(1)}" rx="1.2" fill="none" stroke="${col}" stroke-width="1"/>`
          : `<rect class="lc-fade" style="animation-delay:${baseDelay + i * 24}ms" x="${x - 16}" y="${y.toFixed(1)}" width="32" height="${h.toFixed(1)}" rx="1.2" fill="${col}"/>`;
      }
      return out;
    }

    const cols = [
      { id: "c1", x: 32, lo: 0, hi: 100, col: "#4F4E49", lbl: "总营收", val: "100%", note: "公开招股书基准口径：以总营收为 100%，向下逐层拆出交付成本与真实算力费用。" },
      { id: "c2", x: 92, lo: 85.4, hi: 100, col: "#8F8E88", outline: true, lbl: "交付成本", val: "-14.6%", note: "仅计入已收费服务的推理交付成本，未包含庞大的前沿模型训练与研发集群投入。" },
      { id: "c3", x: 152, lo: 0, hi: 85.4, col: "#E8E6DF", lbl: "会计毛利", val: "85.4%", note: "表面上看有 85.4% 高毛利，但研发训练与临时高价补购算力都在这条线之外。" },
      { id: "c4", x: 214, lo: 28.8, hi: 85.4, col: "#F5572F", hero: true, lbl: "全部算力费用", val: "-56.6%", note: "全部计算费用占营收 56.6%，且表外仍背负长期算力承诺；需求超预期时临时补购会直接吞噬利润。" }
    ];

    const bridges = `
      <line x1="12" y1="${yBase}" x2="246" y2="${yBase}" stroke="#383732" stroke-width="0.9"/>
      <line x1="48" y1="${yAt(100).toFixed(1)}" x2="76" y2="${yAt(100).toFixed(1)}" stroke="#4A4944" stroke-width="0.75" stroke-dasharray="2 2"/>
      <line x1="108" y1="${yAt(85.4).toFixed(1)}" x2="198" y2="${yAt(85.4).toFixed(1)}" stroke="#4A4944" stroke-width="0.75" stroke-dasharray="2 2"/>
      <line x1="194" y1="${yAt(28.8).toFixed(1)}" x2="236" y2="${yAt(28.8).toFixed(1)}" stroke="rgba(245,87,47,0.65)" stroke-width="0.9" stroke-dasharray="2 2"/>
      <text x="214" y="${(yAt(28.8) + 14).toFixed(1)}" text-anchor="middle" fill="#A8A69E" font-size="8.8" font-weight="600" class="mono">余 28.8%</text>
      <text x="12" y="244" fill="#7D7C75" font-size="9">表外压力：数千亿美元长期算力采购承诺</text>
    `;

    const wfSvg = cols.map((c, idx) => `
      <g class="lc-item" data-info-title="${c.lbl}（${c.val}）" data-info-body="${c.note}" data-hero="${c.hero ? "1" : "0"}">
        <rect x="${c.x - 24}" y="22" width="48" height="205" fill="transparent"/>
        ${rungStack(c.x, c.lo, c.hi, c.col, c.outline, idx * 90)}
        <text x="${c.x}" y="${(yAt(c.hi) - 7).toFixed(1)}" text-anchor="middle" fill="${c.hero ? "#F5572F" : "#F0EFEB"}" font-size="10" font-weight="800" class="mono">${c.val}</text>
        <text x="${c.x}" y="${yBase + 15}" text-anchor="middle" fill="${c.hero ? "#F0EFEB" : "#9E9C94"}" font-size="9.5" font-weight="${c.hero ? "700" : "500"}">${c.lbl}</text>
      </g>
    `).join("");

    /* Right: Gateway Thread Split */
    const threadIn = [-16, -10, -4, 2, 8, 14].map((dy, i) =>
      `<path class="lc-draw" style="animation-delay:${220 + i * 35}ms" pathLength="1" d="M 284 ${124 + dy} C 314 ${124 + dy}, 322 ${124 + dy * 0.25}, 348 124" fill="none" stroke="#8C8A83" stroke-width="0.85" opacity="0.65"/>`
    ).join("");

    const threadA = [-8, -4, 0, 4, 8].map((dy, i) =>
      `<path class="lc-draw" style="animation-delay:${360 + i * 40}ms" pathLength="1" d="M 358 122 C 384 ${118 + dy * 0.4}, 392 ${74 + dy}, 424 ${74 + dy}" fill="none" stroke="#E8E6DF" stroke-width="1" opacity="${(0.55 + i * 0.08).toFixed(2)}"/>`
    ).join("");

    const threadB = [-6, -2, 2, 6].map((dy, i) =>
      `<path class="lc-draw" style="animation-delay:${420 + i * 45}ms" pathLength="1" d="M 358 126 C 384 ${132 + dy * 0.4}, 392 ${178 + dy}, 424 ${178 + dy}" fill="none" stroke="#F5572F" stroke-width="1.05" stroke-dasharray="3 2.5" opacity="${(0.65 + i * 0.08).toFixed(2)}"/>`
    ).join("");

    const gwSvg = `
      <line x1="264" y1="18" x2="264" y2="244" stroke="#2B2A26" stroke-width="0.85"/>
      <text x="278" y="22" fill="#8F8E88" font-size="9.5" font-weight="700" class="mono">自建网关切流路径</text>
      ${threadIn}
      <text x="278" y="96" fill="#C8C6BC" font-size="9.8" font-weight="600">研发调用</text>
      <text x="278" y="108" fill="#6F6E68" font-size="8.5">代码 / 单测最稳</text>

      <g class="lc-item" data-info-title="客户自建统一转发网关" data-info-body="大客户普遍自建 API 网关统一转发，单纯靠价格折扣很容易在数日内被平滑切流。">
        <circle cx="353" cy="124" r="10" fill="#1C1C1A" stroke="#F0EFEB" stroke-width="1.4"/>
        <circle cx="353" cy="124" r="3" fill="#F0EFEB"/>
        <text x="353" y="146" text-anchor="middle" fill="#F0EFEB" font-size="9.5" font-weight="700">自建网关</text>
      </g>

      <g class="lc-item" data-info-title="供应商 A · 缓存与协议绑定" data-info-body="用上下文缓存、工具链权限与年度阶梯保底协议绑定工作流，才能把留存做稳。">
        ${threadA}
        <circle cx="428" cy="74" r="4" fill="#F0EFEB"/>
        <text x="428" y="54" text-anchor="end" fill="#F0EFEB" font-size="10" font-weight="700">供应商 A</text>
        <text x="428" y="65" text-anchor="end" fill="#9E9C94" font-size="8.6">缓存 + 年度保底</text>
      </g>

      <g class="lc-item" data-info-title="供应商 B · 低价无感切流" data-info-body="缺乏工作流绑定时，一旦别家降价或限流，网关数日内即可把主力流量切走。" data-hero="1">
        ${threadB}
        <circle cx="428" cy="178" r="4.2" fill="#1C1C1A" stroke="#F5572F" stroke-width="1.8"/>
        <text x="428" y="199" text-anchor="end" fill="#F5572F" font-size="10" font-weight="700">供应商 B</text>
        <text x="428" y="210" text-anchor="end" fill="#9E9C94" font-size="8.6">数日内低价切流</text>
      </g>
    `;

    return `<svg class="viz-svg" viewBox="0 0 460 254">${bridges}${wfSvg}${gwSvg}</svg>`;
  }

  function buildB5Svg() {
    const pts = [
      { id: "p1", name: "谐波减速器龙头", x: 102, y: 44, r: 4.5, hollow: true, col: "#9B9991", lx: 112, ly: 43, anchor: "start", note: "图 017：核心壁垒在薄壁柔轮钢材疲劳寿命与热处理，研发极少用云端 GPU，系统自动降权。" },
      { id: "p2", name: "精密丝杠制造", x: 146, y: 78, r: 3.8, hollow: true, col: "#7A7972", lx: 156, ly: 81, anchor: "start", note: "高精度加工与设备良率驱动，硬件毛利高但几乎不产生持续云训练开销。" },
      { id: "p3", name: "关联方互采冲量单", x: 96, y: 168, r: 4.2, hollow: true, col: "#76756E", dashed: true, lx: 106, ly: 171, anchor: "start", note: "图 113：核对终端开机日志与分期回款，筛除共同投资方互采与压货，仅配弹性资源。" },
      { id: "p4", name: "通用产线集成商", x: 196, y: 144, r: 3.8, col: "#7F7E77", lx: 196, ly: 132, anchor: "middle", note: "偏传统系统集成与单项目交付，算力复购弹性有限。" },
      { id: "p5", name: "灵巧手空载演示", x: 274, y: 164, r: 4.2, col: "#9E9C94", lx: 274, ly: 181, anchor: "middle", note: "图 035：空载比划顺畅不代表产线可用，需重点核查受载温升、磨损与连续作业时长。" },
      { id: "p6", name: "纯视觉演示团队", x: 344, y: 140, r: 4.5, col: "#C8C6BC", lx: 344, ly: 127, anchor: "middle", note: "图 073：画面逼真不等于物理准确，需核验算力是花在演示观感还是降真机碰撞率。" },
      { id: "p7", name: "物理仿真数据引擎", x: 356, y: 74, r: 5.2, col: "#F5572F", hero: true, lx: 344, ly: 77, anchor: "end", note: "S 级优先：持续高密度物理仿真与合成接触数据生产，稳定消耗多机 GPU 集群。" },
      { id: "p8", name: "具身基座大模型", x: 410, y: 42, r: 6.4, col: "#F5572F", hero: true, halo: true, lx: 398, ly: 45, anchor: "end", note: "S 级核心目标：VLA 与真机闭环训练团队，随模型参数与实测规模持续扩容主力卡池。" }
    ];

    const floorY = 212;
    const xTicks = [70, 120, 170, 220, 270, 320, 370, 420].map((tx) =>
      `<line x1="${tx}" y1="${floorY}" x2="${tx}" y2="${floorY + 4}" stroke="#3F3E38" stroke-width="0.8"/>`
    ).join("");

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
      <text x="243" y="236" fill="#7D7C75" font-size="9.5" text-anchor="middle">真实云端 GPU 训练与仿真消耗 →</text>
    `;

    const dotsSvg = pts.map((p, i) => `
      <g class="lc-item" data-info-title="${p.name}" data-info-body="${p.note}" data-hero="${p.hero ? "1" : "0"}">
        <line class="lc-draw" style="animation-delay:${i * 45}ms" pathLength="1" x1="${p.x}" y1="${p.y + p.r + 1}" x2="${p.x}" y2="${floorY}" stroke="${p.hero ? "rgba(245,87,47,0.48)" : "#3C3B36"}" stroke-width="${p.hero ? "1" : "0.75"}" ${p.dashed ? 'stroke-dasharray="2 2"' : ""}/>
        <circle cx="${p.x}" cy="${floorY}" r="1.6" fill="${p.hero ? "#F5572F" : "#55544E"}"/>
        ${p.halo ? `<circle class="lc-fade" style="animation-delay:420ms" cx="${p.x}" cy="${p.y}" r="12" fill="none" stroke="rgba(245,87,47,0.35)" stroke-width="0.9"/>` : ""}
        <circle class="lc-pop" style="animation-delay:${90 + i * 50}ms" cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${p.hollow ? "#1C1C1A" : p.col}" stroke="${p.col}" stroke-width="${p.hollow ? "1.6" : "0"}"/>
        <text x="${p.lx}" y="${p.ly}" text-anchor="${p.anchor}" fill="${p.hero ? "#F0EFEB" : "#B8B6AE"}" font-size="${p.hero ? "10.2" : "9.4"}" font-weight="${p.hero ? "700" : "500"}">${p.name}</text>
      </g>
    `).join("");

    return `<svg class="viz-svg" viewBox="0 0 460 246">${frame}${dotsSvg}</svg>`;
  }

  function buildB6Svg(filterMode = "all") {
    const peakX = 156, peakY = 82, endX = 368, baseY = 204;

    /* 5 improving paths (1 top frontier in Wire #F5572F + 4 ivory) */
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
          <path class="lc-draw" style="animation-delay:${220 + i * 55}ms" pathLength="1" d="M ${peakX} ${peakY} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX} ${ty}" fill="none" stroke="${isTop ? "#F5572F" : "#DCDAD2"}" stroke-width="${isTop ? "2.1" : "1.15"}" opacity="${isTop ? "1" : "0.72"}"/>
          ${isTop ? `<circle class="lc-fade" style="animation-delay:640ms" cx="${endX}" cy="${ty}" r="7" fill="none" stroke="rgba(245,87,47,0.4)" stroke-width="0.9"/>` : ""}
          <circle class="lc-pop" style="animation-delay:${520 + i * 40}ms" cx="${endX}" cy="${ty}" r="${isTop ? "3.4" : "2.2"}" fill="${isTop ? "#F5572F" : "#F0EFEB"}"/>
        </g>
      `;
    }).join("");

    /* All 18 degrading trajectories — 1 hairline = 1 real benchmark run */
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
          <path class="lc-draw" style="animation-delay:${260 + i * 26}ms" pathLength="1" d="M ${peakX} ${peakY} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${endX} ${ty.toFixed(1)}" fill="none" stroke="#85837C" stroke-width="0.88" opacity="${op}"/>
          <circle class="lc-pop" style="animation-delay:${560 + i * 18}ms" cx="${endX}" cy="${ty.toFixed(1)}" r="1.8" fill="#1C1C1A" stroke="#85837C" stroke-width="0.9"/>
        </g>
      `;
    }).join("");

    const prePts = [[36, 182], [62, 162], [86, 138], [110, 120], [134, 98], [peakX, peakY]];
    const preBeads = prePts.slice(0, -1).map(([px, py], i) =>
      `<circle class="lc-pop" style="animation-delay:${i * 40}ms" cx="${px}" cy="${py}" r="2" fill="#8F8E88"/>`
    ).join("");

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

      <!-- Right editorial brackets -->
      <path d="M 378 30 L 383 30 L 383 74 L 378 74" fill="none" stroke="#F5572F" stroke-width="1"/>
      <text x="389" y="50" fill="#F5572F" font-size="11.5" font-weight="800" class="mono">5 条提升</text>
      <text x="389" y="64" fill="#9E9C94" font-size="9" class="mono">22% · 继续优化</text>

      <path d="M 378 98 L 383 98 L 383 194 L 378 194" fill="none" stroke="#6E6D66" stroke-width="1"/>
      <text x="389" y="144" fill="#D6D4CC" font-size="11.5" font-weight="800" class="mono">18 条退化</text>
      <text x="389" y="158" fill="#85837C" font-size="9" class="mono">78% · 越改越差</text>
    `;

    return `<svg class="viz-svg" viewBox="0 0 460 232">${axis}${downPaths}${upPaths}</svg>`;
  }

  const THESIS_VIZ = {
    b1: {
      title: "训练数据成交价横跨 4 个数量级，壁垒集中在 $200 以上的专家与环境层",
      sub: '对数刻度 · <span class="u-ink">○</span> 区间下限 · <span class="u-ink">●</span> 区间上限 · <span class="u-hero">橙色</span> = 最高壁垒层级',
      defaultReadout: "<strong>关键结论</strong>海外年外采约 55–80 亿美元，国内流向外部的高阶预算仅约 10–20 亿元，存在明显估值倒挂；悬停任意一行看定价逻辑。",
      source: "LOG RANGE LADDER · PUBLIC DEALS 2026",
      build: () => buildB1Svg()
    },
    b2: {
      title: "五层物理与 AI4S 数据中，真正稀缺集中在算力无法压缩的底层三层",
      sub: '点数代表公开可得供给密度 · L4 每点 = 2% 实验（<span class="u-ink">○</span> 未公开失败 · <span class="u-ink">●</span> 已发表）· <span class="u-hero">橙点</span> = 不出域共建',
      defaultReadout: "<strong>关键结论</strong>表层视频随硬件降价迅速普及；真实壁垒在因果干预、97% 未发表失败实验与专家判读。悬停各层看获取方式。",
      source: "UNIT DENSITY MATRIX · 1,100+ BIOTECH AUDIT",
      build: () => buildB2Svg()
    },
    b3: {
      title: "逐条核对 2,047 个 Agent 招标后，真正买具体业务产出的占 39.6%",
      sub: '1 刻度 = 1%（共 100 刻度）· <span class="u-hero">橙色 40 刻度</span> = 业务应用（810 项）· 悬停任意弧段更新中心读数',
      defaultReadout: "<strong>关键结论</strong>旧四层分法常把高校实训与底层平台错计入应用；真正高复购需满足高频、跨网点复制与责任明确。",
      source: "100-TICK RADIAL DIAL · 2,047 PUBLIC TENDERS",
      build: () => buildB3Svg()
    },
    b4: {
      title: "85.4% 会计毛利之外压着 56.6% 全算力费用，且自建网关数日可切流",
      sub: '左：每格 = 5% 营收 · <span class="u-hero">橙色阶梯</span> = 全算力费用冲击 · 右：自建网关流量分发与切流风险',
      defaultReadout: "<strong>关键结论</strong>研发写代码与单测付费最稳，但必须用上下文缓存与年度阶梯保底绑定，防范统一网关低价切流。",
      source: "RUNG WATERFALL + THREADS · S-1 FILINGS 2026",
      build: () => buildB4Svg()
    },
    b5: {
      title: "硬件高毛利不等于高云消耗：按 135 幅图解规则自动筛选 S 级算力团队",
      sub: '每点向底轴垂落导轨线 · <span class="u-ink">○</span> 自动降权/限配 · <span class="u-ink">●</span> 核验观察 · <span class="u-hero">橙色</span> = S 级优先集群',
      defaultReadout: "<strong>关键结论</strong>精密减速器等高毛利零件厂极少用云端 GPU 训练，系统自动降权，把精力集中到物理仿真与基座团队。",
      source: "PLUMB-LINE SCATTER · 135 ROBOTICS PLATES",
      build: () => buildB5Svg()
    },
    b6: {
      title: "RSI 公开基准实测：高点后继续探索的 23 条路径里，有 18 条最终退化",
      sub: '1 条发丝线 = 1 条真实实验轨迹（共 23 条）· <span class="u-hero">橙线</span> = 最优提升路径 · 灰线 = 18 条退化（78%）',
      defaultReadout: "<strong>关键结论</strong>AI 跑实验与改代码进步极快，但挑研究方向与判断何时停止仍靠人；适合在课题组与首轮按训练任务提前切入。",
      source: "23-TRAJECTORY FAN · EMPIRICAL BENCHMARK",
      filters: [
        { k: "all", lbl: "全部 23" },
        { k: "up", lbl: "提升 5" },
        { k: "down", lbl: "退化 18" }
      ],
      build: (mode) => buildB6Svg(mode)
    }
  };

  let curBattle = "b1";
  let curB6Filter = "all";
  const battlePeek = document.getElementById("battle-peek");
  const battleTabs = [...document.querySelectorAll(".battle-tab[data-battle]")];

  function bindVizInteractions(viz) {
    if (!battlePeek) return;
    const svg = battlePeek.querySelector(".viz-svg");
    const readoutEl = battlePeek.querySelector("#viz-readout");
    const items = [...battlePeek.querySelectorAll(".viz-svg .lc-item")];
    const b3Val = battlePeek.querySelector("#b3-c-val");
    const b3Lbl = battlePeek.querySelector("#b3-c-lbl");

    items.forEach((g) => {
      g.addEventListener("mouseenter", () => {
        svg?.classList.add("has-focus");
        items.forEach((x) => x.classList.toggle("is-hl", x === g));
        const t = g.dataset.infoTitle;
        const b = g.dataset.infoBody;
        const isHero = g.dataset.hero === "1";
        if (readoutEl && t && b) {
          readoutEl.innerHTML = `<strong class="${isHero ? "r-accent" : ""}">${t}</strong>${b}`;
        }
        if (b3Val && g.dataset.centerVal) {
          b3Val.textContent = g.dataset.centerVal;
          b3Val.setAttribute("fill", isHero ? "#F5572F" : "#F0EFEB");
          if (b3Lbl) b3Lbl.textContent = g.dataset.centerLbl || "";
        }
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

    battlePeek.querySelector("#viz-replay")?.addEventListener("click", () => {
      renderBattle();
    });

    battlePeek.querySelectorAll("[data-viz-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        curB6Filter = btn.dataset.vizFilter;
        renderBattle();
      });
    });
  }

  function renderBattle() {
    const item = D.battles[curBattle];
    const viz = THESIS_VIZ[curBattle];
    if (!item || !viz || !battlePeek) return;
    const lang = getLang();
    const rawBody = lang === "zh" ? item.bodyZh : item.bodyEn;
    const bodyHtml = rawBody
      .split(/\n\n+/)
      .map((para) => `<p>${para}</p>`)
      .join("");
    const filterHtml = viz.filters
      ? viz.filters.map((f) => `<button type="button" class="viz-chip mono ${curB6Filter === f.k ? "is-on" : ""}" data-viz-filter="${f.k}">${f.lbl}</button>`).join("")
      : "";
    battlePeek.innerHTML = `
      <div class="battle-copy-col">
        <small class="mono">${lang === "zh" ? item.metaZh : item.metaEn}</small>
        <h3>${lang === "zh" ? item.titleZh : item.titleEn}</h3>
        <div class="battle-body">${bodyHtml}</div>
        <div class="res">${item.resultZh}</div>
      </div>
      <div class="battle-viz-col">
        <div>
          <div class="viz-head">
            <h4>${viz.title}</h4>
            <div class="viz-controls">
              <button id="viz-replay" class="viz-chip mono" type="button" title="重播图表动效">↻</button>
            </div>
          </div>
          <p class="viz-sub">${viz.sub}</p>
          ${filterHtml ? `<div class="viz-filter-row">${filterHtml}</div>` : ""}
        </div>
        <div class="viz-stage">
          ${viz.build(curB6Filter)}
        </div>
        <div>
          <div id="viz-readout" class="viz-readout">${viz.defaultReadout}</div>
          <div class="viz-source mono">
            <span>${viz.source}</span>
            <span>HOVER TO INSPECT</span>
          </div>
        </div>
      </div>
    `;
    battleTabs.forEach((n) => n.classList.toggle("is-active", n.dataset.battle === curBattle));
    bindVizInteractions(viz);
  }

  battleTabs.forEach((n) => {
    const activate = () => {
      if (curBattle === n.dataset.battle) return;
      curBattle = n.dataset.battle;
      curB6Filter = "all";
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
