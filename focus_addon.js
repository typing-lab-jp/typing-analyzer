/**
 * ============================================================================
 * @fileoverview TYPING ANALYZER - 認知科学ベース・極限集中モード (focus_addon.js)
 * ============================================================================
 */
(function () {
  "use strict";

  const CONFIG = {
    DIM_OPACITY: 0.12,
    DIM_BLUR_PX: 1.5,
    LOOKAHEAD_CHARS: 2,
    TRANSITION_SEC: 0.25
  };

  function injectFocusStyles() {
    if (document.getElementById("cognitive-focus-style")) return;

    const style = document.createElement("style");
    style.id = "cognitive-focus-style";
    style.textContent =
      "header, .ctr, .mt, #panel-control-bar, #rhythm-visualizer-wrap, .an, #global-ranking-box, #local-ranking-box {" +
      "  transition: opacity " + CONFIG.TRANSITION_SEC + "s ease, filter " + CONFIG.TRANSITION_SEC + "s ease;" +
      "}" +
      "body.zen-typing-active header," +
      "body.zen-typing-active .ctr," +
      "body.zen-typing-active .mt," +
      "body.zen-typing-active #panel-control-bar," +
      "body.zen-typing-active #rhythm-visualizer-wrap," +
      "body.zen-typing-active .an," +
      "body.zen-typing-active #global-ranking-box," +
      "body.zen-typing-active #local-ranking-box {" +
      "  opacity: " + CONFIG.DIM_OPACITY + " !important;" +
      "  filter: blur(" + CONFIG.DIM_BLUR_PX + "px);" +
      "  pointer-events: none;" +
      "}" +
      "#box {" +
      "  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.1s ease;" +
      "}" +
      "body.zen-typing-active #box {" +
      "  border-color: #388bfd;" +
      "  box-shadow: 0 0 24px rgba(56, 139, 253, 0.12);" +
      "  background: #13171f !important;" +
      "}" +
      ".jp {" +
      "  color: #e6edf3;" +
      "  letter-spacing: 0.06em !important;" +
      "}" +
      ".rm {" +
      "  letter-spacing: 0.08em !important;" +
      "  color: #6e7681;" +
      "}" +
      ".rm .t1 {" +
      "  color: #30363d !important;" +
      "}" +
      ".rm .t2 {" +
      "  color: #79c0ff !important;" +
      "  background: rgba(56, 139, 253, 0.16);" +
      "  border-bottom: 2px solid #58a6ff;" +
      "  border-radius: 3px;" +
      "  padding: 0 2px;" +
      "  text-decoration: none !important;" +
      "}" +
      ".rm .t3 {" +
      "  color: #adbac7 !important;" +
      "}";

    document.head.appendChild(style);
  }

  function createSpan(className, text) {
    const span = document.createElement("span");
    if (className) span.className = className;
    span.textContent = text;
    return span;
  }

  function hookRenderDisplay() {
    const origRd = window.rd;
    if (typeof origRd !== "function") return;

    window.rd = function () {
      origRd();
      if (typeof S === "undefined" || !S.vr || !S.vr[0]) return;

      const rmEl = document.getElementById("rm");
      if (!rmEl) return;

      const target = S.vr[0];
      const len = S.tp.length;
      const typed = target.slice(0, len);
      const current = target[len] || "";
      const lookahead = target.slice(len + 1, len + 1 + CONFIG.LOOKAHEAD_CHARS);
      const rest = target.slice(len + 1 + CONFIG.LOOKAHEAD_CHARS);

      rmEl.textContent = "";
      rmEl.append(
        createSpan("t1", typed),
        createSpan("t2", current),
        createSpan("t3", lookahead),
        createSpan("", rest)
      );
    };
  }

  function setupZenFocusObserver() {
    const enableZen = () => document.body.classList.add("zen-typing-active");
    const disableZen = () => document.body.classList.remove("zen-typing-active");

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        disableZen();
        return;
      }
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (typeof S !== "undefined" && S.run === 1 && e.key.length === 1) {
        enableZen();
      }
    }, true);

    window.addEventListener("typing:finish", disableZen);
    window.addEventListener("blur", disableZen);
  }

  function bootstrap() {
    injectFocusStyles();
    hookRenderDisplay();
    setupZenFocusObserver();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();

