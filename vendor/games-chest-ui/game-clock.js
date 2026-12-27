// Adapted from Sudoku's solve-time.js. Only the game decides what starts and
// finishes an attempt, and whether a complete measurement qualifies for a record.
export function formatGameTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const pad = n => String(n).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return (hours ? hours + ':' + pad(minutes) : minutes) + ':' + pad(seconds % 60);
}

export function createGameClock(now = () => performance.now()) {
  let attempt = null;
  let since = null;
  let visible = true;
  function elapsed() {
    return attempt.ms + (since === null ? 0 : Math.max(0, Math.floor(now() - since)));
  }
  function stop() {
    if (since !== null) attempt.ms = elapsed();
    since = null;
  }
  function resume() {
    if (attempt && visible && !attempt.finished && !attempt.paused && since === null) since = now();
  }
  return {
    restore(saved, { started = false, finished = false } = {}) {
      since = null;
      const valid = !!saved && Number.isSafeInteger(saved.ms) && saved.ms >= 0;
      const done = finished || (valid && saved.finished === true);
      attempt = started || done || valid ? {
        ms: valid ? saved.ms : 0,
        partial: !valid || saved.partial !== false,
        paused: !done && valid && saved.paused === true,
        finished: Boolean(done),
      } : null;
      resume();
    },
    reset() { since = attempt = null; },
    start() {
      if (attempt) return;
      attempt = { ms: 0, partial: false, paused: false, finished: false };
      resume();
    },
    setVisible(value) {
      visible = value;
      if (visible) resume();
      else stop();
    },
    togglePause() {
      if (!attempt || attempt.finished) return false;
      attempt.paused = !attempt.paused;
      if (attempt.paused) stop();
      else resume();
      return true;
    },
    finish() {
      if (!attempt || attempt.finished || attempt.paused) return false;
      stop();
      attempt.finished = true;
      return true;
    },
    get paused() { return Boolean(attempt?.paused); },
    get running() { return since !== null; },
    snapshot: () => attempt && { ...attempt, ms: elapsed() },
  };
}

const labels = {
  pl: ['Czas', 'Wstrzymaj grę', 'Wznów grę', 'Gra wstrzymana', 'Od wznowienia'],
  en: ['Time', 'Pause game', 'Resume game', 'Game paused', 'Since resuming'],
  de: ['Zeit', 'Spiel pausieren', 'Spiel fortsetzen', 'Spiel pausiert', 'Seit Fortsetzung'],
  es: ['Tiempo', 'Pausar partida', 'Reanudar partida', 'Partida en pausa', 'Desde la reanudación'],
  fr: ['Temps', 'Mettre en pause', 'Reprendre la partie', 'Partie en pause', 'Depuis la reprise'],
  it: ['Tempo', 'Metti in pausa', 'Riprendi la partita', 'Partita in pausa', 'Dalla ripresa'],
  uk: ['Час', 'Призупинити гру', 'Продовжити гру', 'Гру призупинено', 'Від відновлення'],
  ar: ['الوقت', 'إيقاف اللعب مؤقتًا', 'استئناف اللعب', 'اللعبة متوقفة مؤقتًا', 'منذ الاستئناف'],
  hi: ['समय', 'खेल रोकें', 'खेल जारी रखें', 'खेल रुका हुआ है', 'दोबारा शुरू करने से'],
  'zh-Hans': ['用时', '暂停游戏', '继续游戏', '游戏已暂停', '自继续游戏起'],
};

export function mountGameClock(host, {
  cover, language = 'en', saved, started, finished, onCheckpoint, onPauseChange,
} = {}) {
  const doc = host.ownerDocument;
  const win = doc.defaultView;
  const events = new AbortController();
  const options = { signal: events.signal };
  const timer = createGameClock();
  timer.setVisible(!doc.hidden);
  timer.restore(saved, { started, finished });
  const label = doc.createElement('span');
  const value = doc.createElement('time');
  value.dir = 'ltr';
  value.setAttribute('role', 'timer');
  const button = doc.createElement('button');
  button.type = 'button';
  host.classList.add('gc-game-clock');
  host.replaceChildren(label, value, button);
  let tick, checkpoint;
  let covered = false;
  let wasInert;
  function mask(paused, text) {
    if (!cover) return;
    if (paused) {
      if (!covered) wasInert = cover.inert;
      cover.inert = true;
      cover.dataset.gcClockPaused = text;
    } else if (covered) {
      cover.inert = wasInert;
      delete cover.dataset.gcClockPaused;
    }
    covered = paused;
  }
  function paintTime() {
    const attempt = timer.snapshot();
    if (attempt?.finished && attempt.partial && !attempt.ms) {
      value.textContent = '—';
      value.removeAttribute('datetime');
      return;
    }
    const ms = attempt?.ms ?? 0;
    value.textContent = formatGameTime(ms);
    value.toggleAttribute('data-partial', !!attempt?.partial);
    value.dateTime = 'PT' + Math.floor(ms / 1000) + 'S';
    if (timer.running) tick = win.setTimeout(paintTime, 1000 - ms % 1000);
  }
  function setResting(resting) {
    if (host.hasAttribute('data-gc-clock-resting') === resting) return;
    host.toggleAttribute('data-gc-clock-resting', resting);
    doc.dispatchEvent(new Event('gc-screen-awake-change'));
  }
  function paint() {
    const attempt = timer.snapshot();
    const [time, pause, resume, paused, partial] = labels[language] ?? labels.en;
    label.textContent = attempt?.partial ? partial : time;
    value.setAttribute('aria-label', label.textContent);
    button.disabled = !attempt || attempt.finished;
    button.title = timer.paused ? resume : pause;
    button.setAttribute('aria-label', button.title);
    button.toggleAttribute('data-resume', timer.paused);
    mask(timer.paused, paused);
    setResting(timer.paused || !!attempt?.finished);
    win.clearTimeout(tick);
    paintTime();
    if (timer.running && onCheckpoint && checkpoint == null) {
      checkpoint = win.setInterval(onCheckpoint, 15000);
    } else if (!timer.running) {
      win.clearInterval(checkpoint);
      checkpoint = null;
    }
  }
  button.addEventListener('click', () => {
    if (!timer.togglePause()) return;
    paint();
    onPauseChange?.(timer.paused);
    onCheckpoint?.();
    button.focus({ preventScroll: true });
  }, options);
  function visible(show) {
    const running = timer.running;
    timer.setVisible(show);
    paint();
    if (!show && running) onCheckpoint?.();
  }
  doc.addEventListener('visibilitychange', () => visible(!doc.hidden), options);
  win.addEventListener('pagehide', () => visible(false), options);
  win.addEventListener('pageshow', () => visible(!doc.hidden), options);
  paint();
  return {
    start() { timer.start(); paint(); },
    reset() { timer.reset(); paint(); },
    finish() { const changed = timer.finish(); paint(); return changed; },
    get paused() { return timer.paused; },
    snapshot: timer.snapshot,
    setLanguage(next) { language = next; paint(); },
    destroy() {
      events.abort();
      win.clearTimeout(tick);
      win.clearInterval(checkpoint);
      mask(false);
      setResting(false);
      host.replaceChildren();
      host.classList.remove('gc-game-clock');
    },
  };
}

// Keep the timer outside the inert card area, even with display:contents seats.
export function mountSolitaireClock(panel, options = {}) {
  const host = panel.ownerDocument.createElement('div');
  const meter = panel.querySelector(':scope > .gc-solitaire-panel__progress');
  const play = panel.querySelector(':scope > .gc-solitaire-panel__play');
  (meter ?? panel).append(host);
  const clock = mountGameClock(host, { ...options, cover: play });
  const destroy = clock.destroy;
  clock.destroy = () => { destroy(); host.remove(); };
  return clock;
}

// A background tab must never overwrite a newer move in another tab.
// Games own normal writes, checkpoints update only the timing field.
export function createClockStore(key, storage = () => localStorage) {
  let lastWrite;
  function write(game, timing) {
    const next = JSON.stringify({ ...game, timing });
    storage().setItem(key, next);
    lastWrite = next;
  }
  return {
    write,
    checkpoint(timing) {
      if (!lastWrite || storage().getItem(key) !== lastWrite) return false;
      write(JSON.parse(lastWrite), timing);
      return true;
    },
  };
}
