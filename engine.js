// Cards are 0..51, grouped by suit. The last element is the exposed card.
// Piles 0..12 are columns, 13..16 build up from aces, 17..20 down from kings.
export const suits = ['♣', '♦', '♠', '♥'];
export const rank = card => card % 13 + 1;
export const suit = card => Math.floor(card / 13);
export const deck = Array.from({ length: 52 }, (_, i) => i).filter(card => rank(card) !== 1);
export const validDeck = cards => Array.isArray(cards) && cards.length === 48 &&
  new Set(cards).size === 48 && cards.every(card => deck.includes(card));

export function deal(cards) {
  const piles = Array.from({ length: 21 }, () => []);
  for (let i = 0; i < 4; i++) piles[13 + i].push(i * 13);
  cards.forEach((card, i) => piles[(i + 4) % 13].push(card));
  return piles;
}

export const variants = ['classic', 'easy'];

export function accepts(piles, from, to, variant = 'classic') {
  if (!Number.isInteger(from) || from < 0 || from >= 13 || !Number.isInteger(to) ||
      to < 0 || to >= piles.length || from === to) return false;
  const card = piles[from].at(-1);
  if (card === undefined) return false;
  const target = piles[to].at(-1);
  if (to < 13) {
    if (target === undefined) return variant === 'easy';
    return suit(card) === suit(target) && Math.abs(rank(target) - rank(card)) === 1;
  }
  if (suit(card) !== (to - 13) % 4) return false;
  const next = to < 17 ? 1 + piles[to].length : 13 - piles[to].length;
  return rank(card) === next;
}

export function targets(piles, from, variant) {
  return piles.flatMap((_, to) => accepts(piles, from, to, variant) ? [to] : []);
}

export function move(piles, from, to, variant) {
  if (!accepts(piles, from, to, variant)) return false;
  piles[to].push(piles[from].pop());
  return true;
}

export const collected = piles => piles.slice(13).reduce((sum, pile) => sum + pile.length, 0);
export function outcome(piles, variant) {
  if (collected(piles) === 52) return 'won';
  return piles.slice(0, 13).some((pile, i) => pile.length && targets(piles, i, variant).length) ? null : 'lost';
}

export function shuffle(random = Math.random) {
  const cards = deck.slice();
  do {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
  } while (outcome(deal(cards)));
  return cards;
}
