// Test Room practice tables. Mini-games launched here never write the hall book.
import { seanceSiteById } from './seance.js';
import { omenForWord } from './seance-ouija.js';
import { SPIRITS, ouijaNameOf, spiritByOuijaName, spiritOuijaNames } from './spirits.js';
import { shuffleOuijaWords } from './seance-ouija.js';

export const TEST_ROOM_SITE_ID = 'seance-stoodley';

export const TEST_ROOM_SITTERS = Object.freeze([
  {
    id: 'test-mabel-crabtree',
    name: 'Mabel Crabtree',
    role: 'Sample sitter',
    rarity: 'uncommon',
    quirk: 'Keeps a spare candle in her sleeve',
    stats: { devotion: 5, charm: 4, menace: 3, occult: 8, cash: 2 },
    allegiance: 8,
  },
  {
    id: 'test-arthur-helliwell',
    name: 'Arthur Helliwell',
    role: 'Sample sitter',
    rarity: 'rare',
    quirk: 'Counts the stones twice',
    stats: { devotion: 4, charm: 3, menace: 5, occult: 11, cash: 3 },
    allegiance: 9,
  },
]);

let practiceBag = [];

export function resetPracticeOuijaBag() {
  practiceBag = [];
}

export function nextPracticeOuijaWord({ random = Math.random } = {}) {
  const words = spiritOuijaNames();
  if (!practiceBag.length) practiceBag = shuffleOuijaWords(words, random);
  return practiceBag.shift() || ouijaNameOf(SPIRITS[0]);
}

export function practiceSpiritForWord(word) {
  return spiritByOuijaName(word);
}

export function peekPracticeOuijaBag() {
  return practiceBag.slice();
}

export function testRoomSeanceSetup({ sitterId } = {}) {
  const site = seanceSiteById(TEST_ROOM_SITE_ID);
  const sitter = TEST_ROOM_SITTERS.find(s => s.id === sitterId) || TEST_ROOM_SITTERS[0];
  return {
    site,
    sitter,
    sitters: TEST_ROOM_SITTERS,
    occult: Math.max(0, Number(sitter?.stats?.occult) || 0),
  };
}

export function saveFingerprint(cult, members = [], chronicle = []) {
  return JSON.stringify({
    seanceHeld: cult?.seanceHeld || [],
    seanceUnlocked: cult?.seanceUnlocked || [],
    bobbyHeat: cult?.bobbyHeat ?? 0,
    heatPending: cult?.heatPending ?? 0,
    weapons: cult?.weapons || [],
    parishHints: cult?.parishHints || [],
    leaderStats: cult?.leader?.stats || null,
    approachesSpent: cult?.approachesSpent ?? 0,
    lastActionDay: cult?.lastActionDay ?? null,
    members: (members || []).map(m => ({ id: m.id, allegiance: m.allegiance, stats: m.stats })),
    chronicle: (chronicle || []).length,
  });
}

export function practiceSeanceResult({ site, member, sitting } = {}) {
  const outcome = sitting?.outcome;
  const word = sitting?.word || null;
  const found = Math.max(0, Number(sitting?.found) || 0);
  const omen = sitting?.omen || omenForWord(word, found);
  const who = member?.name || 'The sitter';
  const place = site?.name || 'the landmark';
  if (outcome === 'held') {
    return {
      ok: true,
      practice: true,
      success: true,
      partial: false,
      site,
      member,
      word,
      found: found || (word ? String(word).length : 0),
      omen,
      chaseCaught: !!sitting?.chaseCaught,
      chaseEscaped: !!sitting?.chaseEscaped,
      msg: sitting?.chaseCaught
        ? `${who} caught ${word} in a practice chase at ${place}. The book stays shut.`
        : sitting?.chaseEscaped
          ? `${who} lost ${word} in a practice chase at ${place}. The book stays shut.`
          : `${who} held a practice sitting at ${place}. The glass spelled the name ${word}. The book stays shut.`,
    };
  }
  if (outcome === 'partial') {
    return {
      ok: true,
      practice: true,
      success: false,
      partial: true,
      site,
      member,
      word,
      found,
      omen,
      msg: `${who} said GOODBYE at ${place} with ${found} letter${found === 1 ? '' : 's'} through. Practice only.`,
    };
  }
  return {
    ok: true,
    practice: true,
    success: false,
    partial: false,
    site,
    member,
    word,
    found,
    omen,
    msg: `${who} lost a practice sitting at ${place}. The spirit was ${word}. Heat and Allegiance stay as they were.`,
  };
}
