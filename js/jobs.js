// Weird multi-day odd work. A follower sent out is away until the shared day they return.
import { isLiving, isAwayOnJob } from './halls.js';
import { formatCash } from './vehicles.js';

export const ODD_JOBS = [
  {
    id: 'wharf-tins',
    title: 'Sort unlabelled tins at the canal wharf',
    blurb: 'The wharf clerk wants the tins stacked by weight, not by what is written on them. Nothing is written on them.',
    days: 1,
    pay: 12,
    stat: 'charm',
    need: 0,
    bonusAt: 5,
    bonus: 4,
    image: 'assets/scenes/wharf-tins.jpg',
    video: 'assets/scenes/wharf-tins.mp4',
  },
  {
    id: 'survey-lamp',
    title: 'Hold a paraffin lamp for a surveyor who keeps losing the path',
    blurb: 'He has the sheet. He has not got the path. The lamp is for the sheet, he says, and then he walks off into the fog.',
    days: 1,
    pay: 14,
    stat: 'occult',
    need: 0,
    bonusAt: 5,
    bonus: 4,
    image: 'assets/scenes/survey-lamp.jpg',
    video: 'assets/scenes/survey-lamp.mp4',
  },
  {
    id: 'terrace-sit',
    title: 'Sit a damp terrace for a solicitor who will not say why',
    blurb: 'The key is under a brick that is not loose. You are to sit in the front room until Thursday, or until someone knocks who already knows your name.',
    days: 2,
    pay: 24,
    stat: 'charm',
    need: 0,
    bonusAt: 6,
    bonus: 5,
    image: 'assets/scenes/terrace-sit.jpg',
    video: 'assets/scenes/terrace-sit.mp4',
  },
  {
    id: 'vestry-mind',
    title: 'Mind a chapel vestry that locks from the inside',
    blurb: 'The vicar wants the door kept. He does not say from which side. The hymn books are stacked as if someone left in a hurry.',
    days: 2,
    pay: 22,
    stat: 'devotion',
    need: 0,
    bonusAt: 6,
    bonus: 5,
    image: 'assets/scenes/vestry-mind.jpg',
    video: 'assets/scenes/vestry-mind.mp4',
  },
  {
    id: 'choir-hymnals',
    title: 'Carry hymn books for a choir that has already gone home',
    blurb: 'The books are warm. The pews are empty. You are paid to take them to the vestry and not to open the ones with extra verses.',
    days: 2,
    pay: 20,
    stat: 'devotion',
    need: 4,
    bonusAt: 6,
    bonus: 6,
    image: 'assets/scenes/choir-hymnals.jpg',
    video: 'assets/scenes/choir-hymnals.mp4',
  },
  {
    id: 'mill-cellar',
    title: 'Night-watch a disused mill cellar',
    blurb: 'The mill shut in 1968. The cellar did not. Somebody wants a body on the stair until morning, and they will not come down themselves.',
    days: 3,
    pay: 36,
    stat: 'menace',
    need: 4,
    bonusAt: 6,
    bonus: 8,
    image: 'assets/scenes/mill-cellar.jpg',
    video: 'assets/scenes/mill-cellar.mp4',
  },
  {
    id: 'backwards-clock',
    title: 'Sit with a mill office clock that runs backwards',
    blurb: 'The manager wants the hours written down as they fall off the face. He will not sit the night himself. The clock does not like an empty chair.',
    days: 3,
    pay: 40,
    stat: 'occult',
    need: 5,
    bonusAt: 7,
    bonus: 8,
    image: 'assets/scenes/backwards-clock.jpg',
    video: 'assets/scenes/backwards-clock.mp4',
  },
  {
    id: 'boundary-stones',
    title: 'Count moorland boundary stones in fog',
    blurb: 'The parish wants a number. The moor keeps adding a stone when nobody is looking. Count them twice, and do not count the one that follows you.',
    days: 4,
    pay: 48,
    stat: 'occult',
    need: 5,
    bonusAt: 7,
    bonus: 10,
    image: 'assets/scenes/boundary-stones.jpg',
    video: 'assets/scenes/boundary-stones.mp4',
  },
];

export const jobById = id => ODD_JOBS.find(j => j.id === id) || null;

export function memberStat(member, key) {
  const stats = member?.stats || {};
  return Number(stats[key] ?? member?.[key]) || 0;
}

export function jobPayFor(job, member) {
  if (!job) return 0;
  const have = memberStat(member, job.stat);
  const bonus = have >= (job.bonusAt || 99) ? (job.bonus || 0) : 0;
  return (job.pay || 0) + bonus;
}

export function jobUnlocked(job, member) {
  if (!job) return false;
  if (!job.need) return true;
  return memberStat(member, job.stat) >= job.need;
}

export function jobsOf(cult) {
  return Array.isArray(cult?.oddJobs) ? cult.oddJobs.filter(j => j && jobById(j.jobId) && j.memberId) : [];
}

export function jobForMember(cult, memberId) {
  return jobsOf(cult).find(j => j.memberId === memberId) || null;
}

export function jobDaysLeft(job, day) {
  if (!job || !Number.isFinite(job.dueDay) || !Number.isFinite(day)) return 0;
  return Math.max(0, job.dueDay - day);
}

export function jobAwayLine(member, cult, day) {
  if (!isAwayOnJob(member)) return '';
  const row = jobForMember(cult, member.id);
  const left = row ? jobDaysLeft(row, day) : Math.max(0, (member.jobDueDay || 0) - day);
  const title = jobById(row?.jobId || member.jobId)?.title || 'odd work';
  if (left <= 0) return `Out on ${title}. Due back today.`;
  if (left === 1) return `Out on ${title}. 1 day left.`;
  return `Out on ${title}. ${left} days left.`;
}

export function canTakeJob(member, job, day) {
  void day;
  if (!member || !isLiving(member)) return { ok: false, msg: 'They are not among the living followers.' };
  if (member.status === 'recovering') return { ok: false, msg: 'They are still held overnight.' };
  if (member.lock) return { ok: false, msg: 'They are locked for a contest.' };
  if (member.slot === 'pending') return { ok: false, msg: 'They have not a place in the hall yet.' };
  if (isAwayOnJob(member)) return { ok: false, msg: `${member.name} is already out on odd work.` };
  if (!job) return { ok: false, msg: 'That job is not on the board.' };
  if (!jobUnlocked(job, member)) {
    return { ok: false, msg: `${job.title} wants ${job.stat} ${job.need}. ${member.name} has ${memberStat(member, job.stat)}.` };
  }
  return { ok: true };
}

export function assignJobPlan(cult, members, memberId, jobId, day) {
  const job = jobById(jobId);
  if (!job) return { ok: false, code: 'unknown', msg: 'That job is not on the board.' };
  const taken = jobsOf(cult).find(j => j.jobId === job.id);
  if (taken) return { ok: false, code: 'taken', msg: 'Somebody is already out on that job.' };
  const member = (members || []).find(m => m.id === memberId);
  const can = canTakeJob(member, job, day);
  if (!can.ok) return { ok: false, code: 'blocked', msg: can.msg };
  const pay = jobPayFor(job, member);
  const row = {
    jobId: job.id,
    memberId: member.id,
    startedDay: day,
    dueDay: day + job.days,
    days: job.days,
    pay,
  };
  return {
    ok: true,
    job,
    member,
    row,
    oddJobs: [...jobsOf(cult), row],
    memberPatch: { jobId: job.id, jobDueDay: row.dueDay, jobPay: pay },
    msg: `${member.name} is out on ${job.title}. They will be gone ${job.days} day${job.days === 1 ? '' : 's'}.`,
  };
}

export function settleJobsPlan(cult, members, day) {
  const roster = (members || []).map(m => ({ ...m }));
  const byId = new Map(roster.map(m => [m.id, m]));
  const kept = [];
  const returned = [];
  let cash = 0;
  for (const row of jobsOf(cult)) {
    const job = jobById(row.jobId);
    const member = byId.get(row.memberId);
    const due = Number.isFinite(row.dueDay) ? row.dueDay : (row.startedDay || 0) + (row.days || job?.days || 1);
    if (day < due) {
      kept.push(row);
      continue;
    }
    const pay = Math.max(0, Math.round(row.pay || jobPayFor(job, member) || 0));
    cash += pay;
    if (member) {
      member.jobId = null;
      member.jobDueDay = null;
      member.jobPay = null;
    }
    returned.push({
      ...row,
      pay,
      name: member?.name || 'A follower',
      title: job?.title || 'odd work',
      line: `${member?.name || 'A follower'} came back from ${job?.title || 'odd work'} with ${formatCash(pay)}.`,
    });
  }
  for (const m of roster) {
    if (!isAwayOnJob(m)) continue;
    const still = kept.find(j => j.memberId === m.id);
    if (!still) {
      m.jobId = null;
      m.jobDueDay = null;
      m.jobPay = null;
    }
  }
  return { oddJobs: kept, members: roster, returned, cash };
}

export function jobsDueThisWeek(cult, day, horizon = 7) {
  const end = (Number.isFinite(day) ? day : 0) + Math.max(0, horizon);
  return jobsOf(cult).filter(j => Number.isFinite(j.dueDay) && j.dueDay <= end);
}

export function jobIncomeThisWeek(cult, day, horizon = 7) {
  return jobsDueThisWeek(cult, day, horizon).reduce((sum, j) => sum + Math.max(0, Math.round(j.pay || 0)), 0);
}

export function migrateCultJobs(cult, members = []) {
  if (!cult) return { cult, members, changed: false };
  const oddJobs = jobsOf(cult).map(row => {
    const job = jobById(row.jobId);
    const startedDay = Number.isFinite(row.startedDay) ? row.startedDay : 0;
    const days = Math.max(1, Math.min(4, row.days || job?.days || 1));
    const dueDay = Number.isFinite(row.dueDay) ? row.dueDay : startedDay + days;
    const pay = Math.max(0, Math.round(row.pay || job?.pay || 0));
    return { jobId: row.jobId, memberId: row.memberId, startedDay, dueDay, days, pay };
  });
  const livingIds = new Set((members || []).filter(isLiving).map(m => m.id));
  const kept = oddJobs.filter(j => livingIds.has(j.memberId));
  const byMember = new Map(kept.map(j => [j.memberId, j]));
  let membersChanged = false;
  const nextMembers = (members || []).map(m => {
    const row = byMember.get(m.id);
    if (row) {
      if (m.jobId === row.jobId && m.jobDueDay === row.dueDay && m.jobPay === row.pay) return m;
      membersChanged = true;
      return { ...m, jobId: row.jobId, jobDueDay: row.dueDay, jobPay: row.pay };
    }
    if (m.jobId || m.jobDueDay != null || m.jobPay != null) {
      membersChanged = true;
      return { ...m, jobId: null, jobDueDay: null, jobPay: null };
    }
    return m;
  });
  const sameJobs = Array.isArray(cult.oddJobs)
    && cult.oddJobs.length === kept.length
    && cult.oddJobs.every((j, i) => j.jobId === kept[i].jobId && j.memberId === kept[i].memberId && j.dueDay === kept[i].dueDay && j.pay === kept[i].pay);
  const changed = !sameJobs || membersChanged || !Array.isArray(cult.oddJobs);
  return { cult: { ...cult, oddJobs: kept }, members: nextMembers, changed };
}

export function clearMemberJob(member) {
  if (!member) return member;
  return { ...member, jobId: null, jobDueDay: null, jobPay: null };
}
