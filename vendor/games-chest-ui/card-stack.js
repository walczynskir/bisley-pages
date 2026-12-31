// A controlled stack. The game owns the selection and validates every move.
globalThis.GamesChestCardStack = (() => {
  const dragThreshold = 6;

  function mount(root, { key, onSelect, onMove, canDrop, onDoubleTap, motion, doubleTapMs = 400,
    touchTarget = 'pointer', previewDivider }) {
    const bindings = new WeakMap();
    const events = new AbortController();
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    let gesture, lastTap, hintTimer, suppressClick = false;

    function clearTap() {
      lastTap = undefined;
      win.clearTimeout(hintTimer);
      root.removeAttribute('data-gc-stack-tapping');
    }

    function bind(button, { ref, value, selected, movable, count = 1, legal = false, showTargets = true, stockBelow }) {
      const active = selected != null && key(selected) === key(ref);
      bindings.set(button, { ref, value, selected, movable, count, legal, stockBelow });
      button.dataset.gcStackCard = '';
      button.toggleAttribute('data-gc-stack-validated', !!canDrop);
      button.toggleAttribute('data-gc-stack-source', !!movable);
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('selected', active);
      button.classList.toggle('legal', legal && showTargets);
      return button;
    }

    function control(node) {
      const button = node?.closest('[data-gc-stack-card]');
      return bindings.has(button) && !button.disabled && root.contains(button) ? button : null;
    }

    function activate(event) {
      // Only a bound card can consume the click left by a drag. A toolbar
      // or other control inside the same root must receive its own click.
      const button = control(event.target);
      if (!button) return;
      if (suppressClick && event.detail) {
        suppressClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (gesture?.preview) return;
      const { ref, value, selected, movable, count, legal } = bindings.get(button);
      const previous = lastTap;
      clearTap();
      if (event.detail && movable && count === 1 && onDoubleTap) {
        const time = performance.now();
        if (previous?.id === key(ref) && previous.value === value && time - previous.time <= doubleTapMs) {
          if (onDoubleTap(ref)) return;
        } else if (selected == null || !legal) {
          lastTap = { id: key(ref), value, time };
          // Keep the first tap actionable, but don't flash a whole grid of
          // empty targets while a double tap can still collect this card.
          root.setAttribute('data-gc-stack-tapping', '');
          hintTimer = win.setTimeout(clearTap, doubleTapMs);
        }
      }
      if (selected != null && legal) {
        onMove(selected, ref);
      } else {
        const same = selected != null && key(selected) === key(ref);
        onSelect(movable && !same ? ref : undefined, ref);
      }
    }

    function start(event) {
      if (gesture) {
        if (event.pointerId !== gesture.id) cancel();
        return;
      }
      suppressClick = false;
      if (!event.isPrimary || event.button !== 0) return;
      const button = control(event.target);
      const entry = bindings.get(button);
      if (!entry?.movable) return;
      gesture = { button, entry, id: event.pointerId, x: event.clientX, y: event.clientY,
        touch: event.pointerType === 'touch' };
    }

    function lift(g) {
      // Wait until the drag threshold: a click may still play the selection.
      const { selected, ref, value } = g.entry;
      if (selected != null && key(selected) !== key(ref)) {
        onSelect(undefined, ref);
        if (gesture !== g) return false;
        // Selection changes can rebuild the board, including the source button.
        const source = Array.from(root.querySelectorAll('[data-gc-stack-source]')).find(node => {
          const entry = bindings.get(node);
          return entry?.movable && !node.disabled && key(entry.ref) === key(ref) && entry.value === value;
        });
        if (!source) return false;
        g.button = source;
        g.entry = bindings.get(source);
      }
      const layer = doc.createElement('div');
      layer.className = 'gc-stack-preview';
      layer.setAttribute('aria-hidden', 'true');
      layer.inert = true;
      g.cards = [];
      const divider = g.entry.count > 1 ? previewDivider?.(ref)?.getBoundingClientRect() : null;
      if (divider) g.fan = { middle: divider.left + divider.width / 2, cards: [] };
      let card = g.button;
      for (let i = 0; i < g.entry.count; i++) {
        const face = card?.querySelector('.gc-playing-card');
        if (!face) return false;
        const rect = card.getBoundingClientRect();
        const copy = face.cloneNode(true);
        copy.removeAttribute('id');
        const left = rect.left - g.x;
        copy.style.left = left + 'px';
        copy.style.top = rect.top - g.y + 'px';
        copy.style.width = rect.width + 'px';
        copy.style.height = rect.height + 'px';
        const mark = face.querySelector('.gc-pc-mark')?.getBoundingClientRect();
        if (mark) {
          const exposed = face.dataset.gcEdge === 'top' ? mark.height : mark.width;
          copy.style.setProperty('--gc-card-exposed', exposed + 'px');
        }
        layer.append(copy);
        if (g.fan) {
          g.fan.anchor ??= left;
          g.fan.cards.push({ node: copy, distance: Math.abs(left - g.fan.anchor) });
        }
        g.cards.push(card);
        card = card.nextElementSibling;
      }
      // A fingertip and a card can otherwise hide the entire destination.
      const bounds = g.button.getBoundingClientRect();
      g.width = bounds.width;
      g.height = bounds.height;
      g.maxLift = g.touch ? Math.min(44, bounds.height * .65) : 0;
      g.centerX = bounds.left + bounds.width / 2 - g.x;
      g.centerY = bounds.top + bounds.height / 2 - g.y;
      g.preview = layer;
      clearTap();
      for (const source of g.cards) source.setAttribute('data-gc-stack-lifted', '');
      // A collapsed pile has just one button. Keep its hit area and count,
      // and render only the surface the game is allowed to expose.
      const below = g.entry.stockBelow;
      if (below?.count > 0) {
        const face = GamesChestPlayingCard.face(below.card ?? {}, below.card ? 'solitaire' : 'back');
        GamesChestPlayingCard.setPileSize(face, below.count);
        face.classList.add('gc-stack-under');
        face.setAttribute('aria-hidden', 'true');
        face.inert = true;
        g.button.append(face);
        g.under = face;
      } else {
        g.restoreBelow = globalThis.GamesChestSolitaireLayout?.revealBelow?.(g.button);
      }
      (doc.fullscreenElement || doc.body).append(layer);
      return true;
    }

    // Only a marked pile shares one destination. Adjacent foundations and
    // player piles followed by a caption are independent controls.
    function destination(node) {
      const pile = node?.closest('[data-gc-stack-pile]');
      return control(pile ? pile.lastElementChild : node);
    }

    function targetAt(x, y) {
      return destination(doc.elementFromPoint(x, y));
    }

    // Ease away from the grip with distance, never moving on a stationary finger.
    // Spreading the lift over twice its height keeps downward drags moving down.
    function touchLift(g, event) {
      if (!g.maxLift) return 0;
      const distance = Math.hypot(event.clientX - g.x, event.clientY - g.y);
      const t = Math.min(1, Math.max(0, distance - dragThreshold) / (2 * g.maxLift));
      return g.maxLift * t * t * (3 - 2 * t);
    }

    // On stacked rows the fingertip can already be in the next pile, even
    // while the lifted card still covers the playable face in the first row.
    function coveredTarget(g, cx, cy, accepts) {
      const left = cx - g.width / 2, top = cy - g.height / 2;
      let best = null;
      // Ignore incidental contact at a corner or a narrow sliver of an edge.
      let area = g.width * g.height / 4;
      for (const button of root.querySelectorAll('[data-gc-stack-card]')) {
        if (destination(button) !== button || g.cards.includes(button)) continue;
        const r = button.getBoundingClientRect();
        const w = Math.min(left + g.width, r.right) - Math.max(left, r.left);
        const h = Math.min(top + g.height, r.bottom) - Math.max(top, r.top);
        if (w > 0 && h > 0 && w * h > area && accepts(button)) {
          best = button;
          area = w * h;
        }
      }
      return best;
    }

    function orientPreview(fan, x) {
      const direction = x < fan.middle ? -1 : 1;
      if (direction === fan.direction) return;
      fan.direction = direction;
      for (const { node, distance } of fan.cards) {
        node.style.left = fan.anchor + direction * distance + 'px';
        if (node.dataset.gcEdge === 'left' || node.dataset.gcEdge === 'right') {
          node.dataset.gcEdge = direction < 0 ? 'right' : 'left';
        }
      }
    }

    // Resolve the final pointerup coordinates too, even without a last pointermove.
    function position(g, event, final = false) {
      const x = event.clientX;
      const y = event.clientY - Math.min(touchLift(g, event), event.clientY / 2);
      if (g.fan) orientPreview(g.fan, x);
      g.preview.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      const direct = targetAt(x, event.clientY);
      const accepts = button => {
        if (!button || g.cards.includes(button)) return false;
        if (!canDrop) return true;
        const entry = bindings.get(button);
        // Sequence searches can explore thousands of intermediate positions.
        // Reuse only within this drag and binding. Always recheck on release.
        if (final || g.cards.length === 1) return canDrop(g.entry.ref, entry.ref);
        const checks = g.checks ??= new Map();
        if (!checks.has(entry)) checks.set(entry, canDrop(g.entry.ref, entry.ref));
        return checks.get(entry);
      };
      const cx = x + g.centerX, cy = y + g.centerY;
      const preferCard = canDrop && g.touch && touchTarget === 'card';
      if (preferCard) {
        const covered = coveredTarget(g, cx, cy, accepts);
        if (covered) return covered;
      } else if (accepts(direct)) return direct;
      if (canDrop) {
        const visible = targetAt(cx, cy);
        if (accepts(visible)) return visible;
      }
      return preferCard && accepts(direct) ? direct : null;
    }

    function move(event) {
      const g = gesture;
      if (!g || g.id !== event.pointerId) return;
      if (!root.contains(g.button)) return cancel();
      if (!g.preview) {
        if (Math.hypot(event.clientX - g.x, event.clientY - g.y) < dragThreshold) return;
        if (!lift(g)) return cancel();
        root.setPointerCapture(g.id);
      }
      event.preventDefault();
      const target = position(g, event);
      if (target !== g.target) {
        g.target?.removeAttribute('data-gc-stack-over');
        g.target = target;
        target?.setAttribute('data-gc-stack-over', '');
      }
    }

    function cancel() {
      const g = gesture;
      gesture = undefined;
      if (!g?.preview) return;
      suppressClick = true;
      g.preview.remove();
      g.under?.remove();
      g.restoreBelow?.();
      g.target?.removeAttribute('data-gc-stack-over');
      for (const card of g.cards) card.removeAttribute('data-gc-stack-lifted');
      if (root.hasPointerCapture(g.id)) root.releasePointerCapture(g.id);
    }

    function end(event) {
      const g = gesture;
      if (!g || g.id !== event.pointerId) return;
      const target = g.preview && position(g, event, true);
      const origins = motion && g.preview ? Array.from(g.preview.children, motion.capture) : null;
      cancel();
      if (target && control(g.button)) {
        const to = bindings.get(target).ref;
        if (!origins) return onMove(g.entry.ref, to);
        if (onMove(g.entry.ref, to, origins) !== false) return;
      }
      if (origins) motion.play(origins.map((from, i) => ({
        from, to: g.cards[i], under: i === 0 && g.under ? { copy: g.under } : undefined
      })), 'return');
    }

    const listen = (node, type, fn) => node.addEventListener(type, fn, { signal: events.signal, capture: true });
    listen(root, 'click', activate);
    listen(root, 'pointerdown', start);
    listen(win, 'pointermove', move);
    listen(win, 'pointerup', end);
    listen(win, 'pointercancel', cancel);
    listen(root, 'lostpointercapture', event => { if (event.target === root) cancel(); });
    listen(win, 'blur', event => { if (event.target === win) cancel(); });
    listen(win, 'resize', cancel);
    listen(doc, 'visibilitychange', cancel);
    listen(doc, 'keydown', event => { if (event.key === 'Escape') cancel(); });
    return {
      bind, cancel,
      reset() { cancel(); clearTap(); },
      destroy() { cancel(); clearTap(); events.abort(); }
    };
  }
  return { mount };
})();
