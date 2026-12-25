import { initializeApp } from "https://gstatic.com";
import { getFirestore, collection, addDoc, query, orderBy, limit, getDocs, serverTimestamp } from "https://gstatic.com";

const firebaseConfig = {
  apiKey: "AIzaSyDummyKeyForTypingAnalyzer12345",
  authDomain: "https://firebaseapp.com",
  projectId: "typing-analyzer-jp",
  storageBucket: "https://appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};

let db = null;
try {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
} catch (e) {
  console.warn("Firebase初期化スキップ:", e);
}

const MAX_VALID_KPS = 30;
const BEST_KEY = "typing_personal_bests_v2";
let personalBests = JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
let currentLbTab = "s";

function isFlickMode() {
  const btn = document.getElementById("bFlick");
  return btn ? btn.classList.contains("on") : false;
}

function getEffectiveModeKey(rawMode) {
  return isFlickMode() ? `flick_${rawMode}` : rawMode;
}

function injectOnlineUI() {
  if (document.getElementById("online-bar")) return;

  const style = document.createElement("style");
  style.textContent = `
    #online-bar { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 4px; }
    .btn-best { background: #161b22; border: 1px solid #d29922; color: #e3b341; }
    .btn-best:hover { background: rgba(210, 153, 34, 0.15); }
    .btn-world { background: #161b22; border: 1px solid #58a6ff; color: #58a6ff; }
    .btn-world:hover { background: rgba(88, 166, 255, 0.15); }
    #online-lb-panel { display: none; background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 12px; margin-top: 6px; }
    #online-lb-panel.open { display: block; }
    .lb-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px; }
    .lb-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
    .lb-tab { padding: 4px 10px; font-size: 0.78rem; border-radius: 4px; border: 1px solid #30363d; background: #0d1117; color: #8b949e; cursor: pointer; }
    .lb-tab.active { background: #58a6ff; color: #000; font-weight: bold; border-color: #58a6ff; }
    .lb-new-record { color: #e3b341; font-weight: bold; animation: pulseGold 1s infinite alternate; }
    @keyframes pulseGold { from { opacity: 0.8; } to { opacity: 1; } }
  `;
  document.head.appendChild(style);

  const mt = document.querySelector(".mt");
  const bar = document.createElement("div");
  bar.id = "online-bar";

  const btnBest = document.createElement("button");
  btnBest.type = "button";
  btnBest.className = "btn-best";
  btnBest.id = "bPersonalBest";
  btnBest.textContent = "🏆 自己ベスト";

  const btnWorld = document.createElement("button");
  btnWorld.type = "button";
  btnWorld.className = "btn-world";
  btnWorld.id = "bWorldRank";
  btnWorld.textContent = "🌐 世界ランキング";

  bar.append(btnBest, btnWorld);
  if (mt) mt.insertAdjacentElement("afterend", bar);

  const panel = document.createElement("div");
  panel.id = "online-lb-panel";
  panel.innerHTML = `
    <div class="lb-header">
      <strong style="font-size:0.9rem;color:#58a6ff;" id="lb-title">🌐 世界ランキング TOP 20</strong>
      <div class="lb-tabs">
        <button type="button" class="lb-tab active" data-tab="s">PC寿司打</button>
        <button type="button" class="lb-tab" data-tab="e">PC長文</button>
        <button type="button" class="lb-tab" data-tab="flick_s">📱フリック寿司打</button>
        <button type="button" class="lb-tab" data-tab="flick_e">📱フリック長文</button>
      </div>
    </div>
    <div class="table-scroll-wrap" style="max-height:200px;">
      <table>
        <thead><tr><th>順位</th><th>プレイヤー</th><th>KPS</th><th>正確率</th><th>初速</th></tr></thead>
        <tbody id="online-lb-body"><tr><td colspan="5">読み込み中...</td></tr></tbody>
      </table>
    </div>
  `;
  bar.insertAdjacentElement("afterend", panel);

  btnBest.addEventListener("click", () => {
    const rawMode = document.getElementById("md")?.value || "s";
    const key = getEffectiveModeKey(rawMode);
    const label = isFlickMode() ? "スマホ・フリック" : "PC・ローマ字";
    const best = personalBests[key];
    if (!best) {
      alert(`【${label}】の自己ベスト記録はまだありません。1セット完走すると記録されます！`);
    } else {
      alert(
        `🏆 自己ベスト (${label})\n` +
        `実効 KPS : ${best.kps.toFixed(2)} 打/秒\n` +
        `正確率   : ${best.acc}%\n` +
        `初速平均 : ${best.first} ms\n` +
        `打鍵間隔 : ${best.inter} ms`
      );
    }
  });

  btnWorld.addEventListener("click", () => {
    const isOpen = panel.classList.toggle("open");
    if (isOpen) {
      const autoTab = getEffectiveModeKey(document.getElementById("md")?.value || "s");
      if (["s", "e", "flick_s", "flick_e"].includes(autoTab)) {
        currentLbTab = autoTab;
        panel.querySelectorAll(".lb-tab").forEach(t => t.classList.toggle("active", t.dataset.tab === currentLbTab));
      }
      loadWorldRanking(currentLbTab);
    }
  });

  panel.querySelectorAll(".lb-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      currentLbTab = tab.dataset.tab;
      panel.querySelectorAll(".lb-tab").forEach(t => t.classList.toggle("active", t === tab));
      loadWorldRanking(currentLbTab);
    });
  });
}

async function loadWorldRanking(modeKey) {
  const tbody = document.getElementById("online-lb-body");
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="5">データを取得中...</td></tr>';

  if (!db) {
    tbody.innerHTML = '<tr><td colspan="5">オフラインモード（Firebase未接続）</td></tr>';
    return;
  }

  try {
    const q = query(collection(db, `scores_${modeKey}`), orderBy("kps", "desc"), limit(20));
    const snap = await getDocs(q);
    tbody.innerHTML = "";
    if (snap.empty) {
      tbody.innerHTML = '<tr><td colspan="5">まだ記録がありません。最初の1位になろう！</td></tr>';
      return;
    }
    let rank = 1;
    snap.forEach(doc => {
      const d = doc.data();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><b>${rank++}位</b></td>
        <td>${escapeHtml(d.name || "Player")}</td>
        <td class="ok"><b>${Number(d.kps || 0).toFixed(2)}</b></td>
        <td>${d.acc || 100}%</td>
        <td>${d.first || 0} ms</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="5">ランキングの取得に失敗しました</td></tr>';
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

window.addEventListener("typing:finish", async (e) => {
  const detail = e.detail || {};
  if (detail.aborted || !detail.tk) return;

  const sf = (detail.ft || []).reduce((a, b) => a + b, 0);
  const si = (detail.it || []).reduce((a, b) => a + b, 0);
  const totalSec = (sf + si) / 1000;
  if (totalSec <= 0) return;

  const kps = detail.tk / totalSec;
  if (kps > MAX_VALID_KPS) return;

  const tot = detail.tk + (detail.ms || 0);
  const acc = tot > 0 ? Number(((detail.tk / tot) * 100).toFixed(1)) : 100;
  const first = detail.ft.length ? Math.round(sf / detail.ft.length) : 0;
  const inter = detail.it.length ? Math.round(si / detail.it.length) : 0;

  const rawMode = document.getElementById("md")?.value || "s";
  const modeKey = getEffectiveModeKey(rawMode);

  const prevBest = personalBests[modeKey];
  if (!prevBest || kps > prevBest.kps) {
    personalBests[modeKey] = { kps, acc, first, inter, date: Date.now() };
    localStorage.setItem(BEST_KEY, JSON.stringify(personalBests));
    const jpEl = document.getElementById("jp");
    if (jpEl) {
      jpEl.innerHTML = `<span class="lb-new-record">🎉 自己ベスト更新！ (${kps.toFixed(2)} KPS)</span>`;
    }
  }

  if (db && (rawMode === "s" || rawMode === "e")) {
    try {
      const playerName = document.querySelector("#addon-bar input")?.value?.trim() || "Player";
      await addDoc(collection(db, `scores_${modeKey}`), {
        name: playerName.slice(0, 16),
        kps: Number(kps.toFixed(2)),
        acc,
        first,
        inter,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      console.warn("スコア送信スキップ:", err);
    }
  }
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", injectOnlineUI);
} else {
  injectOnlineUI();
}

