// The caller commits the new state immediately. Only the flight layer is transient.
globalThis.GamesChestCardMotion = (() => {
  const duration = { move: 220, flip: 300, deal: 280, return: 170, undo: 210, redo: 210, finish: 230 };

  // A newly exposed reserve card has no separate DOM node before the move.
  function captureBack(node, { secondary = false } = {}) {
    if (!node) return null;
    const copy = GamesChestPlayingCard.face({}, 'back');
    copy.toggleAttribute('data-gc-secondary-back', secondary);
    return { rect: node.getBoundingClientRect(), copy };
  }

  function capture(node) {
    if (!node) return null;
    const face = node.matches('.gc-playing-card') ? node : node.querySelector('.gc-playing-card');
    // solitaire-board draws its stock with CSS and puts faces inside card buttons.
    const shell = face?.classList.contains('gc-pc-solitaire') && face.parentElement?.closest('.playing-card');
    const rect = (shell || face || node).getBoundingClientRect();
    if (!face && node.matches('.stock-card.has-stock')) {
      return captureBack(node, { secondary: node.classList.contains('second-deck-back') });
    }
    if (!face && node.matches('.playing-card.empty, .gc-solitaire-empty')) {
      // Re-rendering replaces the empty slot before the card arrives. Keep its
      // themed surface in the inert layer, without copying controls or focus.
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      const copy = node.ownerDocument.createElement('span');
      copy.className = 'gc-card-motion-slot';
      copy.textContent = node.textContent;
      for (const prop of ['backgroundColor', 'border', 'borderRadius', 'boxShadow', 'color', 'font', 'opacity']) {
        copy.style[prop] = style[prop];
      }
      // Only "under" uses this surface. It must never fly as a card.
      return { rect, slot: copy };
    }
    const copy = face?.cloneNode(true);
    if (copy) {
      copy.removeAttribute('id');
      copy.removeAttribute('data-gc-motion-pending');
      copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      const style = face.ownerDocument.defaultView.getComputedStyle(shell || face);
      if (!shell) copy.style.boxShadow = style.boxShadow;
      copy.style.borderRadius = style.borderRadius;
      const index = face.querySelector('.gc-pc-index');
      if (index) copy.style.setProperty('--gc-index-size', index.ownerDocument.defaultView.getComputedStyle(index).fontSize);
      const mark = face.querySelector('.gc-pc-mark')?.getBoundingClientRect();
      if (mark) copy.style.setProperty('--gc-card-exposed', (face.dataset.gcEdge === 'top' ? mark.height : mark.width) + 'px');
    }
    return { rect, copy };
  }

  function mount(root, { enabled = true } = {}) {
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    let current;
    const active = () => enabled && !reduced.matches && !doc.hidden && !events.signal.aborted && !!win.Element.prototype.animate;
    function cancel() {
      if (!current) return;
      const { layer, animations, hidden } = current;
      current = null;
      layer.remove();
      for (const face of hidden) face.removeAttribute('data-gc-motion-pending');
      for (const animation of animations) animation.cancel();
    }

    function position(rect) {
      const el = doc.createElement('div');
      el.className = 'gc-card-flight';
      const { left, top, width, height } = rect;
      Object.assign(el.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
      return el;
    }

    async function play(moves, mode = 'move', { durationMs = duration[mode] } = {}) {
      cancel();
      if (!active() || !moves.length) return;
      if (!Object.hasOwn(duration, mode)) throw new TypeError('Unknown card motion');
      if (!Number.isFinite(durationMs) || durationMs < 0) throw new RangeError('Invalid flight duration');
      const layer = doc.createElement('div');
      layer.className = 'gc-card-motion';
      layer.dataset.motion = mode;
      layer.inert = true;
      layer.setAttribute('aria-hidden', 'true');
      const animations = [], hidden = new Set();
      const batch = current = { layer, animations, hidden };
      try {
        // Measure the whole group before inserting any clones or hiding faces.
        const flights = moves.map(({ from, to, under, flip = mode === 'flip' }) => ({
          start: from?.rect ? from : capture(from), end: capture(to), flip, under,
          target: to?.matches('.gc-playing-card') ? to : to?.querySelector('.gc-playing-card')
        }));
        // Seven cards in flight for a 40-card deal. Bound the wait for larger packs.
        const dealStep = Math.min(40, 1600 / Math.max(1, flights.length - 1));
        let delay = 0;
        for (const [i, { start, end, flip, target, under }] of flights.entries()) {
          if (!start || !end || !(start.copy || end.copy)) continue;
          const a = start.rect, b = end.rect;
          if (!a.width || !a.height || !b.width || !b.height) continue;
          const surface = under?.copy ?? under?.slot;
          if (surface) {
            const base = position(b);
            base.append(surface.cloneNode(true));
            layer.prepend(base);
          }
          const flight = position(b);
          const turn = flip && start.copy && end.copy;
          if (turn) flight.append(start.copy.cloneNode(true), end.copy);
          else {
            const art = mode === 'finish' ? start.copy || end.copy : end.copy || start.copy;
            const copy = art.cloneNode(true);
            if (mode === 'finish' && copy.dataset.gcEdge) copy.dataset.gcEdge = 'center';
            flight.append(copy);
          }
          layer.append(flight);
          if (target) hidden.add(target);
          const x = a.left + a.width / 2 - b.left - b.width / 2;
          const y = a.top + a.height / 2 - b.top - b.height / 2;
          const transform = (progress, lift) => {
            const t = 1 - progress;
            return 'translate3d(' + x * t + 'px,' + (y * t - lift) + 'px,0)' +
              ' scale(' + (progress + t * a.width / b.width) + ',' + (progress + t * a.height / b.height) + ')';
          };
          const lift = Math.min(12, Math.hypot(x, y) * .05, Math.min(a.top, b.top) * .35);
          // Waiting cards stay in their original pile order. Each departing card
          // then travels above the previous ones, also on a shared destination.
          const zIndex = flights.length + i + 1;
          flight.style.zIndex = flights.length - i;
          flight.style.transform = transform(0, 0);
          if (mode === 'deal' && start.copy?.classList.contains('gc-pc-back')) flight.style.visibility = 'hidden';
          const frames = [0, .5, 1].map(t => ({
            transform: transform(t, t === .5 ? Math.max(0, lift) : 0), zIndex, visibility: 'visible'
          }));
          const timing = { duration: durationMs, delay, easing: 'cubic-bezier(.25,.55,.3,1)', fill: 'forwards' };
          const travel = flight.animate(frames, timing);
          animations.push(travel);
          if (mode === 'deal' && target) {
            // Hand each card back as it lands, avoiding a whole-board repaint at the end.
            travel.finished.then(() => {
              if (current !== batch) return;
              target.removeAttribute('data-gc-motion-pending');
              hidden.delete(target);
              flight.remove();
            }, () => {});
          }
          if (turn && mode === 'deal') {
            // Keep the paper opaque. Repeated edge-on flips expose the table in flashes.
            const [back, face] = flight.children;
            face.style.transform = 'none';
            animations.push(
              back.animate([{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0, offset: .94 }, { opacity: 0 }], timing),
              face.animate([{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .8 }, { opacity: 1 }], timing)
            );
          } else if (turn) {
            for (const [k, side] of Array.from(flight.children).entries()) {
              const angle = k ? -180 : 0;
              // Explicitly switch sides at 90° for WebKit's separately composited indices.
              animations.push(side.animate([0, .5, .5, 1].map((t, j) => ({
                transform: 'rotateY(' + (angle + t * 180) + 'deg)', offset: t,
                opacity: j < 2 ? 1 - k : k
              })), timing));
            }
          }
          if (mode === 'deal') delay += dealStep;
          if (mode === 'finish') delay += Math.max(55, 190 * .87 ** i);
        }
        for (const face of hidden) face.setAttribute('data-gc-motion-pending', '');
        (doc.fullscreenElement || doc.body).append(layer);
        await Promise.allSettled(animations.map(animation => animation.finished));
      } finally {
        if (current === batch) cancel();
      }
    }

    const listen = (node, type) => node.addEventListener(type, cancel, { signal: events.signal, capture: true });
    listen(win, 'resize');
    listen(win, 'scroll');
    listen(doc, 'fullscreenchange');
    listen(doc, 'visibilitychange');
    listen(reduced, 'change');
    listen(root, 'pointerdown');
    listen(root, 'keydown');
    return {
      capture, captureBack, play, cancel,
      setEnabled(value) { enabled = !!value; if (!enabled) cancel(); },
      destroy() { cancel(); events.abort(); }
    };
  }
  return { mount };
})();
