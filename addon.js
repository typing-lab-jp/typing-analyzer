/**
 * ============================================================================
 * @fileoverview TYPING ANALYZER - コア機能拡張プラグイン (addon.js)
 * ============================================================================
 */
(function () {
  "use strict";

  const CONFIG = {
    STORAGE_NAME_KEY: "pt_name",
    STORAGE_RANK_KEY: "pt_rank",
    DEFAULT_PLAYER_NAME: "Player",
    MAX_NAME_LENGTH: 15,
    MAX_RANKING_ITEMS: 10,
    APP_TITLE: "TYPING ANALYZER"
  };

  document.title = CONFIG.APP_TITLE;
  const headerTitle = document.querySelector("h1");
  if (headerTitle) {
    headerTitle.textContent = CONFIG.APP_TITLE;
  }

  // --------------------------------------------------------------------------
  // 1. 日本語ローマ字表記揺れ・自動展開エンジン（切り捨てバグ修正版）
  // --------------------------------------------------------------------------
  function expandRomaji(baseRomaji) {
    const tokens = [];
    let i = 0;

    const isVowelOrY = (ch) => ch && "aiueoy".includes(ch);
    const isConsonant = (ch) => ch && !"aiueoyn-".includes(ch);

    while (i < baseRomaji.length) {
      const s3 = baseRomaji.slice(i, i + 3);
      const s2 = baseRomaji.slice(i, i + 2);
      const c1 = baseRomaji[i];
      const next1 = baseRomaji[i + 1] || "";
      const next2 = baseRomaji[i + 2] || "";

      if (s3 === "shi" || s2 === "si") {
        tokens.push(["shi", "si"]);
        i += s3 === "shi" ? 3 : 2;
      } else if (s3 === "chi" || s2 === "ti") {
        tokens.push(["chi", "ti"]);
        i += s3 === "chi" ? 3 : 2;
      } else if (s3 === "tsu" || s2 === "tu") {
        tokens.push(["tsu", "tu"]);
        i += s3 === "tsu" ? 3 : 2;
      } else if (s2 === "hu" || s2 === "fu") {
        tokens.push(["fu", "hu"]);
        i += 2;
      } else if (s2 === "zi" || s2 === "ji") {
        tokens.push(["ji", "zi"]);
        i += 2;
      } else if (s3 === "sya" || s3 === "sha") {
        tokens.push(["sha", "sya"]);
        i += 3;
      } else if (s3 === "syu" || s3 === "shu") {
        tokens.push(["shu", "syu"]);
        i += 3;
      } else if (s3 === "syo" || s3 === "sho") {
        tokens.push(["sho", "syo"]);
        i += 3;
      } else if (s3 === "tya" || s3 === "cha") {
        tokens.push(["cha", "tya"]);
        i += 3;
      } else if (s3 === "tyu" || s3 === "chu") {
        tokens.push(["chu", "tyu"]);
        i += 3;
      } else if (s3 === "tyo" || s3 === "cho") {
        tokens.push(["cho", "tyo"]);
        i += 3;
      } else if (s3 === "zya" || s2 === "ja") {
        tokens.push(["ja", "zya"]);
        i += s2 === "ja" ? 2 : 3;
      } else if (s3 === "zyu" || s2 === "ju") {
        tokens.push(["ju", "zyu"]);
        i += s2 === "ju" ? 2 : 3;
      } else if (s3 === "zyo" || s2 === "jo") {
        tokens.push(["jo", "zyo"]);
        i += s2 === "jo" ? 2 : 3;
      } else if (s2 === "nn") {
        tokens.push(isVowelOrY(next2) ? ["nn", "nnn"] : ["nn", "n"]);
        i += 2;
      } else if (c1 === "n" && (isConsonant(next1) || next1 === "")) {
        tokens.push(["n", "nn"]);
        i += 1;
      } else {
        tokens.push([c1]);
        i += 1;
      }
    }

    let results = [""];
    for (const options of tokens) {
      const nextResults = [];
      for (const prefix of results) {
        for (const opt of options) {
          nextResults.push(prefix + opt);
        }
      }
      results = nextResults;
    }

    return Array.from(new Set(results));
  }

  function applyExpansionToWordList(wordList) {
    wordList.forEach((item) => {
      const expandedSet = new Set(item.r);
      item.r.forEach((base) => {
        expandRomaji(base).forEach((variant) => expandedSet.add(variant));
      });
      item.r = Array.from(expandedSet);
    });
  }
  // --------------------------------------------------------------------------
  // 2. プレイヤー設定・カスタムワード追加・ライバル挑戦状UI
  // --------------------------------------------------------------------------
  const mainContainer = document.querySelector(".c");
  const controlBar = document.querySelector(".ctr");

  let playerName = (localStorage.getItem(CONFIG.STORAGE_NAME_KEY) || CONFIG.DEFAULT_PLAYER_NAME).slice(0, CONFIG.MAX_NAME_LENGTH);

  const nameInput = document.createElement("input");
  nameInput.id = "player-name-input";
  nameInput.type = "text";
  nameInput.maxLength = CONFIG.MAX_NAME_LENGTH;
  nameInput.value = playerName;
  nameInput.placeholder = "名前";
  nameInput.style.width = "90px";
  nameInput.title = "ランキング表示名";
  nameInput.addEventListener("change", () => {
    playerName = nameInput.value.trim().slice(0, CONFIG.MAX_NAME_LENGTH) || CONFIG.DEFAULT_PLAYER_NAME;
    nameInput.value = playerName;
    localStorage.setItem(CONFIG.STORAGE_NAME_KEY, playerName);
  });

  const btnAddWord = document.createElement("button");
  btnAddWord.type = "button";
  btnAddWord.textContent = "＋ワード追加";
  btnAddWord.addEventListener("click", () => {
    const jp = prompt("日本語の問題文を入力");
    if (!jp || !jp.trim()) return;
    const rm = prompt("ローマ字を入力（半角英字・ハイフンのみ）");
    if (!rm || !/^[a-zA-Z-]+$/.test(rm.trim())) {
      alert("ローマ字は半角アルファベットとハイフンのみで入力してください。");
      return;
    }
    if (typeof W !== "undefined" && Array.isArray(W.s)) {
      W.s.push({ j: jp.trim(), r: expandRomaji(rm.trim().toLowerCase()) });
      alert("追加しました！");
    }
  });

  if (controlBar) {
    controlBar.appendChild(nameInput);
    controlBar.appendChild(btnAddWord);
  }

  const urlParams = new URLSearchParams(location.search);
  const rivalRaw = urlParams.get("rival");
  let rivalData = null;

  if (rivalRaw) {
    const [rName, rKps, rFst] = rivalRaw.split(":");
    const parsedKps = parseFloat(rKps);
    if (rName && !isNaN(parsedKps) && parsedKps > 0 && parsedKps <= 30) {
      rivalData = {
        name: rName.slice(0, CONFIG.MAX_NAME_LENGTH),
        kps: parsedKps,
        fst: parseInt(rFst || "0", 10) || 0
      };

      const challengeBanner = document.createElement("div");
      challengeBanner.style.cssText =
        "background:#1f2937; border:1px solid #58a6ff; border-radius:6px; " +
        "padding:10px; margin-bottom:12px; text-align:center; font-weight:bold; color:#58a6ff;";
      challengeBanner.textContent =
        `🔥 挑戦状：ライバル「${rivalData.name}」の記録 ${rivalData.kps.toFixed(2)} KPS (初速 ${rivalData.fst}ms) を超えろ！`;

      if (mainContainer) {
        mainContainer.insertBefore(challengeBanner, document.querySelector(".st"));
      }
    }
  }

  // --------------------------------------------------------------------------
  // 3. SNSシェアボタン ＆ ローカル TOP 10 ランキングUI（XSS対策済み）
  // --------------------------------------------------------------------------
  const shareBox = document.createElement("div");
  shareBox.style.cssText = "display:none; gap:10px; justify-content:center; margin-top:14px;";

  const btnShareX = document.createElement("button");
  btnShareX.type = "button";
  btnShareX.style.cssText = "background:#1d9bf0; color:#fff; border:none; font-weight:bold;";
  btnShareX.textContent = "𝕏 結果をポストする";

  const btnCopyChallenge = document.createElement("button");
  btnCopyChallenge.type = "button";
  btnCopyChallenge.textContent = "🔗 挑戦状URLをコピー";

  shareBox.appendChild(btnShareX);
  shareBox.appendChild(btnCopyChallenge);
  const stageBox = document.getElementById("box");
  if (stageBox) {
    stageBox.appendChild(shareBox);
  }

  const rankPanel = document.createElement("div");
  rankPanel.id = "local-ranking-box";
  rankPanel.className = "pn";
  rankPanel.style.marginTop = "12px";

  const rankTitle = document.createElement("h2");
  rankTitle.textContent = "🏆 自己ベスト TOP 10 ランキング";

  const rankTable = document.createElement("table");
  rankTable.innerHTML =
    "<thead><tr><th>順位</th><th>名前</th><th>KPS (打/秒)</th><th>初速平均</th><th>正確率</th></tr></thead>" +
    '<tbody id="tbRank"></tbody>';

  rankPanel.appendChild(rankTitle);
  rankPanel.appendChild(rankTable);

  if (mainContainer) {
    mainContainer.appendChild(rankPanel);
  }

  function renderLocalRanking() {
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem(CONFIG.STORAGE_RANK_KEY) || "[]");
    } catch (e) {
      list = [];
    }

    const tbody = document.getElementById("tbRank");
    if (!tbody) return;

    tbody.textContent = "";

    if (!Array.isArray(list) || list.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.textContent = "まだ記録がありません（完走で自動登録）";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    list.forEach((r, idx) => {
      const tr = document.createElement("tr");

      const tdRank = document.createElement("td");
      const b = document.createElement("b");
      b.textContent = `#${idx + 1}`;
      tdRank.appendChild(b);

      const tdName = document.createElement("td");
      tdName.textContent = String(r.name || CONFIG.DEFAULT_PLAYER_NAME);

      const tdKps = document.createElement("td");
      tdKps.className = "ok";
      tdKps.textContent = Number(r.kps).toFixed(2);

      const tdFst = document.createElement("td");
      tdFst.textContent = `${Number(r.fst)} ms`;

      const tdAcc = document.createElement("td");
      tdAcc.textContent = `${Number(r.acc)}%`;

      tr.append(tdRank, tdName, tdKps, tdFst, tdAcc);
      tbody.appendChild(tr);
    });
  }

  renderLocalRanking();

  // --------------------------------------------------------------------------
  // 4. セット終了処理：スコア集計・イベント通知（疎結合化）
  // --------------------------------------------------------------------------
  const originalFinishFn = window.fn;

  window.fn = function (aborted) {
    if (typeof originalFinishFn === "function") {
      originalFinishFn(aborted);
    }

    window.dispatchEvent(new CustomEvent("typing:finish", { detail: { aborted: Boolean(aborted) } }));

    if (aborted || typeof S === "undefined") {
      shareBox.style.display = "none";
      return;
    }

    const sumFirst = S.ft.reduce((a, b) => a + b, 0);
    const sumInter = S.it.reduce((a, b) => a + b, 0);
    const totalSec = (sumFirst + sumInter) / 1000;

    const kps = totalSec > 0 ? +(S.tk / totalSec).toFixed(2) : 0;
    const fst = S.ft.length ? Math.round(sumFirst / S.ft.length) : 0;
    const acc = S.tk + S.ms ? +((S.tk / (S.tk + S.ms)) * 100).toFixed(1) : 100;

    const newRecord = { name: playerName, kps, fst, acc };

    let rankList = [];
    try {
      rankList = JSON.parse(localStorage.getItem(CONFIG.STORAGE_RANK_KEY) || "[]");
    } catch (e) {
      rankList = [];
    }
    rankList.push(newRecord);
    rankList.sort((a, b) => b.kps - a.kps);
    localStorage.setItem(
      CONFIG.STORAGE_RANK_KEY,
      JSON.stringify(rankList.slice(0, CONFIG.MAX_RANKING_ITEMS))
    );
    renderLocalRanking();

    window.dispatchEvent(new CustomEvent("typing:scoreRecorded", { detail: newRecord }));

    const baseUrl = location.origin + location.pathname;
    const challengeUrl = baseUrl.startsWith("http")
      ? `${baseUrl}?rival=${encodeURIComponent(playerName)}:${kps}:${fst}`
      : "";

    let resultMsg = `【TYPING ANALYZER】\n実効速度: ${kps} KPS / 初速: ${fst}ms / 正確率: ${acc}%`;

    if (rivalData) {
      const isWin = kps > rivalData.kps;
      const jpEl = document.getElementById("jp");
      if (jpEl) {
        jpEl.textContent = isWin
          ? `🏆 ライバル「${rivalData.name}」に勝利！`
          : `💀 ライバル「${rivalData.name}」に敗北…`;
      }
      if (isWin) {
        resultMsg += `\n🔥 ライバル(${rivalData.name}: ${rivalData.kps}KPS)を撃破！`;
      }
    }

    btnShareX.onclick = (e) => {
      e.stopPropagation();
      const postText = challengeUrl ? `${resultMsg}\n挑戦はこちら👇\n${challengeUrl}` : resultMsg;
      const baseIntent = ["https:", "", "x.com", "intent", "post"].join("/");
      window.open(`${baseIntent}?text=${encodeURIComponent(postText)}`, "_blank", "noopener,noreferrer");
    };

    btnCopyChallenge.onclick = (e) => {
      e.stopPropagation();
      if (!challengeUrl) {
        alert("ネット公開後にURLコピーが有効になります！");
        return;
      }
      navigator.clipboard.writeText(`${resultMsg}\n挑戦はこちら👇\n${challengeUrl}`);
      btnCopyChallenge.textContent = "✅ コピーしました！";
      setTimeout(() => {
        btnCopyChallenge.textContent = "🔗 挑戦状URLをコピー";
      }, 2000);
    };

    shareBox.style.display = "flex";
  };

  // --------------------------------------------------------------------------
  // 5. 追加ワードデータベース
  // --------------------------------------------------------------------------
  const EXTRA_WORDS_INITIAL_S = [
    { j: "あぶりトロサーモン", r: ["aburitorosa-mon"] },
    { j: "特選大トロ握り",     r: ["tokusenootoronigiri"] },
    { j: "赤だし味噌汁",       r: ["akadasimisosiru"] },
    { j: "子持ち昆布",         r: ["komotikonbu"] },
    { j: "トロたく巻き",       r: ["torotakumaki"] }
  ];

  const EXTRA_WORDS_INITIAL_E = [
    { j: "一触即発の緊張感",         r: ["issyokusokuhatunokintyoukan"] },
    { j: "縦横無尽のフットワーク",   r: ["zyuuoumuzinnofuttowa-ku"] },
    { j: "百花繚乱のステージ",       r: ["hyakkaryourannosute-zi"] }
  ];

  const PACK_100_S = [
    { j: "あぶりトロ",       r: ["aburitoro"] },
    { j: "特選大トロ",       r: ["tokusenootoro"] },
    { j: "中トロ握り",       r: ["tyuutoronigiri"] },
    { j: "ネギトロ軍艦",     r: ["negitorogunkan"] },
    { j: "いくら醤油漬け",   r: ["ikurasyouyuzuke"] },
    { j: "生うに軍艦",       r: ["namaunigunkan"] },
    { j: "ほたて貝柱",       r: ["hotatekaibasira"] },
    { j: "赤貝ひも",         r: ["akagaihimo"] },
    { j: "つぶ貝握り",       r: ["tubugainigiri"] },
    { j: "あわび握り",       r: ["awabinigiri"] },
    { j: "車エビ",           r: ["kurumaebi"] },
    { j: "甘エビ軍艦",       r: ["amaebigunkan"] },
    { j: "ぼたんエビ握り",   r: ["botanebinigiri"] },
    { j: "ずわいがに",       r: ["zuwaigani"] },
    { j: "たらばがに",       r: ["tarabagani"] },
    { j: "かにみそ軍艦",     r: ["kanimisogunkan"] },
    { j: "あんきも軍艦",     r: ["ankimogunkan"] },
    { j: "白子ポン酢",       r: ["sirakoponzu"] },
    { j: "煮あなご",         r: ["nianago"] },
    { j: "うなぎ蒲焼き",     r: ["unagikabayaki"] },
    { j: "しめさば押し寿司", r: ["simesabaosizusi"] },
    { j: "こはだ握り",       r: ["kohadanigiri"] },
    { j: "あじのたたき",     r: ["azinotataki"] },
    { j: "いわし握り",       r: ["iwasinigiri"] },
    { j: "かつおたたき",     r: ["katuotataki"] },
    { j: "びんとろ",         r: ["bintoro"] },
    { j: "めばちまぐろ",     r: ["mebatimaguro"] },
    { j: "鉄火細巻き",       r: ["tekkahosomaki"] },
    { j: "納豆巻き",         r: ["nattoumaki"] },
    { j: "しんこ巻き",       r: ["sinkomaki"] },
    { j: "かんぴょう巻き",   r: ["kanpyoumaki"] },
    { j: "海鮮太巻き",       r: ["kaisenhutomaki"] },
    { j: "いなり寿司",       r: ["inarizusi"] },
    { j: "厚焼き玉子",       r: ["atuyakitamago"] },
    { j: "だし巻き玉子",     r: ["dasimakitamago"] },
    { j: "えび天握り",       r: ["ebitennigiri"] },
    { j: "いか天握り",       r: ["ikatennigiri"] },
    { j: "たこわさび",       r: ["takowasabi"] },
    { j: "やりいか姿",       r: ["yariikasugata"] },
    { j: "もんごういか",     r: ["mongouika"] },
    { j: "えんがわユッケ",   r: ["engawayukke"] },
    { j: "サーモンマヨ",     r: ["sa-monmayo"] },
    { j: "オニオンサーモン", r: ["onionsa-mon"] },
    { j: "チーズサーモン",   r: ["ti-zusa-mon"] },
    { j: "あさり味噌汁",     r: ["asarimisosiru"] },
    { j: "しじみ赤だし",     r: ["sizimiakadasi"] },
    { j: "あおさ味噌汁",     r: ["aosamisosiru"] },
    { j: "茶碗蒸し銀杏入り", r: ["tyawanmusiginnaniri"] },
    { j: "あがり一丁",       r: ["agariittyou"] },
    { j: "お会計お願いします", r: ["okaikeionegaisimasu"] }
  ];

  const PACK_100_E = [
    { j: "虎視眈々と狙う",           r: ["kositantantonerau"] },
    { j: "疾風迅雷の如く",           r: ["sippuuzinrainogotoku"] },
    { j: "一期一会の出会い",         r: ["itigoitienodeai"] },
    { j: "温故知新の精神",           r: ["onkotisinnoseisin"] },
    { j: "臥薪嘗胆の努力",           r: ["gasinsyoutannodoryoku"] },
    { j: "捲土重来を期す",           r: ["kendotyouraiwokisu"] },
    { j: "四面楚歌の状況",           r: ["simensokanozyoukyou"] },
    { j: "五里霧中の探索",           r: ["gorimutyuunotansaku"] },
    { j: "八方美人の振る舞い",       r: ["happoubizinnnohurumai"] },
    { j: "九死に一生を得る",         r: ["kyuusiniissyouwoeru"] },
    { j: "十人十色の個性",           r: ["zyuunintoironokosei"] },
    { j: "千載一遇のチャンス",       r: ["senzaiitiguunotyansu"] },
    { j: "万物流転の法則",           r: ["banbuturutennnohousoku"] },
    { j: "意気投合する仲間",         r: ["ikitougousurunakama"] },
    { j: "一心不乱に打ち込む",       r: ["issinhuranniutikomu"] },
    { j: "疑心暗鬼に陥る",           r: ["gisinankiniotiiru"] },
    { j: "自画自賛の出来栄え",       r: ["zigazisannodekibae"] },
    { j: "自業自得の結末",           r: ["zigouzitokunoketumatu"] },
    { j: "弱肉強食の世界",           r: ["zyakunikukyousyokunosekai"] },
    { j: "順風満帆な滑り出し",       r: ["zyunpuumanpannnasuberidasi"] },
    { j: "晴耕雨読の暮らし",         r: ["seikouudokunokurasi"] },
    { j: "切磋琢磨し合う",           r: ["sessatakumasiau"] },
    { j: "前代未聞の快挙",           r: ["zendaimimonnokaikyo"] },
    { j: "大器晩成型の才能",         r: ["taikibanseigatanosainou"] },
    { j: "単刀直入に尋ねる",         r: ["tantoutyokunyuunitazuneru"] },
    { j: "朝令暮改の方針",           r: ["tyoureibokainohousin"] },
    { j: "適材適所の配置",           r: ["tekizaitekisyonohaiti"] },
    { j: "天真爛漫な笑顔",           r: ["tensinranmannaegao"] },
    { j: "東奔西走の毎日",           r: ["touhonseisounomainiti"] },
    { j: "二人三脚で歩む",           r: ["nininsankyakudeayumu"] },
    { j: "半信半疑で聞く",           r: ["hansinhangidekiku"] },
    { j: "美辞麗句を並べる",         r: ["bizireikuwonaraberu"] },
    { j: "風林火山の旗印",           r: ["huurinkazannohatazirusi"] },
    { j: "不言実行の職人",           r: ["hugenzikkounosyokunin"] },
    { j: "文武両道を貫く",           r: ["bunburyoudouwoturanuku"] },
    { j: "平穏無事な一日",           r: ["heionbuzinaitiniti"] },
    { j: "本末転倒な議論",           r: ["honmatutentounagiron"] },
    { j: "無我夢中で走る",           r: ["mugamutyuudehasiru"] },
    { j: "油断大敵の終盤",           r: ["yudantaitekinosyuuban"] },
    { j: "理路整然と語る",           r: ["riroseizentokataru"] },
    { j: "和気あいあいとした雰囲気", r: ["wakeaiaitositahunniki"] },
    { j: "以心伝心の連携",           r: ["isindensinnorenkei"] },
    { j: "一朝一夕にはいかない",     r: ["ittyouissekiniwaikanai"] },
    { j: "栄枯盛衰の歴史",           r: ["eikoseisuinorekisi"] },
    { j: "危機一髪の回避",           r: ["kikiippatunokaihi"] },
    { j: "起承転結を意識する",       r: ["kisyoutenketuwoisikisuru"] },
    { j: "言語道断の振る舞い",       r: ["gongodoudannnohurumai"] },
    { j: "支離滅裂な説明",           r: ["sirimeturetunasetumei"] },
    { j: "神出鬼没の動き",           r: ["sinsyutukibotunougoki"] },
    { j: "泰然自若とした態度",       r: ["taizenzizyakutositataido"] }
  ];

  if (typeof W !== "undefined") {
    W.s.push(...EXTRA_WORDS_INITIAL_S, ...PACK_100_S);
    W.e.push(...EXTRA_WORDS_INITIAL_E, ...PACK_100_E);

    applyExpansionToWordList(W.s);
    applyExpansionToWordList(W.e);
  }
})();

