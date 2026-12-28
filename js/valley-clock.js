// Live local clock, mapped onto the valley's 1974 calendar.
// Weekday, day, month and time stay local; the year is the established lore year.

export const VALLEY_YEAR = 1974;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function asDate(now) {
  const d = now instanceof Date ? now : new Date(now);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function valleyClockParts(now = new Date()) {
  const d = asDate(now);
  return {
    weekday: WEEKDAYS[d.getDay()],
    day: d.getDate(),
    month: MONTHS[d.getMonth()],
    year: VALLEY_YEAR,
    hours: pad2(d.getHours()),
    minutes: pad2(d.getMinutes()),
    seconds: pad2(d.getSeconds()),
  };
}

export function formatValleyClock(now = new Date()) {
  const p = valleyClockParts(now);
  return `${p.weekday} ${p.day} ${p.month} ${p.year} · ${p.hours}:${p.minutes}`;
}

export function formatValleyClockShort(now = new Date()) {
  const p = valleyClockParts(now);
  return `${p.day} ${p.month} · ${p.hours}:${p.minutes}`;
}
