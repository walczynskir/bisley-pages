import { deal, move, shuffle, validDeck, variants } from './engine.js';
import { createUndoHistory } from './vendor/games-chest-ui/shared-undo-redo.js?v=1.21.2-03e1919a93a5';

export const validId = id => typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);

// Store the deal and a single move list. Rebuild the undo/redo cursor by replaying
// legal actions so an imported or damaged save cannot introduce duplicate cards.
export function resume(data) {
  const { id, cards, moves, cursor, variant = 'classic' } = data ?? {};
  if (!variants.includes(variant) || !validId(id) || !validDeck(cards) || !Array.isArray(moves) ||
      !Number.isInteger(cursor) || cursor < 0 || cursor > moves.length) return newMatch();
  const piles = deal(cards);
  const history = createUndoHistory(null, Infinity);
  let current;
  for (const [i, step] of moves.entries()) {
    if (i === cursor) current = structuredClone(piles);
    if (!Array.isArray(step) || step.length !== 2 || !move(piles, ...step, variant)) return newMatch();
    history.remember(i);
  }
  for (let i = moves.length; i > cursor; i--) history.undo(i);
  return { id, variant, cards, moves, cursor, piles: current ?? piles, history };
}

export function newMatch(variant = 'classic') {
  return resume({ id: crypto.randomUUID(), variant, cards: shuffle(), moves: [], cursor: 0 });
}

export function snapshot({ id, variant, cards, moves, cursor }) {
  return { id, variant, cards, moves, cursor };
}

export function act(game, from, to) {
  if (!move(game.piles, from, to, game.variant)) return false;
  game.history.remember(game.cursor);
  game.moves.splice(game.cursor, Infinity, [from, to]);
  game.cursor++;
  return true;
}

export function navigate(game, action) {
  const cursor = game.history[action](game.cursor);
  if (cursor === undefined) return;
  const [from, to] = game.moves[Math.min(cursor, game.cursor)];
  game.cursor = cursor;
  if (action === 'redo') {
    move(game.piles, from, to, game.variant);
    return [from, to];
  }
  game.piles[from].push(game.piles[to].pop());
  return [to, from];
}
