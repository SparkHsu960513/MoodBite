/**
 * 覓食天氣 MoodBite — 前端主程式（極簡清爽版）
 * 流程：歡迎畫面（不問名字）→ 4 題純標題問答 → 背景靜默抓取即時天氣並送交 Gemini → 左右滑動推薦小卡
 */
import { WeatherScene, isMoodDark } from './weatherScene.js';
import { fetchWeatherDirect, recommendOffline } from './staticFallback.js';

const DEFAULT_COORDS = { label: '台北', lat: 25.033964, lng: 121.564468 };
const API_BASE = String(window.MOODBITE_API_BASE || '').replace(/\/$/, '');
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]']);
const USE_BACKEND = Boolean(API_BASE)
  || LOCAL_HOSTS.has(window.location.hostname)
  || window.location.hostname.endsWith('.vercel.app');
const STORAGE_KEYS = {
  preferences: 'moodbite_preferences',
  diningLogs: 'moodbite_dining_logs',
};

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

async function requestApi(path, options = {}) {
  const url = apiUrl(path);
  const res = await fetch(url, options);
  let data = {};
  try {
    data = await res.json();
  } catch {
    // GitHub Pages 的 404 頁面不一定是 JSON，交給呼叫端切換靜態模式。
  }
  if (!res.ok) throw new Error(data.message || `API 回應 ${res.status}：${url}`);
  return data;
}

function readLocalList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeLocalList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getLocalPreferences() {
  return readLocalList(STORAGE_KEYS.preferences);
}

function getLocalDiningLogs() {
  return readLocalList(STORAGE_KEYS.diningLogs);
}

// 問答題目（只保留大標題問題＋簡潔選項，無小標贅述）
const QUIZ_STEPS = [
  {
    key: 'mood',
    title: '今天過得怎麼樣？',
    type: 'single',
    variant: '',
    options: [
      { id: 'tired', emoji: '🔋', title: '快沒電／累了' },
      { id: 'stressed', emoji: '🤯', title: '壓力大／想發洩' },
      { id: 'calm', emoji: '😌', title: '還算平靜' },
      { id: 'happy', emoji: '🥳', title: '開心想慶祝' },
      { id: 'blank', emoji: '🫠', title: '腦袋放空隨便' },
    ],
  },
  {
    key: 'appetite',
    title: '現在有多餓？',
    type: 'single',
    variant: 'alt',
    options: [
      { id: 'starving', emoji: '🦖', title: '超餓／想吃飽' },
      { id: 'normal', emoji: '🍽️', title: '剛剛好' },
      { id: 'light', emoji: '🥗', title: '不太餓／輕食' },
      { id: 'soup', emoji: '🥣', title: '想喝熱湯' },
    ],
  },
  {
    key: 'budget',
    title: '這餐預算大概多少？',
    type: 'single',
    variant: 'purple',
    options: [
      { id: 'budget', emoji: '🪙', title: '$100 內' },
      { id: 'daily', emoji: '🍱', title: '$100–200' },
      { id: 'treat', emoji: '✨', title: '$200–400' },
      { id: 'any', emoji: '🌈', title: '不設限' },
    ],
  },
  {
    key: 'avoid',
    title: '有什麼不想吃的嗎？',
    type: 'avoid',
    quickTags: [
      '不吃辣',
      '不吃牛',
      '不吃豬',
      '不吃海鮮',
      '昨天吃過炸物',
      '不想咬太硬',
      '素食／蔬食',
      '不想吃麵',
    ],
  },
];

const state = {
  userId: localStorage.getItem('moodbite_user_id') || 'guest_web',
  coords: { ...DEFAULT_COORDS },
  weather: null,
  quizIndex: 0,
  survey: {
    mood_id: 'tired',
    mood_label: '快沒電／累了',
    appetite_id: 'normal',
    appetite_label: '剛剛好',
    budget_id: 'daily',
    budget_label: '$100–200',
    avoid_tags: [],
    extra_note: '',
  },
  preferences: [],
  recommendations: [],
  openingLine: '',
  activeCardIdx: 0,
  shuffleSeed: 0,
  loading: false,
};

const $ = (id) => document.getElementById(id);
const weatherScene = new WeatherScene($('weatherCanvas'));

// ============================================================================
// 初始化（背景靜默取得定位與即時天氣，僅用於驅動 Three.js 3D 場景與 Gemini）
// ============================================================================
async function init() {
  bindUIEvents();
  bindCarouselEvents();

  await weatherScene.init('sunny');
  applyThemeMood('sunny');

  // 背景靜默抓取即時天氣
  fetchWeatherSilent(state.coords.lat, state.coords.lng);
  requestGeolocationSilent();
}

function applyThemeMood(mood) {
  document.body.dataset.mood = mood;
  document.body.dataset.theme = isMoodDark(mood) ? 'dark' : 'light';
  weatherScene.setMood(mood);
}

function requestGeolocationSilent() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.coords = {
        label: '目前位置',
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
      fetchWeatherSilent(state.coords.lat, state.coords.lng);
    },
    () => {
      // 失敗時靜默維持預設座標，不跳干擾提示
    },
    { enableHighAccuracy: false, timeout: 6000, maximumAge: 180000 }
  );
}

async function fetchWeatherSilent(lat, lng) {
  try {
    const query = `/api/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`;
    const data = USE_BACKEND ? await requestApi(query) : { weather: await fetchWeatherDirect(lat, lng) };
    state.weather = data.weather;
    applyThemeMood(data.weather.mood || 'sunny');
  } catch {
    // 靜默忽略；Open-Meteo 函式本身也有離線備援值。
  }
}

// ============================================================================
// 事件綁定
// ============================================================================
function bindUIEvents() {
  $('btnStart').addEventListener('click', startSession);

  $('btnBackWelcome').addEventListener('click', () => {
    $('appScreen').classList.add('hidden');
    $('welcomeScreen').classList.remove('hidden');
    weatherScene.setEntered(false);
  });

  $('btnQuizPrev').addEventListener('click', () => {
    if (state.quizIndex > 0) {
      state.quizIndex -= 1;
      renderQuizStep();
    }
  });

  $('btnQuizNext').addEventListener('click', () => {
    if (state.quizIndex < QUIZ_STEPS.length - 1) {
      state.quizIndex += 1;
      renderQuizStep();
    } else {
      state.shuffleSeed = 0;
      submitSurvey();
    }
  });

  $('btnBackToQuiz').addEventListener('click', () => showStage('quiz'));
  $('btnReroll').addEventListener('click', () => {
    state.shuffleSeed += 1;
    submitSurvey(true);
  });
}

async function startSession() {
  if (USE_BACKEND) {
    try {
      const data = await requestApi('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: state.userId }),
      });
      state.userId = data.user.id;
      state.preferences = data.preferences || [];
      localStorage.setItem('moodbite_user_id', state.userId);
    } catch {
      // 本機後端暫時不可用時，仍可使用瀏覽器靜態模式。
      state.preferences = getLocalPreferences();
    }
  } else {
    state.preferences = getLocalPreferences();
  }

  $('welcomeScreen').classList.add('hidden');
  $('appScreen').classList.remove('hidden');
  weatherScene.setEntered(true);

  state.quizIndex = 0;
  showStage('quiz');
  renderQuizStep();
}

function showStage(stage) {
  $('quizStage').classList.toggle('hidden', stage !== 'quiz');
  $('loadingStage').classList.toggle('hidden', stage !== 'loading');
  $('resultStage').classList.toggle('hidden', stage !== 'result');
}

// ============================================================================
// 問答渲染
// ============================================================================
function renderQuizStep() {
  const step = QUIZ_STEPS[state.quizIndex];
  const pct = ((state.quizIndex + 1) / QUIZ_STEPS.length) * 100;
  $('quizProgressFill').style.width = `${pct}%`;
  $('quizStepLabel').textContent = `${state.quizIndex + 1} / ${QUIZ_STEPS.length}`;
  $('btnQuizPrev').disabled = state.quizIndex === 0;
  $('btnQuizNext').textContent = state.quizIndex === QUIZ_STEPS.length - 1 ? '送出' : '下一題';

  const container = $('quizContent');
  container.style.animation = 'none';
  void container.offsetWidth;
  container.style.animation = '';

  if (step.type === 'single') {
    const currentId = state.survey[`${step.key}_id`];
    container.innerHTML = `
      <h2 class="quiz-title">${step.title}</h2>
      <div class="option-grid">
        ${step.options
          .map(
            (opt) => `
          <button type="button" class="option-card ${step.variant} ${opt.id === currentId ? 'active' : ''}" data-opt-id="${opt.id}">
            <span class="opt-emoji">${opt.emoji}</span>
            <span>${opt.title}</span>
          </button>`
          )
          .join('')}
      </div>
    `;

    container.querySelectorAll('.option-card').forEach((card) => {
      card.addEventListener('click', () => {
        const picked = step.options.find((o) => o.id === card.dataset.optId);
        if (!picked) return;
        state.survey[`${step.key}_id`] = picked.id;
        state.survey[`${step.key}_label`] = picked.title;
        container.querySelectorAll('.option-card').forEach((c) => c.classList.toggle('active', c === card));
        setTimeout(() => {
          if (state.quizIndex < QUIZ_STEPS.length - 1) {
            state.quizIndex += 1;
            renderQuizStep();
          }
        }, 200);
      });
    });
    return;
  }

  container.innerHTML = `
    <h2 class="quiz-title">${step.title}</h2>
    <div class="avoid-chips-wrap">
      ${step.quickTags
        .map(
          (tag) => `
        <button type="button" class="avoid-chip ${state.survey.avoid_tags.includes(tag) ? 'active' : ''}" data-tag="${escapeHtml(tag)}">
          ${escapeHtml(tag)}
        </button>`
        )
        .join('')}
    </div>
    <textarea
      id="extraNoteInput"
      class="extra-note-input"
      maxlength="200"
      placeholder="其他補充（選填）"
    >${escapeHtml(state.survey.extra_note)}</textarea>
  `;

  container.querySelectorAll('.avoid-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const t = chip.dataset.tag;
      if (state.survey.avoid_tags.includes(t)) {
        state.survey.avoid_tags = state.survey.avoid_tags.filter((x) => x !== t);
        chip.classList.remove('active');
      } else {
        state.survey.avoid_tags.push(t);
        chip.classList.add('active');
      }
    });
  });

  $('extraNoteInput').addEventListener('input', (e) => {
    state.survey.extra_note = e.target.value;
  });
}

// ============================================================================
// 送出問卷給後端 Gemini
// ============================================================================
async function submitSurvey() {
  if (state.loading) return;
  state.loading = true;
  clearAlert();
  showStage('loading');

  try {
    const payload = {
      user_id: state.userId,
      lat: state.coords.lat,
      lng: state.coords.lng,
      shuffle_seed: state.shuffleSeed,
      survey: {
        ...state.survey,
        location_label: state.coords.label,
      },
    };
    let data;
    if (USE_BACKEND) {
      data = await requestApi('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      });
    } else {
      if (!state.weather) state.weather = await fetchWeatherDirect(state.coords.lat, state.coords.lng);
      const logs = getLocalDiningLogs();
      data = {
        ...recommendOffline(
          state.weather,
          payload.survey,
          logs.map((log) => log.place_name),
          getLocalPreferences().filter((pref) => pref.status === 'blacklist').map((pref) => pref.place_name),
          state.shuffleSeed,
        ),
        weather: state.weather,
      };
    }

    if (data.weather) {
      state.weather = data.weather;
      applyThemeMood(data.weather.mood || 'sunny');
    }

    state.openingLine = data.opening_line || '';
    state.recommendations = data.recommendations || [];
    state.activeCardIdx = 0;

    renderResults();
    showStage('result');
  } catch (err) {
    showAlert(`無法取得推薦：${err.message}`);
    showStage('quiz');
  } finally {
    state.loading = false;
  }
}

// ============================================================================
// 左右滑動推薦小卡（支援任意張卡片數量）
// ============================================================================
function renderResults() {
  $('openingLineText').textContent = state.openingLine;

  const track = $('cardTrack');
  const dots = $('carouselDots');
  track.innerHTML = '';
  dots.innerHTML = '';

  const prefMap = new Map(state.preferences.map((p) => [p.place_name, p.status]));
  const total = state.recommendations.length;

  state.recommendations.forEach((rec, idx) => {
    const card = document.createElement('article');
    card.className = `dish-card glass-panel ${idx === 0 ? 'is-active' : ''}`;
    card.dataset.variant = String(idx % 4);

    const isFav = prefMap.get(rec.dish_name) === 'whitelist';
    const tagsHtml = (rec.flavor_tags || [])
      .map((t) => `<span class="flavor-pill">#${escapeHtml(t)}</span>`)
      .join('');
    const numStr = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

    card.innerHTML = `
      <div>
        <div class="dish-top">
          <span class="cat-badge">${escapeHtml(rec.category)}</span>
          <span class="card-index">${numStr}</span>
        </div>
        <h3 class="dish-name">${escapeHtml(rec.dish_name)}</h3>
        <div class="flavor-tags">${tagsHtml}</div>
        <p class="dish-reason">${escapeHtml(rec.reason)}</p>
      </div>

      <div class="dish-actions">
        <button type="button" class="act-btn eat" data-action="eat">吃這道</button>
        <button type="button" class="act-btn like ${isFav ? 'active' : ''}" data-action="like">
          ${isFav ? '已收藏' : '收藏'}
        </button>
        <a class="act-btn map" href="${escapeUrl(rec.maps_search_url)}" target="_blank" rel="noopener noreferrer">
          在地圖搜「${escapeHtml(rec.search_keyword)}」
        </a>
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      scrollToCard(idx);
    });
    card.querySelector('[data-action="eat"]').addEventListener('click', () => handleLogDish(rec));
    card.querySelector('[data-action="like"]').addEventListener('click', () => handleDishPref(rec, isFav ? 'remove' : 'whitelist'));
    track.appendChild(card);

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `dot-btn ${idx === 0 ? 'active' : ''}`;
    dot.ariaLabel = `第 ${idx + 1} 張`;
    dot.addEventListener('click', () => scrollToCard(idx));
    dots.appendChild(dot);
  });

  requestAnimationFrame(() => scrollToCard(0, 'instant'));
}

function scrollToCard(idx, behavior = 'smooth') {
  const track = $('cardTrack');
  const cards = track.querySelectorAll('.dish-card');
  if (!cards.length) return;
  const clamped = Math.max(0, Math.min(cards.length - 1, idx));
  const target = cards[clamped];
  const left = target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2;
  track.scrollTo({ left, behavior });
  setActiveCard(clamped);
}

function setActiveCard(idx) {
  state.activeCardIdx = idx;
  const cards = $('cardTrack').querySelectorAll('.dish-card');
  const dots = $('carouselDots').querySelectorAll('.dot-btn');
  cards.forEach((c, i) => c.classList.toggle('is-active', i === idx));
  dots.forEach((d, i) => d.classList.toggle('active', i === idx));
  $('btnSlidePrev').disabled = idx <= 0;
  $('btnSlideNext').disabled = idx >= cards.length - 1;
}

function bindCarouselEvents() {
  const track = $('cardTrack');
  $('btnSlidePrev').addEventListener('click', () => scrollToCard(state.activeCardIdx - 1));
  $('btnSlideNext').addEventListener('click', () => scrollToCard(state.activeCardIdx + 1));

  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') scrollToCard(state.activeCardIdx - 1);
    if (e.key === 'ArrowRight') scrollToCard(state.activeCardIdx + 1);
  });

  let scrollTimer = null;
  track.addEventListener('scroll', () => {
    if (scrollTimer) cancelAnimationFrame(scrollTimer);
    scrollTimer = requestAnimationFrame(() => {
      const cards = track.querySelectorAll('.dish-card');
      if (!cards.length) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      cards.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - center);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      });
      setActiveCard(bestIdx);
    });
  }, { passive: true });

  let isDown = false;
  let startX = 0;
  let startScroll = 0;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('button, a')) return;
    isDown = true;
    startX = e.clientX;
    startScroll = track.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDown) return;
    track.scrollLeft = startScroll - (e.clientX - startX);
  });
  window.addEventListener('pointerup', () => {
    isDown = false;
  });
}

// ============================================================================
// 紀錄與收藏
// ============================================================================
async function handleLogDish(rec) {
  if (!USE_BACKEND) {
    const logs = getLocalDiningLogs();
    logs.unshift({
      id: `local_${Date.now()}`,
      user_id: state.userId,
      place_id: `dish_${rec.dish_name}`,
      place_name: rec.dish_name,
      rating: 5,
      tag: rec.category,
      eaten_at: new Date().toISOString(),
    });
    writeLocalList(STORAGE_KEYS.diningLogs, logs.slice(0, 50));
    showToast(`已記錄「${rec.dish_name}」`);
    return;
  }
  try {
    const data = await requestApi('/api/dining-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: state.userId,
        place_id: `dish_${rec.dish_name}`,
        place_name: rec.dish_name,
        rating: 5,
        tag: rec.category,
      }),
    });
    showToast(`已記錄「${rec.dish_name}」`);
  } catch {
    showToast('記錄失敗');
  }
}

async function handleDishPref(rec, status) {
  const pid = `dish_${rec.dish_name}`;
  if (!USE_BACKEND) {
    let preferences = getLocalPreferences().filter((pref) => pref.place_id !== pid);
    if (status !== 'remove') {
      preferences.unshift({
        id: `local_${Date.now()}`,
        user_id: state.userId,
        place_id: pid,
        place_name: rec.dish_name,
        status,
        updated_at: new Date().toISOString(),
      });
    }
    writeLocalList(STORAGE_KEYS.preferences, preferences);
    state.preferences = preferences;
    showToast(status === 'remove' ? `已取消收藏「${rec.dish_name}」` : `已收藏「${rec.dish_name}」`);
    renderResults();
    return;
  }
  try {
    if (status === 'remove') {
      const data = await requestApi(`/api/preferences/${encodeURIComponent(state.userId)}/${encodeURIComponent(pid)}`, { method: 'DELETE' });
      state.preferences = data.preferences || [];
      showToast(`已取消收藏「${rec.dish_name}」`);
    } else {
      const data = await requestApi('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: state.userId,
          place_id: pid,
          place_name: rec.dish_name,
          status,
        }),
      });
      state.preferences = data.preferences || [];
      showToast(`已收藏「${rec.dish_name}」`);
    }
    renderResults();
  } catch {
    showToast('操作失敗');
  }
}

// ============================================================================
// 工具函式
// ============================================================================
function showAlert(msg) {
  $('alertBanner').textContent = msg;
  $('alertBanner').classList.remove('hidden');
}

function clearAlert() {
  $('alertBanner').classList.add('hidden');
}

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('toastStack').appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 240);
  }, 2400);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeUrl(str) {
  const s = String(str ?? '');
  return /^https?:\/\//i.test(s) ? escapeHtml(s) : '#';
}

init();
