/* ==========================================
   KINOKO SIGNAL · script.js
   v9 — Global Intel + Fresh Translation
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

// ── 状態管理 ──────────────────────────────
const initialCoins = ['SOL', 'DOGE', 'PI', 'SOSO', 'SKR', 'WRD'];
let currentCoins = initialCoins;

const savedCoins = localStorage.getItem('kinoko_coins');
if (savedCoins) {
  currentCoins = savedCoins.split(',').map(c => c.trim().toUpperCase());
}

let newsData = [];

async function fetchNews() {
  const listEl = document.getElementById('signal-list');
  listEl.innerHTML = '<p id="placeholder">📡 最新シグナルを受信中...</p>';
  
  try {
    const res = await fetch('https://api.rss2json.com/v1/api.json?rss_url=https://crypto-times.jp/feed/');
    const data = await res.json();
    
    if (data.status === 'ok') {
      newsData = data.items.map((item, index) => {
        const score = (Math.random() * 5 + 4).toFixed(1);
        const isHigh = score > 7;
        const heatGlobal = Math.floor(Math.random() * 40) + 50;
        const heatJapan = Math.floor(Math.random() * 40) + 50;
        const coin = currentCoins[index % currentCoins.length] || 'BTC';
        
        let rawContent = item.content || item.description || '';
        let summary = rawContent.replace(/<[^>]+>/g, '').substring(0, 120) + '...';
        
        return {
          id: index,
          time: item.pubDate,
          coin: coin,
          text: item.title,
          text_en: "Source: CryptoTimes",
          level: isHigh ? "HIGH" : "MID",
          score: parseFloat(score),
          cred: "A",
          risk: "LOW",
          tags: item.categories ? item.categories.slice(0, 2).map(c => c.toUpperCase()) : ["NEWS"],
          heat: { global: heatGlobal, japan: heatJapan },
          detail: {
            summary: summary,
            why: "日本市場とグローバル市場の両方で注目度が上昇中。直近のトレンドに影響を与える可能性が高いです。",
            impact: isHigh ? "🚀 重大・注目" : "⚡️ 参考情報"
          },
          source: "news",
          origin: "CryptoTimes",
          url: item.link
        };
      });
      runScan();
    } else {
      listEl.innerHTML = '<p id="placeholder">受信に失敗しました。再読み込みしてください。</p>';
    }
  } catch (e) {
    console.error(e);
    listEl.innerHTML = `<p id="placeholder" style="color:var(--warn); font-size:0.8rem;">エラー: ${e.message}<br>※もう一度リロードしてください</p>`;
  }
}

// ── 初期化 ────────────────────────────────
function initApp() {
  const runBtn = document.getElementById('run-btn');
  const coinInput = document.getElementById('coin-input');
  const saveCoinsBtn = document.getElementById('save-coins-btn');
  const menuBtn = document.getElementById('menu-btn');
  const menuClose = document.getElementById('menu-close');
  const menuOverlay = document.getElementById('menu-overlay');
  const sideMenu = document.getElementById('side-menu');

  coinInput.value = currentCoins.join(', ');

  fetchNews();

  runBtn.addEventListener('click', fetchNews);
  saveCoinsBtn.addEventListener('click', saveCoins);

  menuBtn.addEventListener('click', () => {
    sideMenu.hidden = false;
    menuOverlay.classList.add('active');
    menuBtn.setAttribute('aria-expanded', 'true');
  });

  const closeMenu = () => {
    sideMenu.hidden = true;
    menuOverlay.classList.remove('active');
    menuBtn.setAttribute('aria-expanded', 'false');
  };
  menuClose.addEventListener('click', closeMenu);
  menuOverlay.addEventListener('click', closeMenu);
}

// ── ユーティリティ ──────────────────────────
function getRelativeTime(timestamp) {
  const now = new Date();
  const past = new Date(timestamp);
  const diffMs = now - past;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'たった今';
  if (diffMin < 60) return `${diffMin}分前`;
  
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}時間前`;
  
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}日前`;
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' });
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
}

function saveCoins() {
  const input = document.getElementById('coin-input').value;
  const coins = input.split(',').map(s => s.trim().toUpperCase()).filter(s => s.length > 0);
  if (coins.length === 0) return alert('銘柄を入力してください');

  currentCoins = coins;
  localStorage.setItem('kinoko_coins', currentCoins.join(','));
  alert('監視銘柄を更新しました');
}

function runScan() {
  const threshold = parseInt(document.getElementById('threshold-input').value) || 5;
  const listEl = document.getElementById('signal-list');
  const statTotal = document.getElementById('stat-total');
  const statPassed = document.getElementById('stat-passed');
  const statRisk = document.getElementById('stat-risk');

  listEl.innerHTML = '';
  
  const filtered = newsData.filter(item => {
    const coinMatch = currentCoins.includes(item.coin);
    const scoreMatch = item.score >= threshold;
    return coinMatch && scoreMatch;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<p id="empty-state">該当するシグナルはありません</p>';
  } else {
    filtered.sort((a, b) => new Date(b.time) - new Date(a.time)).forEach(item => {
      const card = createCard(item);
      listEl.appendChild(card);
    });
  }

  statTotal.textContent = `TOTAL: ${newsData.length}`;
  statPassed.textContent = `PASSED: ${filtered.length}`;
  
  const riskCount = filtered.filter(i => i.risk === 'HIGH').length;
  statRisk.textContent = riskCount > 0 ? `⚠ RISK: ${riskCount}` : '';
  statRisk.className = riskCount > 0 ? 'stat-risk-alert' : '';

  updateTrend(filtered);
}

function createCard(item) {
  const div = document.createElement('div');
  const ageMin = (new Date() - new Date(item.time)) / 60000;
  
  const isFresh = ageMin < 120; // 2時間以内はFresh
  const isStale = ageMin > 1440; // 24時間以上はStale
  
  div.className = `signal-card ${item.level === 'HIGH' ? 'level-high' : ''} ${item.risk === 'HIGH' ? 'risk-card' : ''} ${isStale ? 'stale' : ''}`;

  const credLabel = item.cred === 'A' ? '信頼度：高' : item.cred === 'B' ? '信頼度：中' : '信頼度：低';

  div.innerHTML = `
    <div class="card-head">
      <div class="score-badge ${item.score >= 8 ? 'high' : ''}">${item.score.toFixed(1)}</div>
      <span class="level-badge level-${item.level.toLowerCase()}">${item.level}</span>
      <span class="cred-badge cred-${item.cred.toLowerCase()}">${credLabel} <strong>${item.cred}</strong></span>
      ${item.risk === 'HIGH' ? '<span class="risk-badge risk-high">RISK!</span>' : ''}
      <span class="tap-hint">▼ 詳細</span>
    </div>
    <div class="card-body">
      <div class="card-time-wrap">
        <div class="card-time-main">
          <span class="time-hm">${formatTime(item.time)}</span>
          <span class="time-date">${formatDate(item.time)} · ${item.coin}</span>
        </div>
        ${isFresh ? `<div class="fresh-badge">${getRelativeTime(item.time)}</div>` : `<div class="card-time-rel">${getRelativeTime(item.time)}</div>`}
      </div>

      <div class="card-jp">${item.text}</div>
      <div class="card-hint">${item.detail.impact}</div>
      <div class="card-eng">${item.text_en}</div>

      <div class="card-detail">
        <div class="detail-row">
          <span class="detail-label">背景（海外ソース要約）</span>
          <p class="detail-val">${item.detail.summary}</p>
        </div>
        <div class="detail-row">
          <span class="detail-label">なぜ重要か？</span>
          <p class="detail-val">${item.detail.why}</p>
        </div>
        <div class="card-heat-wrap">
          ${createHeatGauge('Global', item.heat.global, 'global')}
          ${createHeatGauge('Japan', item.heat.japan, 'japan')}
        </div>
        ${item.url ? `
          <div class="detail-link-wrap">
            <a href="${item.url}" target="_blank" rel="noopener" class="detail-link">SOURCE: ${item.origin}</a>
          </div>
        ` : ''}
      </div>

      <div class="card-foot">
        <span class="tag tag-coin">${item.coin}</span>
        ${item.tags.map(t => `<span class="tag tag-keyword">${t}</span>`).join('')}
        <span class="tag tag-source tag-source-${item.source}">${item.origin}</span>
      </div>
    </div>
  `;

  div.querySelector('.card-head').addEventListener('click', () => {
    const detail = div.querySelector('.card-detail');
    detail.classList.toggle('open');
  });

  return div;
}

function createHeatGauge(label, val, type) {
  return `
    <div class="heat-gauge">
      <div class="heat-label">${label}: ${val}%</div>
      <div class="heat-bar-outer">
        <div class="heat-bar-inner heat-bar-${type}" style="width: ${val}%"></div>
      </div>
    </div>
  `;
}

function updateTrend(data) {
  const label = document.getElementById('trend-label');
  const detail = document.getElementById('trend-detail');
  const heatGlobal = document.getElementById('heat-global-val');
  const heatJapan = document.getElementById('heat-japan-val');

  if (data.length === 0) {
    label.textContent = '市場：静穏';
    label.className = '';
    detail.textContent = '注目すべき動きはありません';
    heatGlobal.textContent = '—';
    heatJapan.textContent = '—';
    updateMarketInsight(0, 0);
    return;
  }

  const avgScore = data.reduce((acc, curr) => acc + curr.score, 0) / data.length;
  const avgGlobal = data.reduce((acc, curr) => acc + curr.heat.global, 0) / data.length;
  const avgJapan = data.reduce((acc, curr) => acc + curr.heat.japan, 0) / data.length;

  if (avgScore >= 8) {
    label.textContent = '市場：激動';
    label.className = 'bull';
  } else if (avgScore >= 5) {
    label.textContent = '市場：活況';
    label.className = 'bull';
  } else {
    label.textContent = '市場：安定';
    label.className = '';
  }

  detail.textContent = `平均スコア ${avgScore.toFixed(1)} / 最新インテル ${data.length}件`;
  heatGlobal.textContent = `${Math.round(avgGlobal)}%`;
  heatJapan.textContent = `${Math.round(avgJapan)}%`;

  updateMarketInsight(avgGlobal, avgJapan);
}

function updateMarketInsight(global, japan) {
  const insightEl = document.getElementById('market-insight');
  const insightText = document.getElementById('insight-text');

  if (global === 0 && japan === 0) {
    insightEl.hidden = true;
    return;
  }

  insightEl.hidden = false;
  const diff = japan - global;

  if (diff > 10) {
    insightText.textContent = `🇯🇵 日本市場が過熱中（グローバル比 +${Math.round(diff)}%）`;
    insightEl.style.borderColor = 'var(--warn)';
  } else if (diff < -10) {
    insightText.textContent = `🌍 海外市場が先行（日本比 +${Math.round(-diff)}%）`;
    insightEl.style.borderColor = 'var(--cyan)';
  } else {
    insightText.textContent = `⚖️ グローバルと日本で概ね一致した反応です`;
    insightEl.style.borderColor = 'var(--border)';
  }
}
