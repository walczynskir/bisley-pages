// Slots have a size assigned by the board. Cards are ordered from bottom to top.
// A null entry is a back, so hidden ranks never need to reach the renderer.
globalThis.GamesChestSolitaireLayout = (() => {
  const edges = { down: 'top', right: 'left', left: 'right', stack: 'center' };

  // Keep the original edge (and its slot bindings) intact during a lift.
  // Never infer a hidden card from the pile or from an accessible label.
  const covered = new WeakMap();
  function revealBelow(source) {
    const edge = source.previousElementSibling?.firstElementChild;
    const card = covered.get(edge);
    if (!card) return;
    const face = GamesChestPlayingCard.face(card, 'solitaire');
    edge.replaceWith(face);
    return () => face.replaceWith(edge);
  }

  function renderPile(host, {
    kind = 'tableau', direction = kind === 'tableau' ? 'down' : 'stack',
    cards = [], count = cards.length, limit = direction === 'stack' ? 1 : Infinity,
    label, backLabel, marker = '', showCount = false, redeal = false, bind, preview, previewFrom = 0
  }) {
    if (!label) throw new TypeError('Missing pile label');
    if (!Object.hasOwn(edges, direction)) throw new TypeError('Unknown pile direction');
    if (!Number.isInteger(count) || count < cards.length ||
        (limit !== Infinity && (!Number.isInteger(limit) || limit < 1))) {
      throw new RangeError('Invalid pile count or limit');
    }
    const empty = count === 0;
    const visible = cards.length ? cards.slice(direction === 'stack' ? -1 : -limit) : [null];
    const weight = card => card === null ? .45 : 1;
    const units = visible.slice(0, -1).reduce((sum, card) => sum + weight(card), 0);
    const buttons = [];
    let hasPreview = false;
    let offset = 0;
    for (const [i, card] of visible.entries()) {
      const top = i === visible.length - 1;
      const index = empty ? -1 : count - visible.length + i;
      const slot = document.createElement(bind ? 'button' : 'span');
      slot.className = 'gc-solitaire-slot';
      slot.style.setProperty('--gc-offset', offset);
      offset += weight(card);
      if (empty) {
        slot.classList.add('gc-solitaire-empty');
        slot.append(GamesChestPlayingCard.pileMarker(redeal ? '↻' : marker));
      } else {
        const face = GamesChestPlayingCard.face(card ?? { label: backLabel }, card ? 'solitaire' : 'back',
          { edge: top ? 'center' : edges[direction] });
        if (card && !top) covered.set(face, { ...card });
        slot.append(face);
      }
      if (direction === 'stack') GamesChestPlayingCard.setPileSize(slot, count);
      if (top && showCount) slot.dataset.gcCount = count;
      if (bind) {
        slot.type = 'button';
        const text = slot.firstElementChild.getAttribute('aria-label');
        slot.setAttribute('aria-label', [label, text, top && showCount ? String(count) : ''].filter(Boolean).join(' · '));
        // The playable top and any sequence handles stay with the game.
        if (preview && !top && card && index >= previewFrom) {
          preview.bind(slot, { host, cards: visible, label, backLabel, first: !hasPreview });
          hasPreview = true;
        } else {
          bind(slot, { card, index, top, empty, count });
        }
      }
      buttons.push(slot);
    }
    host.classList.add('gc-solitaire-pile');
    host.dataset.gcStackPile = '';
    host.dataset.gcPileKind = kind;
    host.dataset.gcSpread = direction;
    host.style.setProperty('--gc-units', units);
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', showCount ? label + ' · ' + count : label);
    host.replaceChildren(...buttons);
    return host;
  }

  return { renderPile, revealBelow };
})();
