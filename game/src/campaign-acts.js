// The Forge Campaign: a finite 60-wave climb in six named acts of ten
// waves each, after which the run continues into endless waves. Three
// modes share the same field: Campaign (the 60-wave climb, then endless),
// Endless (no finish line, waves forever) and Daily Forge (the campaign
// replayed on a date-seeded field, so every pilot flies the same day's
// salvage). The act name rides on the HUD so progress reads as a journey,
// not just a number.

export const CAMPAIGN_WAVES = 60;

export const CAMPAIGN_ACTS = [
  { act: 1, name: 'EMBER YARD', firstWave: 1 },
  { act: 2, name: 'SLAG FIELDS', firstWave: 11 },
  { act: 3, name: 'ANVIL ROW', firstWave: 21 },
  { act: 4, name: 'MOLTEN DEEP', firstWave: 31 },
  { act: 5, name: "WARDEN'S CRUCIBLE", firstWave: 41 },
  { act: 6, name: 'STARFORGE HEART', firstWave: 51 },
];

export const GAME_MODES = [
  { id: 'campaign', label: 'CAMPAIGN', desc: '60 WAVES - 6 ACTS - THEN ENDLESS' },
  { id: 'endless', label: 'ENDLESS', desc: 'NO FINISH LINE - SURVIVE THE FORGE' },
  { id: 'daily', label: 'DAILY FORGE', desc: 'DATE-SEEDED - SAME FIELD FOR EVERY PILOT' },
];

export function actForWave(wave) {
  let current = CAMPAIGN_ACTS[0];
  for (const act of CAMPAIGN_ACTS) {
    if (wave >= act.firstWave) current = act;
  }
  return current;
}

export function isActStartWave(wave) {
  return CAMPAIGN_ACTS.some((act) => act.firstWave === wave && wave > 1);
}

export function modeHasCampaignCap(mode) {
  return mode === 'campaign' || mode === 'daily';
}

// The HUD wave line: campaign runs show the finish line and the act, so
// "WAVE 47/60 - ACT 5" tells the whole story at thumbnail size.
export function waveHudLabel(state) {
  const wave = state.wave;
  if (modeHasCampaignCap(state.mode) && wave <= CAMPAIGN_WAVES) {
    const act = actForWave(wave);
    return { main: `WAVE ${wave}/${CAMPAIGN_WAVES}`, sub: `ACT ${act.act} - ${act.name}` };
  }
  if (modeHasCampaignCap(state.mode) && state.campaignComplete) {
    return { main: `WAVE ${wave}`, sub: 'CAMPAIGN DONE - ENDLESS FORGE' };
  }
  return { main: `WAVE ${wave}`, sub: state.mode === 'daily' ? 'DAILY FORGE' : 'ENDLESS FORGE' };
}

// One seed per calendar day: the same date always deals the same field,
// which is what makes the Daily Forge a fair daily contest.
export function dailySeedForDate(date) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  let seed = (year * 372 + month * 31 + day) >>> 0;
  seed = Math.imul(seed ^ (seed >>> 13), 2654435761) >>> 0;
  seed = (seed ^ (seed >>> 16)) >>> 0;
  return seed || 1;
}

export function dailySeedLabel(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
