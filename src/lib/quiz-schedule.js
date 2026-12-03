/* Расписание тестов к мануалам — общее для сайта (браузер) и сервера (Cloudflare Worker).
   Обычный режим: каждый день с 10:00 до 23:00 по Москве.
   SPECIAL_WINDOWS — разовые окна, когда тесты открыты без перерыва, даже ночью.
   Они добавляются к обычному режиму, ничего не закрывают. Время — московское:
   [год, месяц (1–12), день, часы, минуты]. */
(function attachQuizSchedule(root) {
  'use strict';

  const MSK_OFFSET_MS = 3 * 60 * 60 * 1000; // Москва — UTC+3 круглый год
  const OPEN_HOUR = 10;
  const CLOSE_HOUR = 23;
  const DAY_MS = 24 * 60 * 60 * 1000;

  const SPECIAL_WINDOWS = [
    { from: [2026, 11, 30, 21, 30], to: [2026, 12, 1, 21, 30] }
  ];

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  function mskTime(parts) {
    const [year, month, day, hour, minute] = parts;
    return Date.UTC(year, month - 1, day, hour, minute) - MSK_OFFSET_MS;
  }

  const windows = SPECIAL_WINDOWS.map((w) => Object.freeze({ from: mskTime(w.from), to: mskTime(w.to) }));

  function isRegularOpenAt(now) {
    const hour = new Date(now + MSK_OFFSET_MS).getUTCHours();
    return hour >= OPEN_HOUR && hour < CLOSE_HOUR;
  }

  function specialWindowAt(now) {
    return windows.find((w) => now >= w.from && now < w.to) || null;
  }

  function isOpenAt(now) {
    return isRegularOpenAt(now) || Boolean(specialWindowAt(now));
  }

  /* Ближайший момент, когда тесты откроются (now — если уже открыты). */
  function nextOpenAt(now) {
    if (isOpenAt(now)) return now;
    const msk = new Date(now + MSK_OFFSET_MS);
    let next = Date.UTC(msk.getUTCFullYear(), msk.getUTCMonth(), msk.getUTCDate(), OPEN_HOUR) - MSK_OFFSET_MS;
    if (next <= now) next += DAY_MS;
    windows.forEach((w) => { if (w.from > now && w.from < next) next = w.from; });
    return next;
  }

  const pad = (n) => String(n).padStart(2, '0');

  /* «21:30» и «1 декабря» по московскому времени. */
  function formatTime(ts) {
    const d = new Date(ts + MSK_OFFSET_MS);
    return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  }

  function formatDate(ts) {
    const d = new Date(ts + MSK_OFFSET_MS);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  }

  root.QuizSchedule = Object.freeze({
    MSK_OFFSET_MS, OPEN_HOUR, CLOSE_HOUR, windows,
    isRegularOpenAt, specialWindowAt, isOpenAt, nextOpenAt, formatTime, formatDate
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
