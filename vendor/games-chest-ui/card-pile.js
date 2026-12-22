// The game supplies cards in play order, bottom first, and controls gestures.
export function renderCardPile(button, cards, open = false) {
  const stack = button.querySelector('.gc-card-pile__stack');
  const spread = button.querySelector('.gc-card-pile__spread');
  const count = cards.length;
  stack.hidden = open;
  spread.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
  if (open) {
    renderSpread(spread, cards, false);
  } else {
    stack.replaceChildren(...cards.map((card, i) => {
      const node = i === count - 1 ? GamesChestPlayingCard.face(card) : document.createElement('span');
      node.style.setProperty('--depth', (i - (count - 1) / 2) * Math.min(1, 14 / count) + 'px');
      return node;
    }));
    spread.replaceChildren();
  }
}

// Read-only peek inside a player's seat. The playable card stays in the game.
export function renderCardPilePreview(container, cards) {
  const spread = document.createElement('span');
  spread.className = 'gc-card-pile__spread';
  renderSpread(spread, cards, true);
  container.classList.add('gc-card-pile__preview');
  container.replaceChildren(spread);

  // The spread owns these listeners so a re-render cannot bind them twice.
  // Leave vertical page gestures and pinch zoom to the browser.
  let drag;
  spread.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || container.scrollWidth <= container.clientWidth) return;
    spread.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, start: container.scrollLeft };
  });
  spread.addEventListener('pointermove', event => {
    if (drag?.id === event.pointerId) container.scrollLeft = drag.start + drag.x - event.clientX;
  });
  spread.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) drag = undefined;
  });
}

function renderSpread(spread, cards, inline) {
  // Keep the bottom-to-top order in the DOM. Balance rows so the last
  // card never sits alone on a new line. The hand uses the same physical
  // direction in every language, with indices on the left.
  const count = cards.length;
  const rows = inline || count <= 6 ? 1 : count <= 14 ? 2 : Math.ceil(count / 8);
  const perRow = Math.floor(count / rows);
  const extra = count % rows;
  spread.style.setProperty('--rows', rows);
  spread.style.setProperty('--steps', Math.max(0, Math.ceil(count / rows) - 1));
  const faces = [];
  for (let row = 0; row < rows; row++) {
    const length = perRow + (row < extra ? 1 : 0);
    for (let i = 0; i < length; i++) {
      const exposed = i === length - 1;
      const face = GamesChestPlayingCard.face(cards[faces.length], 'hand', { exposed });
      face.style.gridRow = row + 1;
      face.style.setProperty('--offset', i - (length - 1) / 2);
      face.toggleAttribute('data-row-end', exposed);
      faces.push(face);
    }
  }
  spread.replaceChildren(...faces);
}

// One read-only viewer for a board. Only exposed faces supplied to the
// layout enter the dialog. A concealed card remains a back in the viewer.
export function mountCardPileViewer({ id, labels, beforeOpen, restoreFocus }) {
  const dialog = document.createElement('dialog');
  dialog.id = id;
  const grid = document.createElement('div');
  grid.className = 'gc-card-pile__grid';
  grid.dir = 'ltr';
  dialog.append(grid);
  document.body.append(dialog);
  let source;
  const view = GamesChestDialogWindow.mount(dialog, {
    accentHeader: true,
    restoreFocus() {
      grid.replaceChildren();
      if (restoreFocus) restoreFocus(source);
      else source?.lastElementChild?.focus({ preventScroll: true });
      source = undefined;
    },
  });
  return {
    bind(button, { host, cards, label, backLabel, first }) {
      if (!first) button.tabIndex = -1;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', id);
      button.setAttribute('aria-label', labels().zoom + ' · ' + button.getAttribute('aria-label'));
      button.addEventListener('click', () => {
        if (dialog.open) return;
        beforeOpen?.();
        source = host;
        grid.replaceChildren(...cards.map(card => GamesChestPlayingCard.face(
          card ?? { label: backLabel }, card ? 'solitaire' : 'back')));
        view.render({ heading: label, closeLabel: labels().close });
        view.open();
      });
    },
  };
}
