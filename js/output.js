// Daily department output. One shared calendar day, same clock as approaches.
import { DEPARTMENTS, departmentById } from './orders.js';
import { isLiving, isAwayOnJob } from './halls.js';
import { addCash, formatCash } from './vehicles.js';
import { dayKeyFromDay } from './pace.js';

export const DEPT_OUTPUT = {
  priesthood: {
    id: 'priesthood',
    line: 'Keeps the rites. A Priest still opens the First Convocation. Staffed, the chapel yields +1 Faith each day.',
    faith: 1,
  },
  watch: {
    id: 'watch',
    line: 'Lowers raid risk. Each lookout on the Watch takes a little of the nick\'s interest off the hall.',
    raidDrop: 0.08,
  },
  outreach: {
    id: 'outreach',
    line: 'Adds approaches. One on the street is +1 word today; three or more is +2.',
  },
  archive: {
    id: 'archive',
    line: 'Reads the parish. Staffed, the Archive names an odd spot and leaves a hint.',
    hint: true,
  },
  treasury: {
    id: 'treasury',
    line: 'Brings cash. Each pair of hands in the Workshop puts notes in the tin.',
    cashEach: 15,
    cashCap: 60,
  },
  listening: {
    id: 'listening',
    line: 'Hears the valley. Staffed, the Listening Room names a rival move or a quiet street.',
    hint: true,
  },
  care: {
    id: 'care',
    line: 'Restores allegiance. The Infirmary settles the most wavering follower.',
    allegiance: 1,
  },
  survey: {
    id: 'survey',
    line: 'Walks the sheet. Staffed, Parish Survey marks an odd spot and a map hint.',
    hint: true,
  },
};

export function departmentOutputLine(deptId) {
  return DEPT_OUTPUT[deptId]?.line || departmentById(deptId)?.purpose || '';
}

export function staffedCounts(members) {
  const counts = Object.fromEntries(DEPARTMENTS.map(d => [d.id, 0]));
  for (const m of members || []) {
    if (!isLiving(m) || m.status === 'recovering' || isAwayOnJob(m)) continue;
    if (m.departmentId && counts[m.departmentId] != null) counts[m.departmentId]++;
  }
  return counts;
}

export function watchRaidDrop(members) {
  const n = staffedCounts(members).watch || 0;
  if (n <= 0) return 0;
  return Math.min(0.24, n * (DEPT_OUTPUT.watch.raidDrop || 0.08));
}

export function treasuryCash(members) {
  const n = staffedCounts(members).treasury || 0;
  if (n <= 0) return 0;
  return Math.min(DEPT_OUTPUT.treasury.cashCap, n * DEPT_OUTPUT.treasury.cashEach);
}

export function weeklyIncomeBreakdown({ members = [], townCashDaily = 0, jobPay = 0 } = {}) {
  const treasuryDaily = treasuryCash(members);
  const millDaily = Math.max(0, Math.round(Number(townCashDaily) || 0));
  const jobs = Math.max(0, Math.round(Number(jobPay) || 0));
  const treasuryWeek = treasuryDaily * 7;
  const millWeek = millDaily * 7;
  return {
    treasuryDaily,
    millDaily,
    jobs,
    treasuryWeek,
    millWeek,
    daily: treasuryDaily + millDaily,
    total: treasuryWeek + millWeek + jobs,
  };
}

function pickHint(anchors, heldIds, salt) {
  const pool = (anchors || []).filter(a => a?.id && !heldIds.has(a.id));
  if (!pool.length) return null;
  const i = Math.abs(hashSalt(salt)) % pool.length;
  return pool[i];
}

function hashSalt(s) {
  let h = 2166136261;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function departmentDayPlan(cult, members, day, { anchors = [], heldIds = [] } = {}) {
  if (cult?.deptOutputDay === day) {
    return { ok: false, already: true, day, key: dayKeyFromDay(day) };
  }
  const staff = staffedCounts(members);
  const held = new Set(heldIds || []);
  const attrs = { ...(cult?.attrs || {}) };
  const notes = [];
  const hints = [];
  let cash = 0;
  let faith = 0;
  let allegianceId = null;

  if (staff.treasury) {
    cash = treasuryCash(members);
    if (cash) {
      attrs.resources = addCash(attrs.resources, cash);
      notes.push(`Treasury brought ${formatCash(cash)}.`);
    }
  }
  if (staff.priesthood) {
    faith = DEPT_OUTPUT.priesthood.faith;
    attrs.faith = Math.max(0, Math.min(100, (attrs.faith || 0) + faith));
    notes.push('The Chapel kept the lamps in. Faith rose.');
  }
  if (staff.watch) notes.push('The Watch kept a look out. Raid risk is lower today.');
  if (staff.outreach) notes.push('Outreach added words on the street.');
  if (staff.care) {
    const pool = (members || []).filter(m => isLiving(m) && !isAwayOnJob(m) && (m.allegiance ?? 7) < 10)
      .sort((a, b) => (a.allegiance ?? 7) - (b.allegiance ?? 7) || (a.id < b.id ? -1 : 1));
    if (pool[0]) {
      allegianceId = pool[0].id;
      notes.push(`${pool[0].name} was sat with in the Infirmary. Allegiance settled.`);
    }
  }
  if (staff.archive) {
    const spot = pickHint(anchors, held, `archive:${cult?.uid || 'cult'}:${day}`);
    if (spot) {
      hints.push({ kind: 'archive', anchorId: spot.id, name: spot.name, town: spot.town || '', text: `The Archive has a note on ${spot.name}. Something there does not sit right.` });
      notes.push(`Archive hint: ${spot.name}.`);
    }
  }
  if (staff.survey) {
    const spot = pickHint(anchors, held, `survey:${cult?.uid || 'cult'}:${day}`);
    if (spot) {
      hints.push({ kind: 'survey', anchorId: spot.id, name: spot.name, town: spot.town || '', text: `Parish Survey marked ${spot.name}. The sheet looks wrong at that corner.` });
      notes.push(`Survey hint: ${spot.name}.`);
    }
  }
  if (staff.listening) {
    hints.push({ kind: 'listening', text: 'The Listening Room heard a rival hall scraping chairs after hours.' });
    notes.push('Listening Room: a rival was out late.');
  }

  return {
    ok: true,
    day,
    key: dayKeyFromDay(day),
    staff,
    cash,
    faith,
    allegianceId,
    hints,
    notes,
    attrs,
    watchDrop: watchRaidDrop(members),
    patch: {
      deptOutputDay: day,
      parishHints: hints,
      attrs,
    },
  };
}
