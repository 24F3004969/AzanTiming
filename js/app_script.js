import {SalahTime} from "./prayer/SalahTime.js";
import {TimeZones} from "./prayer/prayer_enums/TimeZones.js";
import {Institution} from "./prayer/prayer_enums/Institution.js";

let salahTime;
const ORDER = ["Fajir", "Duhur", "Asr", "Maghrib", "Isha", "Tahajjud"];
const REFRESH_MS = 60_000;


function getLocation() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject);
  });
}

async function fetchLocation() {
  try {
    const pos = await getLocation();
    console.log("Lat:", pos.coords.latitude);
    console.log("Lng:", pos.coords.longitude);
    salahTime = new SalahTime(pos.coords.latitude, pos.coords.longitude, TimeZones.Asia_Kolkata, Institution.University_of_Islamic_Science_Karachi)
    console.log(salahTime);
  } catch (err) {
    console.error(err.message);
  }
}


const $ = (sel, root = document) => root.querySelector(sel);
const pad = n => n.toString().padStart(2, "0");
const fmtDateLong = (d = new Date()) => d.toLocaleDateString(undefined, {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});

function parse12hToDate(timeStr, base = new Date()) {
  const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*([ap])m$/i);
  if (!m) return null;
  let [_, hh, mm, ap] = m;
  hh = parseInt(hh, 10);
  mm = parseInt(mm, 10);
  if (ap.toLowerCase() === 'p' && hh !== 12) hh += 12;
  if (ap.toLowerCase() === 'a' && hh === 12) hh = 0;
  const d = new Date(base);
  d.setHours(hh, mm, 0, 0);
  if (d.getTime() <= base.getTime()) d.setDate(d.getDate() + 1);
  return d;
}

function diffAsHMS(to, from = new Date()) {
  let ms = Math.max(0, to - from);
  const h = Math.floor(ms / 3_600_000);
  ms -= h * 3_600_000;
  const m = Math.floor(ms / 60_000);
  ms -= m * 60_000;
  const s = Math.floor(ms / 1_000);
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

let currentData = null, nextPrayerKey = null, nextPrayerTime = null, tickTimer = null, refreshTimer = null;


function makeCard(name, time, isNext = false) {
  const card = document.createElement('article');
  card.className = 'card' + (isNext ? ' next' : '');
  card.setAttribute('role', 'group');
  card.innerHTML = `
    <div class="name">${name}</div>
    <div class="time">${time}</div>
    <div class="note">${isNext ? 'Upcoming prayer' : 'Scheduled time'}</div>
    ${isNext ? '<div class="badge">Next</div>' : ''}
  `;
  return card;
}

function renderCards(data) {
  const container = $('#cards');
  container.innerHTML = '';
  ORDER.filter(k => k in data).forEach(k => {
    container.appendChild(makeCard(k, data[k], k === nextPrayerKey));
  });
  container.setAttribute('aria-busy', 'false');
}

function mapToJson(obj) {
  // If it's a Map, recursively convert entries
  if (obj instanceof Map) {
    const out = {};
    for (const [key, value] of obj.entries()) {
      const k = typeof key === "string" ? key : String(key);
      out[k] = mapToJson(value);
    }
    return out;
  }

  if (obj !== null && typeof obj === "object" && obj.constructor === Object) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = mapToJson(v);
    }
    return out;
  }

  return obj;
}

function setStatus(ok, msg) {
  const pill = $('#statusPill'), txt = $('#statusText');
  txt.textContent = msg || (ok ? 'Online' : 'Offline');
  pill.classList.toggle('bad', !ok);
}

function setError(message) {
  const el = $('#errorMsg');
  el.classList.remove('hidden');
  el.textContent = message;
  setStatus(false, 'Offline');
}

function computeNextPrayer(data) {
  const now = new Date();
  let bestKey = null, bestDate = null;
  for (const [key, timeStr] of Object.entries(data)) {
    const d = parse12hToDate(timeStr, now);
    if (!d) continue;
    if (bestDate === null || d < bestDate) {
      bestDate = d;
      bestKey = key;
    }
  }
  nextPrayerKey = bestKey;
  nextPrayerTime = bestDate;
}

function updateHeader() {
  $('#todayLabel').textContent = fmtDateLong(new Date());
  $('#nextName').textContent = nextPrayerKey || '—';
  $('#nextTime').textContent = (nextPrayerKey && currentData) ? currentData[nextPrayerKey] : '—';
}

function startTick() {
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    if (nextPrayerTime) {
      $('#countdown').textContent = diffAsHMS(nextPrayerTime);
      if (nextPrayerTime - new Date() <= 1000) {
        fetchAndRender({soft: true}).then(r => {
        });
      }
    }
  }, 1000);
}

function startAutoRefresh() {
  fetchAndRender({soft: true});
}

async function fetchAndRender({soft = false} = {}) {
  try {
    const data = await salahTime.allFivePrayers_In12HourFormat();
    console.log(data);
    currentData = mapToJson(data);
    computeNextPrayer(currentData);
    renderCards(currentData);
    updateHeader();
    startTick();
    setStatus(true, 'Online');
  } catch (err) {

  }
}

$('#refreshBtn').addEventListener('click', () => fetchAndRender());
(function init() {
  $('#todayLabel').textContent = fmtDateLong(new Date());
  setStatus(true, 'Connecting…');
  fetchLocation().then(r => {
    fetchAndRender()
  })

  startAutoRefresh();
})();
