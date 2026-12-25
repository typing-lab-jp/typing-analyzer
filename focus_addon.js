(function () {
  "use strict";

  const FOCUS_STORAGE_KEY = "typing_focus_enabled";
  let focusEnabled = localStorage.getItem(FOCUS_STORAGE_KEY) !== "false";

  function injectFocusStyles() {
    if (document.getElementById("focus-addon-style")) return;
    const style = document.createElement("style");
    style.id = "focus-addon-style";
    style.textContent = `
      header, .ctr, .mt, .an, #addon-bar, #online-bar, #online-lb-panel, #addon-graph-panel {
        transition: opacity 0.35s ease, filter 0.35s ease;
      }
      body.zen-typing-active header,
      body.zen-typing-active .ctr,
      body.zen-typing-active .mt,
      body.zen-typing-active .an,
      body.zen-typing-active #addon-bar,
      body.zen-typing-active #online-bar,
      body.zen-typing-active #online-lb-panel,
      body.zen-typing-active #addon-graph-panel {
        opacity: 0.12;
        pointer-events: none;
      }
      body.zen-typing-active #bStart {
        opacity: 1 !important;
        pointer-events: auto !important;
      }
      .t3 {
        color: #79c0ff;
        opacity: 0.72;
        border-bottom: 1px dashed rgba(88, 166, 255, 0.45);
      }
      #box.hit-pulse {
        border-color: rgba(88, 166, 255, 0.75);
        box-shadow: 0 0 18px rgba(88, 166, 255, 0.12);
      }
    `;
    document.head.appendChild(style);
  }

  function injectFocusToggleButton() {
    const ctr = document.querySelector(".ctr");
    const resetBtn = document.getElementById("bRs");
    if (!ctr || document.getElementById("bFocus")) return;

    const btnFocus = document.createElement("button");
    btnFocus.id = "bFocus";
    btnFocus.type = "button";

    const updateBtnLabel = () => {
      btnFocus.textContent = `集中モード: ${focusEnabled ? "ON" : "OFF"}`;
      btnFocus.classList.toggle("on", focusEnabled);
    };
    updateBtnLabel();

    btnFocus.addEventListener("click", (e) => {
      focusEnabled = !focusEnabled;
      localStorage.setItem(FOCUS_STORAGE_KEY, String(focusEnabled));
      updateBtnLabel();
      if (!focusEnabled) document.body.classList.remove("zen-typing-active");
      e.target.blur();
    });

    if (resetBtn) ctr.insertBefore(btnFocus, resetBtn);
    else ctr.appendChild(btnFocus);
  }

  function patchLookaheadRenderer() {
    const origRd = window.rd;
    if (typeof origRd !== "function") return;

    window.rd = function () {
      const S = window.S;
      const jpEl = document.getElementById("jp");
      const rmEl = document.getElementById("rm");
      if (!S || !S.cur || !jpEl || !rmEl) return origRd.apply(this, arguments);

      jpEl.textContent = `(${S.idx + 1}/${S.wl.length}) ${S.cur.j}`;
      const target = S.vr[0] || "";
      const len = S.tp.length;

      const typed = target.slice(0, len);
      const current = target[len] || "";
      const next = target[len + 1] || "";
      const rest = target.slice(len + 2);

      rmEl.innerHTML =
        `<span class="t1">${typed}</span>` +
        `<span class="t2">${current}</span>` +
        (next ? `<span class="t3">${next}</span>` : "") +
        rest;
    };
  }

  let pulseTimer = null;
  function bindFocusEvents() {
    const stageBox = document.getElementById("box");

    window.addEventListener("typing:start", () => {
      if (focusEnabled) document.body.classList.add("zen-typing-active");
    });

    window.addEventListener("typing:hit", () => {
      if (focusEnabled && window.S && window.S.run) {
        document.body.classList.add("zen-typing-active");
      }
      if (stageBox) {
        stageBox.classList.add("hit-pulse");
        clearTimeout(pulseTimer);
        pulseTimer = setTimeout(() => stageBox.classList.remove("hit-pulse"), 90);
      }
    });

    window.addEventListener("typing:finish", () => {
      document.body.classList.remove("zen-typing-active");
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "Escape") document.body.classList.remove("zen-typing-active");
    });
  }

  function initFocusAddon() {
    injectFocusStyles();
    injectFocusToggleButton();
    patchLookaheadRenderer();
    bindFocusEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFocusAddon);
  } else {
    initFocusAddon();
  }
})();

