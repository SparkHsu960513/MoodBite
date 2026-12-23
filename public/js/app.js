/**
 * 覓食天氣 MoodBite — 前端主程式（極簡清爽版）
 * 流程：歡迎畫面（不問名字）→ 4 題純標題問答 → 背景靜默抓取即時天氣 → 左右滑動推薦小卡
 */
import { WeatherScene, isMoodDark } from './weatherScene.js';
import { fetchWeatherDirect, recommendOffline } from './staticFallback.js';

const DEFAULT_COORDS = { label: '台北', lat: 25.033964, lng: 121.564468 };
const GEMINI_KEY_STORAGE = 'moodbite_gemini_api_key';
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
// 選擇 'browser' 使用下方自行填入的 key；選擇 'vercel' 使用 Vercel 的 GEMINI_KEY 環境變數。
const GEMINI_KEY_SOURCE = 'vercel';
const GEMINI_BROWSER_API_KEY = '';
const STORAGE_KEYS = {
  preferences: 'moodbite_preferences',
  diningLogs: 'moodbite_dining_logs',
};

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
    type: 'budget',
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
    budget_amount: 200,
    budget_label: '約 $200',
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
// 初始化（背景靜默取得定位與即時天氣，用於驅動 Three.js 3D 場景）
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
    state.weather = await fetchWeatherDirect(lat, lng);
    applyThemeMood(state.weather.mood || 'sunny');
  } catch {
    // 靜默忽略；Open-Meteo 函式本身也有離線備援值。
  }
}

// ============================================================================
// 事件綁定
// ============================================================================
function bindUIEvents() {
  $('btnStart').addEventListener('click', startSession);
  $('btnGeminiKey').addEventListener('click', configureGeminiKey);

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

function configureGeminiKey() {
  const current = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  const key = window.prompt('貼上你的 Gemini API Key。金鑰只會存在此瀏覽器，並由此網頁直接呼叫 Gemini。', current);
  if (key === null) return;
  if (key.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
  else localStorage.removeItem(GEMINI_KEY_STORAGE);
  showToast(key.trim() ? 'Gemini API Key 已儲存於此瀏覽器' : '已清除 Gemini API Key');
}

async function requestGeminiRecommendations(payload) {
  if (GEMINI_KEY_SOURCE === 'vercel') {
    const response = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || `Vercel API 回應 ${response.status}`);
    return result;
  }

  const apiKey = GEMINI_BROWSER_API_KEY.trim() || localStorage.getItem(GEMINI_KEY_STORAGE);
  if (!apiKey) return null;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: '你是台灣在地飲食顧問。根據使用者心情、食量、預算、避吃條件與天氣，推薦三道容易在台灣找到的餐點。尊重所有飲食限制。只輸出符合指定 JSON schema 的資料。' }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify({ weather: payload.weather, survey: payload.survey, recentDishes: payload.recentDishes, shuffleSeed: payload.shuffleSeed }) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT', required: ['opening_line', 'recommendations'],
          properties: {
            opening_line: { type: 'STRING' },
            recommendations: { type: 'ARRAY', items: { type: 'OBJECT', required: ['dish_name', 'category', 'reason', 'search_keyword', 'flavor_tags'], properties: {
              dish_name: { type: 'STRING' }, category: { type: 'STRING' }, reason: { type: 'STRING' },
              search_keyword: { type: 'STRING' }, flavor_tags: { type: 'ARRAY', items: { type: 'STRING' } },
            } } },
          },
        },
      },
    }),
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`Gemini 回傳無法讀取的內容（HTTP ${response.status}）`);
  }
  if (!response.ok) throw new Error(`Gemini API ${response.status}：${result.error?.message || '請確認 API key、模型權限與金鑰限制'}`);
  const text = result.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
  if (!text) throw new Error('Gemini 沒有回傳推薦內容');
  return JSON.parse(text);
}

async function startSession() {
  state.preferences = getLocalPreferences();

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

  if (step.type === 'budget') {
    const amount = Number(state.survey.budget_amount || 200);
    const progress = ((amount - 50) / 950) * 100;
    container.innerHTML = `
      <h2 class="quiz-title">${step.title}</h2>
      <div class="budget-picker">
        <div class="budget-current"><span>每餐預算</span><strong id="budgetValue">$${amount}</strong></div>
        <input id="budgetRange" class="budget-range" type="range" min="50" max="1000" step="10" value="${amount}" aria-label="每餐預算，50 到 1000 元" style="--range-progress:${progress}%">
        <div class="budget-range-labels"><span>$50</span><span>$1,000</span></div>
        <p class="budget-hint">拖曳滑桿選擇大約金額</p>
      </div>
    `;
    $('budgetRange').addEventListener('input', (event) => {
      const value = Number(event.target.value);
      state.survey.budget_amount = value;
      state.survey.budget_label = `約 $${value}`;
      state.survey.budget_id = value <= 150 ? 'budget' : value <= 300 ? 'daily' : value <= 600 ? 'treat' : 'any';
      $('budgetValue').textContent = `$${value}`;
      event.target.style.setProperty('--range-progress', `${((value - 50) / 950) * 100}%`);
    });
    return;
  }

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
// 根據問卷與本機資料產生推薦
// ============================================================================
async function submitSurvey() {
  if (state.loading) return;
  state.loading = true;
  const loadingStartedAt = performance.now();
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
    if (!state.weather) state.weather = await fetchWeatherDirect(state.coords.lat, state.coords.lng);
    const logs = getLocalDiningLogs();
    const recentDishes = logs.map((log) => log.place_name);
    const offlineData = {
      ...recommendOffline(
        state.weather,
        payload.survey,
        recentDishes,
        getLocalPreferences().filter((pref) => pref.status === 'blacklist').map((pref) => pref.place_name),
        state.shuffleSeed,
      ),
      weather: state.weather,
    };
    try {
      const geminiData = await requestGeminiRecommendations({
        weather: state.weather,
        survey: payload.survey,
        recentDishes,
        shuffleSeed: state.shuffleSeed,
      });
      data = geminiData ? { ...geminiData, weather: state.weather } : offlineData;
    } catch (error) {
      console.warn('[MoodBite] Gemini 呼叫失敗，改用內建推薦：', error);
      data = offlineData;
      const detail = error instanceof TypeError
        ? '瀏覽器無法連到 Gemini，可能是預覽來源的跨網域限制；建議切換到 Vercel 模式。'
        : error.message;
      showAlert(`Gemini 連線失敗：${detail}（目前先顯示內建推薦）`);
    }

    // 讓思考動畫至少完整播放 3 秒；較慢的 API 則等回覆後立即繼續。
    const remainingLoadingMs = Math.max(0, 3000 - (performance.now() - loadingStartedAt));
    if (remainingLoadingMs > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, remainingLoadingMs));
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
    const remainingLoadingMs = Math.max(0, 3000 - (performance.now() - loadingStartedAt));
    if (remainingLoadingMs > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, remainingLoadingMs));
    }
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
}

async function handleDishPref(rec, status) {
  const pid = `dish_${rec.dish_name}`;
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
