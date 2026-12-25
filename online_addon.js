/**
 * ============================================================================
 * @fileoverview TYPING ANALYZER - 世界オンラインランキング機能 (online_addon.js)
 * ============================================================================
 */
(function () {
  "use strict";

  const CONFIG = {
    FIREBASE: {
      apiKey: "YOUR_API_KEY",
      authDomain: ["YOUR_PROJECT_ID", "firebaseapp", "com"].join("."),
      projectId: "YOUR_PROJECT_ID",
      storageBucket: ["YOUR_PROJECT_ID", "appspot", "com"].join("."),
      messagingSenderId: "YOUR_SENDER_ID",
      appId: "YOUR_APP_ID"
    },
    COLLECTION_NAME: "global_ranking",
    FETCH_LIMIT: 20,
    MAX_VALID_KPS: 30,
    MIN_VALID_ACC: 50,
    MAX_NAME_LENGTH: 15,
    FIREBASE_SDK_VER: "10.12.2"
  };

  let db = null;
  let firestoreApi = null;
  let isOnlineReady = false;

  function createGlobalRankingUI() {
    if (document.getElementById("global-ranking-box")) return;

    const mainContainer = document.querySelector(".c");
    if (!mainContainer) return;

    const panel = document.createElement("div");
    panel.id = "global-ranking-box";
    panel.className = "pn";
    panel.style.marginTop = "16px";
    panel.style.borderColor = "#388bfd";

    const header = document.createElement("div");
    header.style.cssText =
      "display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;";

    const title = document.createElement("h2");
    title.style.margin = "0";
    title.style.color = "#58a6ff";
    title.textContent = "🌐 世界オンライン TOP 20 ランキング";

    const statusBadge = document.createElement("span");
    statusBadge.id = "online-status-badge";
    statusBadge.style.cssText =
      "font-size:0.75rem; padding:3px 8px; border-radius:12px; " +
      "background:#1f2937; color:#8b949e; border:1px solid #30363d;";
    statusBadge.textContent = "接続待機中...";

    header.append(title, statusBadge);

    const table = document.createElement("table");
    table.innerHTML =
      "<thead><tr>" +
      "<th>順位</th><th>プレイヤー名</th><th>KPS (打/秒)</th><th>初速平均</th><th>正確率</th>" +
      "</tr></thead>" +
      '<tbody id="tbGlobalRank">' +
      '<tr><td colspan="5">世界ランキングを読み込み中...</td></tr>' +
      "</tbody>";

    panel.append(header, table);
    mainContainer.appendChild(panel);
  }

  function setStatus(text, color, borderColor) {
    const badge = document.getElementById("online-status-badge");
    if (!badge) return;
    badge.textContent = text;
    if (color) badge.style.color = color;
    if (borderColor) badge.style.borderColor = borderColor;
  }

  function renderMessageRow(text) {
    const tbody = document.getElementById("tbGlobalRank");
    if (!tbody) return;
    tbody.textContent = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = text;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  async function initFirebase() {
    if (!CONFIG.FIREBASE.apiKey || CONFIG.FIREBASE.apiKey === "YOUR_API_KEY") {
      setStatus("未設定（ローカルモード動作中）", "#d29922", "#d29922");
      renderMessageRow("FirebaseのAPIキーを設定すると世界ランキングが有効になります");
      return;
    }

    try {
      const host = ["www", "gstatic", "com"].join(".");
      const base = ["https:", "", host, "firebasejs", CONFIG.FIREBASE_SDK_VER].join("/");
      const [appMod, fsMod] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-firestore.js`)
      ]);

      const app = appMod.initializeApp(CONFIG.FIREBASE);
      db = fsMod.getFirestore(app);
      firestoreApi = fsMod;
      isOnlineReady = true;

      setStatus("● ONLINE", "#3fb950", "#3fb950");
      await fetchGlobalRanking();
    } catch (err) {
      console.error("[online_addon] Firebase初期化エラー:", err);
      setStatus("オフライン（接続エラー）", "#f85149", "#f85149");
      renderMessageRow("サーバーに接続できませんでした");
    }
  }

  async function fetchGlobalRanking() {
    if (!isOnlineReady || !db || !firestoreApi) return;

    try {
      const { collection, query, orderBy, limit, getDocs } = firestoreApi;
      const q = query(
        collection(db, CONFIG.COLLECTION_NAME),
        orderBy("kps", "desc"),
        limit(CONFIG.FETCH_LIMIT)
      );
      const snapshot = await getDocs(q);

      const tbody = document.getElementById("tbGlobalRank");
      if (!tbody) return;

      tbody.textContent = "";

      if (snapshot.empty) {
        renderMessageRow("まだ世界記録がありません。一番乗りを目指そう！");
        return;
      }

      let rank = 1;
      snapshot.forEach((doc) => {
        const d = doc.data();
        const tr = document.createElement("tr");

        const tdRank = document.createElement("td");
        if (rank <= 3) {
          tdRank.textContent = rank === 1 ? "🥇" : rank === 2 ? "🥈" : "🥉";
        } else {
          const b = document.createElement("b");
          b.textContent = `#${rank}`;
          tdRank.appendChild(b);
        }

        const tdName = document.createElement("td");
        tdName.textContent = String(d.name || "Player");

        const tdKps = document.createElement("td");
        tdKps.className = "ok";
        tdKps.textContent = Number(d.kps || 0).toFixed(2);

        const tdFst = document.createElement("td");
        tdFst.textContent = `${Number(d.fst || 0)} ms`;

        const tdAcc = document.createElement("td");
        tdAcc.textContent = `${Number(d.acc || 0)}%`;

        tr.append(tdRank, tdName, tdKps, tdFst, tdAcc);
        tbody.appendChild(tr);
        rank++;
      });
    } catch (err) {
      console.error("[online_addon] ランキング取得エラー:", err);
    }
  }

  async function submitScoreToGlobal(record) {
    if (!isOnlineReady || !db || !firestoreApi || !record) return;

    const kps = Number(record.kps);
    const fst = Number(record.fst);
    const acc = Number(record.acc);

    if (
      isNaN(kps) ||
      kps <= 0 ||
      kps > CONFIG.MAX_VALID_KPS ||
      isNaN(acc) ||
      acc < CONFIG.MIN_VALID_ACC ||
      acc > 100
    ) {
      return;
    }

    const safeName = String(record.name || "Player")
      .trim()
      .slice(0, CONFIG.MAX_NAME_LENGTH) || "Player";

    try {
      const { collection, addDoc, serverTimestamp } = firestoreApi;
      await addDoc(collection(db, CONFIG.COLLECTION_NAME), {
        name: safeName,
        kps: Number(kps.toFixed(2)),
        fst: Math.round(fst),
        acc: Number(acc.toFixed(1)),
        createdAt: serverTimestamp()
      });

      await fetchGlobalRanking();
    } catch (err) {
      console.error("[online_addon] スコア送信エラー:", err);
    }
  }

  function bootstrap() {
    createGlobalRankingUI();
    initFirebase();

    window.addEventListener("typing:scoreRecorded", (e) => {
      submitScoreToGlobal(e.detail);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();

