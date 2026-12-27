// Campaign chapters for the parish papers. Story copy stays a short placeholder
// until the campaign book is written. Bradford is the last chapter and the boss town.
import { TOWN_ZONES, campaignBossZone } from './towns.js';

export const CAMPAIGN_MODE_KEY = 'campaign';

export function campaignChapters() {
  return TOWN_ZONES.map((z, i) => ({
    id: z.id,
    name: z.name,
    chapter: z.chapter || i + 1,
    boss: !!z.boss,
    blurb: z.boss
      ? 'The last chapter. Bradford sits east of the Calder, and the papers stop there for now.'
      : z.blurb,
  }));
}

export function campaignBoss() {
  const zone = campaignBossZone();
  return {
    id: zone.id,
    name: zone.name,
    chapter: zone.chapter || TOWN_ZONES.length,
    boss: true,
    blurb: 'The last chapter. Bradford sits east of the Calder, and the papers stop there for now.',
  };
}

export function isCampaignSave(cult) {
  return !!(cult?.campaign || cult?.mode === 'campaign');
}
