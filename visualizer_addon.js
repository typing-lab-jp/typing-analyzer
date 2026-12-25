/**
 * ============================================================================
 * TYPING ANALYZER - 打鍵リズム波形ビジュアライザー & パネル切替アドオン
 * ============================================================================
 */
(function () {
  "use strict";

  const MAX_BARS = 52;
  const TARGET_FAST_MS = 95;
  const TARGET_NORMAL_MS = 140;

  let keyLogs = []; // { ms: number, isMiss: boolean, isFirst: boolean }
  let canvas = null;
  let ctx = null;
  let stabilityLabel = null;
  let rafId = null;

  // 1. スタイル定義の注入
  function injectStyles() {
    if (document.getElementById("visualizer-addon-style")) return;
    const style = document.createElement("style");
    style.id = "visualizer-addon-style";
    style.textContent = `
      .viz-wrap {
        margin-top: 14px;
        padding-top: 10px;
        border-top: 1px solid #21262d;
        text-align: left;
      }
      .viz-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 0.75rem;
        color: #8b949e;
        margin-bottom: 6px;
      }
      .viz-stability {
        font-weight: bold;
        color: #58a6ff;
      }
      .viz-stability.is-unstable {
        color: #f85149;
      }
      .viz-stability.is-good {
        color: #3fb950;
      }
      #vizCanvas {
        width: 100%;
        height: 54px;
        display: block;
        background: #0d1117;
        border: 1px solid #21262d;
        border-radius: 6px;
      }
      .panel-toggle-bar {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        margin-top: 4px;
      }
      .panel-toggle-btn {
        background: #161b22;
        color: #8b949e;
        border: 1px solid #30363d;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 0.8rem;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .panel-toggle-btn:hover {
        border-color: #58a6ff;
        color: #c9d1d9;
      }
      .panel-toggle-btn.is-active {
        background: #1f6feb;
        border-color: #58a6ff;
        color: #ffffff;
        font-weight: bold;
      }
      .panel-hidden {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  // 2. 波形UIの構築
  function setupVisualizerUI() {
    const stageBox = document.getElementById("box");
    if (!stageBox || document.getElementById("vizCanvas")) return;

    const wrap = document.createElement("div");
    wrap.className = "viz-wrap";
    wrap.addEventListener("click", e => e.stopPropagation());

    const header = document.createElement("div");
    header.className = "viz-header";

    const title = document.createElement("span");
    title.textContent = "〰 打鍵リズム波形（リアルタイム速度・安定度）";

    stabilityLabel = document.createElement("span");
    stabilityLabel.className = "viz-stability";
    stabilityLabel.textContent = "安定度: --% (--ms/打)";

    header.append(title, stabilityLabel);

    canvas = document.createElement("canvas");
    canvas.id = "vizCanvas";
    ctx = canvas.getContext("2d");

    wrap.append(header, canvas);
    stageBox.appendChild(wrap);

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    scheduleDraw();
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scheduleDraw();
  }

  // 3. 安定度（変動係数ベース）と平均打鍵速度の計算
  function updateStabilityMetrics() {
    if (!stabilityLabel) return;

    // 正常な打鍵間隔（2打目以降の正打）のみを抽出
    const intervals = keyLogs
      .filter(item => !item.isMiss && !item.isFirst && typeof item.ms === "number" && Number.isFinite(item.ms) && item.ms > 0)
      .map(item => item.ms);

    if (intervals.length < 2) {
      stabilityLabel.textContent = "安定度: --% (--ms/打)";
      stabilityLabel.classList.remove("is-unstable", "is-good");
      return;
    }

    const sum = intervals.reduce((acc, v) => acc + v, 0);
    const mean = sum / intervals.length;

    if (!Number.isFinite(mean) || mean <= 0) {
      stabilityLabel.textContent = "安定度: --% (--ms/打)";
      return;
    }

    const variance = intervals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / mean; // 変動係数

    // 実際のタイピングのばらつき（CV 0.25〜1.3）に最適化した計算式
    const rawScore = Math.round(Math.max(10, Math.min(100, (1.25 - cv * 0.75) * 100)));
    const avgMs = Math.round(mean);

    stabilityLabel.textContent = `安定度: ${rawScore}% (${avgMs}ms/打)`;
    stabilityLabel.classList.toggle("is-good", rawScore >= 75);
    stabilityLabel.classList.toggle("is-unstable", rawScore < 50);
  }

  // 4. Canvas描画処理
  function scheduleDraw() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      drawWaveform();
    });
  }

  function drawWaveform() {
    if (!canvas || !ctx) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width <= 0 || height <= 0) return;

    ctx.clearRect(0, 0, width, height);

    // 基準ガイドライン（100msライン）
    const guideY = Math.round(height * 0.35);
    ctx.strokeStyle = "rgba(88, 166, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, guideY);
    ctx.lineTo(width, guideY);
    ctx.stroke();

    if (!keyLogs.length) return;

    const recent = keyLogs.slice(-MAX_BARS);
    const gap = 2;
    const barWidth = Math.max(3, (width - gap * (MAX_BARS - 1)) / MAX_BARS);

    recent.forEach((entry, i) => {
      const x = i * (barWidth + gap);
      let barHeight = 6;
      let color = "#3fb950";

      if (entry.isMiss) {
        barHeight = Math.round(height * 0.22);
        color = "#f85149";
      } else if (entry.isFirst) {
        barHeight = Math.round(height * 0.45);
        color = "#58a6ff";
      } else {
        const ms = Math.max(30, Math.min(400, entry.ms || 120));
        const ratio = Math.max(0.2, Math.min(0.92, 1 - (ms - 40) / 360));
        barHeight = Math.round(height * ratio);

        if (ms <= TARGET_FAST_MS) {
          color = "#3fb950"; // 高速（緑）
        } else if (ms <= TARGET_NORMAL_MS) {
          color = "#58a6ff"; // 標準（青）
        } else {
          color = "#d29922"; // 遅延（黄）
        }
      }

      const y = height - barHeight;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, barWidth, barHeight);
    });
  }

  // 5. 下部パネル切替UIの構築（詳細グラフ / 自己ベスト / 世界ランキング）
  function setupPanelToggleUI() {
    const container = document.querySelector(".c");
    const metricsRow = document.querySelector(".mt");
    if (!container || !metricsRow || document.getElementById("panelToggleBar")) return;

    const toggleBar = document.createElement("div");
    toggleBar.id = "panelToggleBar";
    toggleBar.className = "panel-toggle-bar";
    metricsRow.insertAdjacentElement("afterend", toggleBar);

    const targets = [
      { id: "an-panel", selector: ".an", label: "📊 詳細グラフ", defaultOpen: true },
      { id: "local-rank", selector: "#local-ranking-box", label: "🏆 自己ベスト", defaultOpen: false },
      { id: "global-rank", selector: "#global-ranking-box", label: "🌐 世界ランキング", defaultOpen: false }
    ];

    setTimeout(() => {
      targets.forEach(cfg => {
        const el = document.querySelector(cfg.selector);
        if (!el) return;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "panel-toggle-btn";
        btn.textContent = cfg.label;

        const setVisible = (visible) => {
          el.classList.toggle("panel-hidden", !visible);
          btn.classList.toggle("is-active", visible);
        };

        setVisible(cfg.defaultOpen);

        btn.addEventListener("click", () => {
          const isCurrentlyHidden = el.classList.contains("panel-hidden");
          setVisible(isCurrentlyHidden);
          btn.blur();
        });

        toggleBar.appendChild(btn);
      });
    }, 150);
  }

  // 6. 本体カスタムイベントの購読
  window.addEventListener("typing:start", () => {
    keyLogs = [];
    updateStabilityMetrics();
    scheduleDraw();
  });

  window.addEventListener("typing:hit", (e) => {
    const detail = e.detail || {};
    const ms = Number(detail.intervalMs);
    keyLogs.push({
      ms: Number.isFinite(ms) && ms > 0 ? ms : 120,
      isMiss: false,
      isFirst: Boolean(detail.isFirstKey)
    });
    if (keyLogs.length > MAX_BARS * 2) {
      keyLogs = keyLogs.slice(-MAX_BARS);
    }
    updateStabilityMetrics();
    scheduleDraw();
  });

  window.addEventListener("typing:miss", () => {
    keyLogs.push({
      ms: 0,
      isMiss: true,
      isFirst: false
    });
    scheduleDraw();
  });

  // 初期化
  function init() {
    injectStyles();
    setupVisualizerUI();
    setupPanelToggleUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


