/**
 * 靜態網頁模式：不依賴 Python 後端與 Gemini 金鑰。
 * 天氣直接讀取 Open-Meteo；推薦、收藏與吃過紀錄在瀏覽器 localStorage 處理。
 */

const WEATHER_CODES = {
  storm: new Set([95, 96, 99]),
  rain: new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]),
  cloudy: new Set([1, 2, 3, 45, 48]),
  cold: new Set([71, 73, 75, 77, 85, 86]),
};

export function classifyWeatherMood(code, apparentTemp, precipitation, isDay) {
  if (WEATHER_CODES.storm.has(code)) return { mood: 'storm', label: '雷陣雨' };
  if (precipitation >= 0.3 || WEATHER_CODES.rain.has(code)) return { mood: 'rainy', label: '下雨天' };
  if (!isDay && apparentTemp >= 14) return { mood: 'night', label: '暖夜微風' };
  if (apparentTemp >= 30) return { mood: 'hot', label: '炎熱悶熱' };
  if (apparentTemp <= 15 || WEATHER_CODES.cold.has(code)) return { mood: 'cold', label: '微涼偏冷' };
  if (WEATHER_CODES.cloudy.has(code)) return { mood: 'cloudy', label: code <= 2 ? '晴時多雲' : '多雲微陰' };
  return { mood: 'sunny', label: '晴朗暖陽' };
}

export async function fetchWeatherDirect(lat, lng) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: lat.toFixed(5),
    longitude: lng.toFixed(5),
    current: 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day',
    timezone: 'auto',
  });

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Open-Meteo HTTP ${response.status}`);
    const data = await response.json();
    const current = data.current || {};
    const temperature = Number(current.temperature_2m ?? 23);
    const apparent = Number(current.apparent_temperature ?? temperature);
    const precipitation = Number(current.precipitation ?? 0);
    const code = Number(current.weather_code ?? 0);
    const isDay = Number(current.is_day ?? 1);
    const weatherMood = classifyWeatherMood(code, apparent, precipitation, isDay);
    return {
      temperature_c: Number(temperature.toFixed(1)),
      apparent_temp_c: Number(apparent.toFixed(1)),
      precipitation_mm: Number(precipitation.toFixed(2)),
      weather_code: code,
      wind_speed_kmh: Number(Number(current.wind_speed_10m ?? 5).toFixed(1)),
      is_day: isDay,
      mood: weatherMood.mood,
      condition_label: weatherMood.label,
      source: 'open-meteo',
      cached: false,
    };
  } catch {
    const hour = new Date().getHours();
    const isDay = hour >= 6 && hour < 18 ? 1 : 0;
    const temperature = isDay ? 24 : 19.5;
    const weatherMood = classifyWeatherMood(isDay ? 0 : 1, temperature, 0, isDay);
    return {
      temperature_c: temperature,
      apparent_temp_c: temperature,
      precipitation_mm: 0,
      weather_code: 0,
      wind_speed_kmh: 6.5,
      is_day: isDay,
      mood: weatherMood.mood,
      condition_label: `${weatherMood.label}（備援）`,
      source: 'fallback',
      cached: false,
    };
  }
}

const DISH_POOL = [
  ['剝皮辣椒雞湯麵', '首選療癒', '剝皮辣椒雞湯麵', ['暖胃熱湯', '微甘微辣', '好入口'], ['hot', 'soup', 'spicy', 'soft'], 220],
  ['濃郁豚骨拉麵', '首選療癒', '豚骨拉麵', ['濃郁高湯', '暖身飽足', '免啃骨'], ['hot', 'soup', 'soft', 'pork'], 320],
  ['日式滑蛋豬排丼', '首選療癒', '豬排丼', ['鹹甜滑蛋', '紮實飽足', '酥脆滿足'], ['hot', 'fried', 'heavy', 'pork'], 260],
  ['紅燒半筋半肉牛肉麵', '首選療癒', '紅燒牛肉麵', ['濃郁暖胃', '大份量', '經典耐吃'], ['hot', 'soup', 'beef', 'heavy'], 280],
  ['韓式泡菜豆腐鍋', '首選療癒', '泡菜豆腐鍋', ['酸辣夠味', '熱湯舒壓', '免啃骨'], ['hot', 'soup', 'spicy', 'soft'], 250],
  ['菇菇麻油雞麵線（素）', '首選療癒', '素食麻油麵線', ['麻油暖香', '蔬食友善', '滑順暖身'], ['hot', 'soup', 'vegetarian', 'soft'], 180],
  ['香菇肉燥芋頭鹹粥', '首選療癒', '芋頭鹹粥', ['綿密暖胃', '不用費力咬', '古早味'], ['hot', 'soup', 'soft', 'pork'], 130],
  ['越式豬肉河粉', '清爽備案', '越式豬肉河粉', ['清香檸檬', '湯頭爽口', '好消化'], ['hot', 'soup', 'light', 'soft', 'pork'], 190],
  ['和風胡麻雞肉冷麵', '清爽備案', '胡麻雞肉冷麵', ['沁涼開胃', '低負擔', '香濃胡麻'], ['cold', 'light', 'soft'], 160],
  ['鮮蔬嫩雞溫沙拉便當', '清爽備案', '健康餐盒 嫩雞', ['原型食物', '清爽飽足', '色彩豐富'], ['cold', 'light', 'soft'], 190],
  ['夏威夷鮭魚波奇碗', '清爽備案', '波奇碗 鮭魚', ['冰涼爽口', '蛋白質足', '顏值高'], ['cold', 'seafood', 'light'], 260],
  ['柚香冷蕎麥麵', '清爽備案', '冷蕎麥麵', ['清爽不膩', '微涼好入口', '輕盈'], ['cold', 'vegetarian', 'light', 'soft'], 180],
  ['蕃茄蛋花湯配清炒時蔬', '清爽備案', '蕃茄蛋花湯', ['酸甜開胃', '暖胃無負擔', '家常感'], ['hot', 'soup', 'vegetarian', 'soft', 'light'], 130],
  ['古早味雞肉飯便當', '快速省錢', '雞肉飯便當', ['出餐超快', '香而不膩', '高 CP 值'], ['hot', 'fast', 'soft', 'cheap'], 120],
  ['招牌滷肉飯加貢丸湯', '快速省錢', '滷肉飯 貢丸湯', ['百元有找', '隨買隨吃', '台式經典'], ['hot', 'fast', 'pork', 'cheap', 'soft'], 100],
  ['鮮肉餛飩湯麵', '快速省錢', '鮮肉餛飩麵', ['清甜暖胃', '平價飽足', '好吞嚥'], ['hot', 'soup', 'pork', 'fast', 'cheap', 'soft'], 110],
  ['超商地瓜＋溏心蛋＋豆漿', '快速省錢', '便利商店', ['免排隊', '控預算', '好消化'], ['fast', 'vegetarian', 'healthy', 'cheap', 'soft'], 100],
  ['蔬菜蛋餅加溫豆漿', '快速省錢', '蔬菜蛋餅', ['銅板輕食', '現做快速', '爽口不膩'], ['hot', 'fast', 'vegetarian', 'cheap'], 90],
  ['高麗菜水餃配酸辣湯', '快速省錢', '水餃 酸辣湯', ['飽足感強', '隨處可買', '微酸開胃'], ['hot', 'soup', 'fast', 'cheap', 'pork'], 120],
];

function violates(dish, avoidText) {
  const [name, , , , flags] = dish;
  if (/(不吃辣|不要辣|怕辣|戒辣)/.test(avoidText) && (flags.includes('spicy') || name.includes('辣') || name.includes('泡菜'))) return true;
  if (/(不吃牛|不要牛|無牛)/.test(avoidText) && (flags.includes('beef') || name.includes('牛'))) return true;
  if (/(不吃豬|不要豬|無豬)/.test(avoidText) && (flags.includes('pork') || /豬|滷肉|貢丸|餛飩|水餃/.test(name))) return true;
  if (/(海鮮|魚|蝦|蛤|蚵|蟹)/.test(avoidText) && (flags.includes('seafood') || /蛤|魚|蝦|鮭/.test(name))) return true;
  if (/(炸物|油炸|太油)/.test(avoidText) && flags.includes('fried')) return true;
  if (/(素食|純素|蔬食|不吃肉)/.test(avoidText) && !flags.includes('vegetarian')) return true;
  if (/(不想咬|太硬|牙|懶得咬|剝殼|啃骨)/.test(avoidText) && !flags.includes('soft') && !flags.includes('light')) return true;
  return false;
}

export function recommendOffline(weather, survey, recentDishes = [], blacklistDishes = [], shuffleSeed = 0) {
  const apparent = Number(weather?.apparent_temp_c ?? 23);
  const weatherMood = weather?.mood || 'sunny';
  const budgetCap = Number(survey?.budget_amount ?? ({ budget: 110, daily: 200, treat: 400, any: 999 }[survey?.budget_id] || 200));
  const avoidText = [...(survey?.avoid_tags || []), survey?.extra_note || ''].join(' ');
  const banned = new Set([...recentDishes, ...blacklistDishes]);
  const random = (index) => {
    const value = Math.sin((shuffleSeed + 1) * 9176 + index * 1931 + Date.now() / 3600000) * 10000;
    return value - Math.floor(value);
  };
  const categories = ['首選療癒', '清爽備案', '快速省錢'];
  const selected = [];

  categories.forEach((category, categoryIndex) => {
    let pool = DISH_POOL.filter((dish) => dish[1] === category && !violates(dish, avoidText));
    if (!pool.length) pool = DISH_POOL.filter((dish) => !violates(dish, avoidText));
    pool = pool.filter((dish) => !selected.some((picked) => picked[0] === dish[0]));
    pool.sort((a, b) => score(b, categoryIndex) - score(a, categoryIndex));
    selected.push(pool[0] || DISH_POOL[categoryIndex]);
  });

  function score(dish, index) {
    const [, , , , flags, maxBudget] = dish;
    let value = random(index) * 2;
    if (!banned.has(dish[0])) value += 2.5;
    if (maxBudget <= budgetCap) value += 2;
    if (['rainy', 'storm', 'cold'].includes(weatherMood) || apparent <= 17) {
      if (flags.includes('soup') || flags.includes('hot')) value += 2.4;
    } else if (weatherMood === 'hot' || apparent >= 29) {
      if (flags.includes('cold') || flags.includes('light')) value += 2.5;
    }
    if (survey?.mood_id === 'tired' && flags.includes('soft')) value += 2.2;
    if (survey?.mood_id === 'stressed' && (flags.includes('spicy') || flags.includes('comfort'))) value += 2.1;
    if (survey?.appetite_id === 'starving' && flags.includes('heavy')) value += 1.6;
    if (survey?.appetite_id === 'light' && flags.includes('light')) value += 2.2;
    if (survey?.appetite_id === 'soup' && flags.includes('soup')) value += 2.5;
    return value;
  }

  const apparentText = Math.round(apparent);
  const recommendations = selected.map((dish, index) => {
    const [dishName, category, searchKeyword, tags] = dish;
    const reason = index === 0
      ? `體感 ${apparentText}°C 的${weather?.condition_label || '天氣'}，搭配你今天「${survey?.mood_label || '想好好吃一頓'}」的狀態，來這道剛剛好。`
      : index === 1
        ? `如果不想吃太厚重，這道在${weather?.condition_label || '今天'}吃起來爽口好消化，負擔低又開胃。`
        : '附近小吃或街邊就能快速買到，出餐快又不傷荷包，很符合今天的需求。';
    return {
      dish_name: dishName,
      category,
      reason,
      search_keyword: searchKeyword,
      flavor_tags: tags,
      maps_search_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchKeyword)}`,
    };
  });
  const moodOpening = {
    tired: '今天感覺真的累了，先別費神挑，這幾道輕鬆吃就好。',
    stressed: '壓力大的一天，吃點有存在感的料理換個心情。',
    happy: '心情不錯配上今天的天氣，來點讓開心延續的組合。',
    calm: '節奏剛剛好的一天，順著現在的體感溫度選一頓舒服的。',
    blank: '腦袋放空沒關係，幫你直接配好三種不同感覺的台灣日常。',
  }[survey?.mood_id] || '照現在的天氣跟你的狀態，先挑這三道給你參考。';
  return {
    opening_line: `${weather?.condition_label || '今天'}體感 ${apparentText}°C，${moodOpening}`.slice(0, 80),
    recommendations,
  };
}
