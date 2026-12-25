(function () {
  "use strict";

  const ctr = document.querySelector(".ctr");
  const btnStart = document.getElementById("bStart");
  const btnFlick = document.createElement("button");
  btnFlick.id = "bFlick";
  btnFlick.type = "button";
  btnFlick.textContent = "フリック: OFF";
  if (ctr) ctr.insertBefore(btnFlick, document.getElementById("bRs") || null);

  function syncStartAbortButton(isRunning) {
    if (!btnStart) return;
    btnStart.textContent = isRunning ? "■ 中断" : "▶ スタート";
    btnStart.style.borderColor = isRunning ? "#f85149" : "";
    btnStart.style.color = isRunning ? "#f85149" : "";
  }

  if (btnStart) {
    btnStart.addEventListener("click", (e) => {
      if (window.S && window.S.run) {
        e.stopImmediatePropagation();
        e.target.blur();
        mobileInput.blur();
        window.fn(1);
      }
    }, true);
  }

  const stageBox = document.getElementById("box");
  stageBox.style.position = "relative";

  const mobileInput = document.createElement("input");
  mobileInput.id = "flick-native-input";
  mobileInput.type = "text";
  mobileInput.inputMode = "text";
  mobileInput.autocomplete = "off";
  mobileInput.autocorrect = "off";
  mobileInput.autocapitalize = "off";
  mobileInput.spellcheck = false;
  mobileInput.style.cssText = "display:none;position:absolute;inset:0;width:100%;height:100%;opacity:0.01;z-index:20;font-size:16px;border:none;background:transparent;color:transparent;caret-color:transparent;";
  stageBox.appendChild(mobileInput);

  const tapHint = document.createElement("div");
  tapHint.id = "flick-tap-hint";
  tapHint.textContent = "▲ 上のお題枠をタップしてフリック入力開始";
  tapHint.style.cssText = "display:none;text-align:center;font-size:0.8rem;color:#58a6ff;padding:4px 0;";
  stageBox.insertAdjacentElement("afterend", tapHint);

  const FLICK_WORDS = {
    s: [
      { j: "寿司打", r: ["すしだ"] }, { j: "大トロ", r: ["おおとろ"] },
      { j: "えんがわ", r: ["えんがわ"] }, { j: "茶碗蒸し", r: ["ちゃわんむし"] },
      { j: "サーモン", r: ["さーもん"] }, { j: "いくら軍艦", r: ["いくらぐんかん"] },
      { j: "たまご焼き", r: ["たまごやき"] }, { j: "あなご", r: ["あなご"] },
      { j: "かんぱち", r: ["かんぱち"] }, { j: "つぶ貝", r: ["つぶがい"] },
      { j: "ねぎとろ", r: ["ねぎとろ"] }, { j: "かずのこ", r: ["かずのこ"] },
      { j: "ほたて貝", r: ["ほたてがい"] }, { j: "赤貝", r: ["あかがい"] },
      { j: "中トロ", r: ["ちゅうとろ"] }, { j: "しめさば", r: ["しめさば"] },
      { j: "甘エビ", r: ["あまえび"] }, { j: "鉄火巻き", r: ["てっかまき"] },
      { j: "かっぱ巻き", r: ["かっぱまき"] }, { j: "うに軍艦", r: ["うにぐんかん"] },
      { j: "あじ", r: ["あじ"] }, { j: "いわし", r: ["いわし"] },
      { j: "かつお", r: ["かつお"] }, { j: "ひらめ", r: ["ひらめ"] },
      { j: "たい", r: ["たい"] }, { j: "ぶり", r: ["ぶり"] },
      { j: "はまち", r: ["はまち"] }, { j: "さわら", r: ["さわら"] },
      { j: "さんま", r: ["さんま"] }, { j: "あさり汁", r: ["あさりじる"] },
      { j: "しじみ汁", r: ["しじみじる"] }, { j: "赤だし", r: ["あかだし"] },
      { j: "あがり", r: ["あがり"] }, { j: "ガリ", r: ["がり"] },
      { j: "わさび", r: ["わさび"] }, { j: "むらさき", r: ["むらさき"] },
      { j: "納豆巻き", r: ["なっとうまき"] }, { j: "しんこ巻き", r: ["しんこまき"] },
      { j: "かんぴょう巻き", r: ["かんぴょうまき"] }, { j: "海鮮太巻き", r: ["かいせんふとまき"] },
      { j: "いなり寿司", r: ["いなりずし"] }, { j: "ちらし寿司", r: ["ちらしずし"] },
      { j: "特上握り", r: ["とくじょうにぎり"] }, { j: "炙りサーモン", r: ["あぶりさーもん"] },
      { j: "炙りえんがわ", r: ["あぶりえんがわ"] }, { j: "トロたく巻き", r: ["とろたくまき"] },
      { j: "ネギトロ軍艦", r: ["ねぎとろぐんかん"] }, { j: "カニサラダ", r: ["かにさらだ"] },
      { j: "ツナマヨ軍艦", r: ["つなまよぐんかん"] }, { j: "ずわいがに", r: ["ずわいがに"] }
    ],
    e: [
      { j: "電光石火の早業", r: ["でんこうせっかのはやわざ"] },
      { j: "一騎当千の猛者", r: ["いっきとうせんのもさ"] },
      { j: "明鏡止水の境地", r: ["めいきょうしすいのきょうち"] },
      { j: "百戦錬磨の達人", r: ["ひゃくせんれんまのたつじん"] },
      { j: "縦横無尽に駆け巡る", r: ["じゅうおうむじんにかけめぐる"] },
      { j: "森羅万象を解き明かす", r: ["しんらばんしょうをときあかす"] },
      { j: "臨機応変に対応する", r: ["りんきおうへんにたいおうする"] },
      { j: "起死回生の一撃", r: ["きしかいせいのいちげき"] },
      { j: "試行錯誤を繰り返す", r: ["しこうさくごをくりかえす"] },
      { j: "完全無欠の記録", r: ["かんぜんむけつのきろく"] },
      { j: "一心不乱に打ち込む", r: ["いっしんふらんにうちこむ"] },
      { j: "前人未到の領域", r: ["ぜんじんみとうのりょういき"] },
      { j: "日進月歩の成長", r: ["にっしんげっぽのせいちょう"] },
      { j: "不撓不屈の精神", r: ["ふとうふくつのせいしん"] },
      { j: "一期一会の出会い", r: ["いちごいちえのであい"] },
      { j: "温故知新の学び", r: ["おんこちしんのまなび"] },
      { j: "疾風迅雷の如く", r: ["しっぷうじんらいのごとく"] },
      { j: "晴天の霹靂", r: ["せいてんのへきれき"] },
      { j: "大胆不敵な挑戦", r: ["だいたんふてきなちょうせん"] },
      { j: "千載一遇の好機", r: ["せんざいいちぐうのこうき"] },
      { j: "精神一到何事か成らざらん", r: ["せいしんいっとうなにごとかならざらん"] },
      { j: "継続は力なり", r: ["けいぞくはちからなり"] },
      { j: "塵も積もれば山となる", r: ["ちりもつもればやまとなる"] },
      { j: "千里の道も一歩から", r: ["せんりのみちもいっぽから"] },
      { j: "石の上にも三年", r: ["いしのうえにもさんねん"] },
      { j: "急がば回れ", r: ["いそがばまわれ"] },
      { j: "七転び八起き", r: ["ななころびやおき"] },
      { j: "猿も木から落ちる", r: ["さるもきからおちる"] },
      { j: "虎穴に入らずんば虎子を得ず", r: ["こけつにいらずんばこじをえず"] },
      { j: "雨降って地固まる", r: ["あめふってじかたまる"] }
    ]
  };
  const MOD_MAP = {
    "あ": ["ぁ"], "い": ["ぃ"], "う": ["ぅ", "ゔ"], "え": ["ぇ"], "お": ["ぉ"],
    "か": ["が"], "き": ["ぎ"], "く": ["ぐ"], "け": ["げ"], "こ": ["ご"],
    "さ": ["ざ"], "し": ["じ"], "す": ["ず"], "せ": ["ぜ"], "そ": ["ぞ"],
    "た": ["だ"], "ち": ["ぢ"], "つ": ["っ", "づ"], "て": ["で"], "と": ["ど"],
    "は": ["ば", "ぱ"], "ひ": ["び", "ぴ"], "ふ": ["ぶ", "ぷ"], "へ": ["べ", "ぺ"], "ほ": ["ぼ", "ぽ"],
    "や": ["ゃ"], "ゆ": ["ゅ"], "よ": ["ょ"], "わ": ["ゎ", "ー"]
  };

  mobileInput.setAttribute("enterkeyhint", "done");
  mobileInput.setAttribute("aria-autocomplete", "none");

  let flickOn = false;
  let backup = null;
  let missTimer = null;
  let commitTimer = null;
  let pendingUnconfirmedChar = "";
  let readCursor = 0;
  let isResettingIME = false;

  if (ctr) {
    ctr.addEventListener("click", (e) => {
      if (!flickOn || e.target.tagName !== "BUTTON" || !e.target.textContent.includes("ワード追加")) return;
      e.stopImmediatePropagation();
      const jp = prompt("日本語の問題文を入力（フリック用）");
      if (!jp || !jp.trim()) return;
      const hira = prompt("よみがなを入力（ひらがな・長音ーのみ）");
      const clean = hira ? extractHiraganaOnly(hira.trim()) : "";
      const normRaw = hira ? hira.trim().replace(/[\u30a1-\u30f6]/g, m => String.fromCharCode(m.charCodeAt(0) - 0x60)).replace(/[-－―‐]/g, "ー") : "";
      if (!clean || clean !== normRaw) {
        alert("ひらがなと長音「ー」のみで入力してください。");
        return;
      }
      window.W.s.push({ j: jp.trim(), r: [clean] });
      alert("フリック用ワードに追加しました！");
    }, true);
  }

  function extractHiraganaOnly(str) {
    const norm = str
      .replace(/[\u30a1-\u30f6]/g, m => String.fromCharCode(m.charCodeAt(0) - 0x60))
      .replace(/[-－―‐]/g, "ー");
    return norm.replace(/[^\u3041-\u3096ー]/g, "");
  }

  function updateMetrics() {
    const s = window.S;
    const sf = s.ft.reduce((a, b) => a + b, 0);
    const si = s.it.reduce((a, b) => a + b, 0);
    const sec = (sf + si) / 1000;
    document.getElementById("kps").textContent = sec > 0 ? (s.tk / sec).toFixed(2) : "0.00";
    document.getElementById("fst").textContent = (s.ft.length ? Math.round(sf / s.ft.length) : 0) + " ms";
    document.getElementById("itr").textContent = (s.it.length ? Math.round(si / s.it.length) : 0) + " ms";
    const tot = s.tk + s.ms;
    document.getElementById("acc").textContent = `${tot > 0 ? ((s.tk / tot) * 100).toFixed(1) : "100"}% (${s.ms})`;
  }

  // キーボード配列を英字に変えずに未確定変換候補バーだけをリセット
  function flushSimejiCandidates() {
    clearTimeout(commitTimer);
    isResettingIME = true;
    mobileInput.value = "";
    readCursor = 0;
    pendingUnconfirmedChar = "";
    try {
      mobileInput.setSelectionRange(0, 0);
    } catch (e) {}
    setTimeout(() => { isResettingIME = false; }, 60);
  }

  function resetBoxOnlyWhenStopped(keepFocus = false) {
    clearTimeout(commitTimer);
    isResettingIME = true;
    mobileInput.value = "";
    readCursor = 0;
    pendingUnconfirmedChar = "";
    if (keepFocus && flickOn && document.activeElement !== mobileInput) {
      mobileInput.focus();
    }
    setTimeout(() => { isResettingIME = false; }, 60);
  }

  function judgeChar(ch, timestamp) {
    const s = window.S;
    if (!s.run || !ch) return false;
    pendingUnconfirmedChar = "";
    const now = timestamp || performance.now();
    const nextTyped = s.tp + ch;
    const matched = s.vr.filter(r => r.startsWith(nextTyped));

    if (matched.length) {
      s.vr = matched;
      s.tk++;
      let intervalMs = 0;
      if (!s.tp.length) {
        intervalMs = Math.max(1, now - s.ws);
        s.ft.push(intervalMs);
      } else {
        const delta = Math.max(1, now - s.lk);
        if (delta < 1000) {
          intervalMs = delta;
          s.it.push(delta);
          const bg = s.lc + ch;
          if (!s.bg[bg]) s.bg[bg] = { t: 0, c: 0 };
          s.bg[bg].t += delta;
          s.bg[bg].c++;
        }
      }
      s.tp = nextTyped;
      s.lk = now;
      s.lc = ch;
      updateMetrics();
      window.dispatchEvent(new CustomEvent("typing:hit", {
        detail: { key: ch, intervalMs, isFirstKey: s.tp.length === 1 }
      }));

      if (s.tp === s.vr[0]) {
        s.idx++;
        if (s.idx >= s.wl.length) {
          window.fn(0);
          resetBoxOnlyWhenStopped(false);
        } else {
          flushSimejiCandidates();
          s.cur = s.wl[s.idx];
          s.vr = s.cur.r.slice();
          s.tp = "";
          s.lc = "";
          window.rd();
          requestAnimationFrame(() => { s.ws = performance.now(); });
        }
      } else {
        window.rd();
      }
      return true;
    } else {
      s.ms++;
      const exp = s.vr[0][s.tp.length] || "?";
      s.mb[`${exp}:${ch}`] = (s.mb[`${exp}:${ch}`] || 0) + 1;
      stageBox.classList.add("is-miss");
      clearTimeout(missTimer);
      missTimer = setTimeout(() => stageBox.classList.remove("is-miss"), 100);
      updateMetrics();
      window.dispatchEvent(new CustomEvent("typing:miss", { detail: { expected: exp, actual: ch } }));
      if (s.sd) {
        window.fn(1);
        resetBoxOnlyWhenStopped(false);
      }
      return false;
    }
  }

  function evaluateLatest(ch, now) {
    const s = window.S;
    if (!s.run || !ch) return;
    const expected = (s.vr[0] || "")[s.tp.length] || "";
    if (!expected) return;

    if (ch === expected) {
      readCursor++;
      judgeChar(ch, now);
      return;
    }

    if (MOD_MAP[ch] && MOD_MAP[ch].includes(expected)) {
      pendingUnconfirmedChar = ch;
      commitTimer = setTimeout(() => {
        if (window.S.run && pendingUnconfirmedChar) {
          const targetCh = pendingUnconfirmedChar;
          pendingUnconfirmedChar = "";
          readCursor++;
          judgeChar(targetCh, now);
        }
      }, 600);
      return;
    }

    pendingUnconfirmedChar = ch;
    commitTimer = setTimeout(() => {
      if (window.S.run && pendingUnconfirmedChar) {
        const targetCh = pendingUnconfirmedChar;
        pendingUnconfirmedChar = "";
        readCursor++;
        judgeChar(targetCh, now);
      }
    }, 200);
  }

  mobileInput.addEventListener("touchstart", () => {
    if (flickOn && !window.S.run) {
      resetBoxOnlyWhenStopped(true);
      window.TypingApp.start();
    }
  }, { passive: true });

  mobileInput.addEventListener("click", () => {
    if (flickOn && !window.S.run) {
      resetBoxOnlyWhenStopped(true);
      window.TypingApp.start();
    }
  });

  mobileInput.addEventListener("input", (e) => {
    if (!flickOn || isResettingIME) return;
    if (!window.S.run) {
      resetBoxOnlyWhenStopped(true);
      window.TypingApp.start();
      return;
    }

    clearTimeout(commitTimer);
    const now = performance.now();
    const curStr = extractHiraganaOnly(mobileInput.value);

    if (e.inputType && e.inputType.startsWith("delete")) {
      readCursor = curStr.length;
      pendingUnconfirmedChar = "";
      return;
    }

    if (curStr.length < readCursor) {
      readCursor = Math.max(0, curStr.length - 1);
      pendingUnconfirmedChar = "";
    }

    while (curStr.length - readCursor >= 2 && window.S.run) {
      const confirmedCh = curStr[readCursor];
      readCursor++;
      judgeChar(confirmedCh, now);
    }

    if (window.S.run && curStr.length - readCursor === 1) {
      evaluateLatest(curStr[readCursor], now);
    }
  });

  window.addEventListener("typing:start", () => {
    syncStartAbortButton(true);
    if (flickOn) {
      resetBoxOnlyWhenStopped(true);
    }
  });

  window.addEventListener("typing:finish", () => {
    syncStartAbortButton(false);
    if (flickOn) {
      resetBoxOnlyWhenStopped(false);
      mobileInput.blur();
      document.getElementById("jp").textContent = "完了！ここをタップしてもう一度";
    }
  });

  btnFlick.addEventListener("click", () => {
    flickOn = !flickOn;
    btnFlick.textContent = "フリック: " + (flickOn ? "ON" : "OFF");
    btnFlick.classList.toggle("on", flickOn);
    mobileInput.style.display = flickOn ? "block" : "none";
    tapHint.style.display = flickOn ? "block" : "none";

    if (flickOn) {
      if (!backup) backup = { s: window.W.s.slice(), e: window.W.e.slice() };
      window.W.s = FLICK_WORDS.s.slice();
      window.W.e = FLICK_WORDS.e.slice();
      document.getElementById("jp").textContent = "ここをタップして開始";
      resetBoxOnlyWhenStopped(false);
    } else if (backup) {
      window.W.s = backup.s.slice();
      window.W.e = backup.e.slice();
      document.getElementById("jp").textContent = "スペースキー（またはクリック）で開始";
    }
    if (window.S.run) window.fn(1);
    btnFlick.blur();
  });
})();

