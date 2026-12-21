export function mergeProgress(local, incoming) {
  for (const [id, result] of Object.entries(incoming.results)) local.results[id] ??= result;
  local.unlocked = [...new Set([...local.unlocked, ...incoming.unlocked])];
}

export function updateRewards(progress) {
  const results = Object.values(progress.results);
  const completed = results.filter(result => result !== 'interrupted').length;
  const wins = results.filter(result => result === 'won').length;
  const games = goal => ({ goal, count: completed, label: 'attempts' });
  const victories = goal => ({ goal, count: wins, label: 'wins' });
  const rewards = {
    garden: games(1), tropics: games(3), beach: games(5),
    'orange-grove': victories(3), copper: victories(5), 'starry-sky': victories(10),
  };
  progress.unlocked = Object.keys(rewards).filter(id =>
    progress.unlocked.includes(id) || rewards[id].count >= rewards[id].goal);
  return { completed, wins, losses: results.length - wins, rewards };
}
