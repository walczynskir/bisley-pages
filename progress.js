import { variants } from './engine.js';

const outcomes = ['won', 'lost', 'interrupted'];
// Before variants were introduced, every result was a string from a classic deal.
export function validResult(entry) {
  return outcomes.includes(entry) || (entry && variants.includes(entry.variant) &&
    outcomes.includes(entry.result) && Object.keys(entry).length === 2);
}

export function mergeProgress(local, incoming) {
  for (const [id, result] of Object.entries(incoming.results)) local.results[id] ??= result;
  local.unlocked = [...new Set([...local.unlocked, ...incoming.unlocked])];
}

export function updateRewards(progress) {
  const byVariant = Object.fromEntries(variants.map(id => [id, { completed:0, wins:0, losses:0 }]));
  for (const entry of Object.values(progress.results)) {
    const { variant, result } = typeof entry === 'string' ? { variant:'classic', result:entry } : entry;
    const counts = byVariant[variant];
    if (result !== 'interrupted') counts.completed++;
    if (result === 'won') counts.wins++;
    else counts.losses++;
  }
  const total = key => variants.reduce((sum, id) => sum + byVariant[id][key], 0);
  const completed = total('completed');
  const wins = total('wins');
  const games = goal => ({ goal, count: completed, label: 'attempts' });
  const victories = goal => ({ goal, count: wins, label: 'wins' });
  const rewards = {
    garden: games(1), tropics: games(3), beach: games(5),
    'orange-grove': victories(3), copper: victories(5), 'starry-sky': victories(10),
  };
  progress.unlocked = Object.keys(rewards).filter(id =>
    progress.unlocked.includes(id) || rewards[id].count >= rewards[id].goal);
  return { completed, wins, losses: total('losses'), byVariant, rewards };
}
