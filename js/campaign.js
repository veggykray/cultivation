// Campaign chapters for the parish papers. Ten towns, east from the Calder
// Valley, with Bradford last. The Bradford boss cult name lives in one constant
// so it can be renamed later without hunting through the copy.
import { TOWN_ZONES, campaignBossZone } from './towns.js';

export const CAMPAIGN_MODE_KEY = 'campaign';

// Rename this string if the Bradford boss cult needs a new name.
export const BLACK_LOOM = 'The Black Loom';
// Old books may still hold the previous Bradford boss cult name.
export const OLD_BRADFORD_BOSS_CULT = 'The Lister Mill Directorate';

export function rewriteBradfordBossName(text) {
  if (typeof text !== 'string' || !text.includes('Lister Mill Directorate')) return text;
  return text
    .replaceAll('The Lister Mill Directorate', BLACK_LOOM)
    .replaceAll('Lister Mill Directorate', 'Black Loom');
}

export function migrateBradfordBossName(value) {
  if (typeof value === 'string') {
    const next = rewriteBradfordBossName(value);
    return { value: next, changed: next !== value };
  }
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map(item => {
      const mig = migrateBradfordBossName(item);
      if (mig.changed) changed = true;
      return mig.value;
    });
    return { value: changed ? next : value, changed };
  }
  if (value && typeof value === 'object') {
    let changed = false;
    const next = {};
    for (const [key, item] of Object.entries(value)) {
      const mig = migrateBradfordBossName(item);
      next[key] = mig.value;
      if (mig.changed) changed = true;
    }
    return { value: changed ? next : value, changed };
  }
  return { value, changed: false };
}

export const CAMPAIGN_START_ZONE = 'todmorden';

export const EXPULSION_NOTICE = {
  kicker: 'West Yorkshire Constabulary of the Unquiet · File copy',
  title: 'Notice of Expulsion',
  stamp: 'STRUCK OFF',
  photo: 'assets/campaign-expulsion-cellar.jpg',
  clip: 'assets/scenes/expulsion-cellar.mp4',
  caption: 'Beneath Lister\'s Mill, midnight',
  body: 'During a midnight ritual in the damp cellar beneath Lister\'s Mill in Bradford, the thing in the dark spoke to you instead of the Grand Warden. Your name was struck off the register in red ink and you were banished west of Halifax — but you didn\'t leave empty-handed.',
  crew: 'One cellar spirit walked out with you, and one loyal follower who would not stay behind.',
};

export function expulsionAddress(leaderName) {
  const who = String(leaderName || 'You').trim() || 'You';
  return `${who}, you are hereby notified that you have been struck off the register and expelled from ${BLACK_LOOM}.`;
}

const CHAPTERS = [
  {
    id: 'todmorden',
    chapter: 1,
    title: 'West of Halifax, Still Damp',
    rival: 'The Stoodley Night Watch',
    briefing: 'Todmorden first. The pike is watching, and so is a small night watch that thinks the valley still belongs to Bradford.',
  },
  {
    id: 'hebden',
    chapter: 2,
    title: 'Slack Water and Old Stones',
    rival: 'The Heptonstall Vestry Circle',
    briefing: 'Hebden Bridge and Heptonstall. Chapel steps, packhorse mud, and a vestry circle that keeps its own minute book.',
  },
  {
    id: 'sowerby',
    chapter: 3,
    title: 'The Canal Doesn\'t Talk',
    rival: 'The Tuel Lane Committee',
    briefing: 'Sowerby Bridge and Elland. Lock gates, mill yards, and a committee that meets after the last bus.',
  },
  {
    id: 'halifax',
    chapter: 4,
    title: 'Piece Hall After Closing',
    rival: 'The Piece Hall Wardens',
    briefing: 'Halifax. The Piece Hall shuts, the wardens stay, and the parish still writes everything down.',
  },
  {
    id: 'brighouse',
    chapter: 5,
    title: 'Market Day, Closed Curtains',
    rival: 'The Rastrick Brass',
    briefing: 'Brighouse and Rastrick. Market stalls by day. Curtains that do not twitch unless they mean to.',
  },
  {
    id: 'huddersfield',
    chapter: 6,
    title: 'Town Hall Steps, Wet',
    rival: 'The Cloth Hall Lodge',
    briefing: 'Huddersfield. Wet steps, a cloth hall that remembers, and a lodge that prefers quiet collections.',
  },
  {
    id: 'holmfirth',
    chapter: 7,
    title: 'Bottoms and Hill Churches',
    rival: 'The Holme Night Choir',
    briefing: 'The Holme Valley. Mill bottoms, hill churches, and a choir that rehearses after the last pint.',
  },
  {
    id: 'kirkburton',
    chapter: 8,
    title: 'The Tower on Emley',
    rival: 'The Emley Signal',
    briefing: 'Kirkburton and Denby Dale. The tower is lit. Somebody on the Dearne is answering it.',
  },
  {
    id: 'dewsbury',
    chapter: 9,
    title: 'Heavy Woollen Quiet',
    rival: 'The Minster Side Door',
    briefing: 'Mirfield and Dewsbury. Heavy woollen towns, a minster side door, and Bradford already sending word east.',
  },
  {
    id: 'bradford',
    chapter: 10,
    title: 'The Mill That Would Not Sleep',
    rival: BLACK_LOOM,
    briefing: 'Bradford. Lister\'s Mill, the cellar, and the Black Loom that struck your name off in red ink.',
    boss: true,
  },
];

export function campaignChapters() {
  return CHAPTERS.map(ch => {
    const zone = TOWN_ZONES.find(z => z.id === ch.id) || {};
    return {
      ...ch,
      name: zone.name || ch.id,
      boss: !!ch.boss || !!zone.boss,
      blurb: ch.briefing,
    };
  });
}

export function campaignChapterById(id) {
  return campaignChapters().find(ch => ch.id === id) || campaignChapters()[0];
}

export function campaignBoss() {
  const zone = campaignBossZone();
  const last = campaignChapters().at(-1);
  return {
    id: zone.id,
    name: zone.name,
    chapter: last.chapter,
    boss: true,
    title: last.title,
    rival: BLACK_LOOM,
    blurb: last.briefing,
  };
}

export function isCampaignSave(cult) {
  return !!(cult?.campaign || cult?.mode === 'campaign');
}

export function campaignStartZone(cult) {
  if (!isCampaignSave(cult)) return cult?.startingZone || 'halifax';
  return cult?.startingZone || CAMPAIGN_START_ZONE;
}

export function currentCampaignChapter(cult, unlockedZones = []) {
  const chapters = campaignChapters();
  const open = new Set([cult?.startingZone, ...(unlockedZones || cult?.unlockedZones || [])].filter(Boolean));
  let current = chapters[0];
  for (const ch of chapters) {
    if (open.has(ch.id) || ch.id === cult?.startingZone) current = ch;
  }
  return current;
}

export function campaignPapersHTML(cult, esc = s => String(s ?? '')) {
  const chapters = campaignChapters();
  const current = currentCampaignChapter(cult);
  return `<div class="campaign-papers" aria-label="Campaign papers">
    <p class="tiny mute">Chapter ${current.chapter} · ${esc(current.title)}</p>
    <p class="small">${esc(current.briefing)}</p>
    <p class="tiny">Rival: <b>${esc(current.rival)}</b></p>
    <p class="tiny">${chapters.map(ch => `${ch.chapter}. ${esc(ch.title)}${ch.boss ? ' · BOSS' : ''}`).join(' · ')}</p>
  </div>`;
}
