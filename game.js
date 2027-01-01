import { createClockStore, mountSolitaireClock } from './vendor/games-chest-ui/game-clock.js?v=1.51.1-7352a0d09184';
import { mountCardPileViewer } from './vendor/games-chest-ui/card-pile.js?v=1.51.1-7352a0d09184';
import { bindGamePageFullscreen, bindGamePageOrientation, mountGamePage } from './vendor/games-chest-ui/game-page.js?v=1.51.1-7352a0d09184';
import { mountGameHeader } from './vendor/games-chest-ui/game-header.js?v=1.51.1-7352a0d09184';
import { bindSettingsInfo, mountSettingsDialog } from './vendor/games-chest-ui/shared-settings.js?v=1.51.1-7352a0d09184';
import { renderUndoButtons, undoRedoText } from './vendor/games-chest-ui/shared-undo-redo.js?v=1.51.1-7352a0d09184';
import { mountHistoryOrder, mountHistoryPanel } from './vendor/games-chest-ui/history-panel.js?v=1.51.1-7352a0d09184';
import { copy, languages } from './strings.js';
import { suits, suit, rank, deal, move, accepts, targets, collected, outcome, variants } from './engine.js';
import { newMatch, resume, act, navigate, snapshot, validId } from './session.js?v=1.5.3';
import { mergeProgress, updateRewards, validResult } from './progress.js';
import { migrateSave } from './migration.js';

const storageKey = 'bisley';
const byId = id => document.getElementById(id);
const root = document.documentElement;
const page = byId('game-page');
const board = byId('board');
const toolbar = byId('toolbar');
const gallery = GamesChestThemeGallery;
const { standardIds, scenicIds } = gallery.catalogue;
const themeIds = [...standardIds, ...scenicIds];
const schema = {
  game: storageKey, languages,
  options: { undo: value => typeof value === 'boolean', variant: value => variants.includes(value) },
  validProgress: data => data && typeof data.results === 'object' && data.results &&
    !Array.isArray(data.results) && Object.entries(data.results).every(([id, value]) =>
      validId(id) && validResult(value)) &&
    Object.keys(data).length === 2 && Array.isArray(data.unlocked) && data.unlocked.every(theme => scenicIds.includes(theme)),
};
function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) ?? {}; }
  catch { return {}; }
}
bindGamePageOrientation(document.body);
await migrateSave();
const saved = read(storageKey);
const previous = saved.preferences ?? {};
let progress = read(storageKey + '.progress');
if (!schema.validProgress(progress)) progress = { results: {}, unlocked: [] };
let preferences = {
  language: languages.includes(previous.language) ? previous.language : 'pl',
  theme: [...standardIds, ...progress.unlocked].includes(previous.theme) ? previous.theme : 'classic',
  large: previous.large === true, contrast: previous.contrast === true,
  undo: previous.undo === true,
  variant: variants.includes(previous.variant) ? previous.variant : 'classic',
};
let game = resume(saved.match);
let stats = updateRewards(progress);
let selected = null;
let fullscreen = false;
let saveFailed = false;
const labels = () => copy[preferences.language];
const pending = () => game.moves.length > 0 && !progress.results[game.id];

function recordResult(result) {
  if (!result || !pending()) return;
  progress.results[game.id] = { variant: game.variant, result };
  stats = updateRewards(progress);
}

const clockStore = createClockStore(storageKey);
const clock = mountSolitaireClock(board, {
  language: preferences.language, saved: game.id === saved.match?.id ? saved.timing : null,
  started: game.moves.length > 0, finished: Boolean(outcome(game.piles, game.variant)),
  onCheckpoint() {
    try { clockStore.checkpoint(clock.snapshot()); } catch { saveFailed = true; }
  },
  onPauseChange() { stack.reset(); selected = null; render(); },
});

function save() {
  try {
    localStorage.setItem(storageKey + '.progress', JSON.stringify(progress));
    const match = snapshot(game);
    clockStore.write({ preferences, match }, clock.snapshot());
    saveFailed = false;
  } catch { saveFailed = true; }
}
function changePreferences(changes) {
  preferences = { ...preferences, ...changes };
  save();
  render();
}

const shelf = byId('history');
mountGamePage(page, {
  header: byId('game-header'), progress: byId('my-progress'), toolbar, board,
  main: page.querySelector('main'), footer: page.querySelector('footer'),
});
const refreshHeader = mountGameHeader(byId('game-header'), {
  brand: byId('brand'), language: byId('language'), theme: byId('theme'),
  contrast: byId('contrast'), textSize: byId('text-size'),
});

const renderProgress = GamesChestProgressOverview.mount({
  trigger: byId('my-progress'),
  dialog: byId('progress'),
  metricsList: byId('progress-metrics'),
  beforeOpen: renderVariantStats,
});
function renderVariantStats() {
  const text = labels();
  const number = new Intl.NumberFormat(preferences.language);
  const percent = new Intl.NumberFormat(preferences.language, { style:'percent', maximumFractionDigits:1 });
  byId('variant-stats').replaceChildren(...variants.map(id => {
    const { completed, wins, losses } = stats.byVariant[id];
    const total = wins + losses;
    const section = document.createElement('section');
    section.dataset.variant = id;
    const title = document.createElement('h3');
    title.textContent = text[id];
    const list = document.createElement('dl');
    list.className = 'gc-progress-overview__metrics';
    for (const [label, value] of [[text.attempts, number.format(completed)], [text.wins, number.format(wins)],
      [text.losses, number.format(losses)], [text.winRate, total ? percent.format(wins / total) : '—']]) {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const count = document.createElement('dd');
      term.textContent = label;
      count.textContent = value;
      row.append(term, count);
      list.append(row);
    }
    section.append(title, list);
    return section;
  }));
}
const renderHelp = GamesChestHelpDialog.mount(byId('help-dialog'), {
  opener: byId('help'),
  restoreFocus: () => GamesChestToolbar.focus(byId('help')),
});
bindSettingsInfo(byId('new-game-dialog'));
const settings = mountSettingsDialog(byId('settings'), {
  opener: byId('settings-button'),
  sharedWindow: true,
  restoreFocus: () => GamesChestToolbar.focus(byId('settings-button')),
  backupScope: language => copy[language].backupHint,
  undoRedo: { read: () => preferences.undo, write: undo => changePreferences({ undo }),
    description: language => copy[language].undoHelp },
});
board.after(shelf);
const drawer = mountHistoryPanel(shelf, { layout: page });
const buttons = { undo: byId('undo'), redo: byId('redo') };

const felt = byId('felt');
const motion = GamesChestCardMotion.mount(felt);
const faces = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
function card(id) {
  const value = faces[rank(id) - 1];
  const index = preferences.language === 'pl' ? ({ J: 'W', Q: 'D' })[value] ?? value : value;
  return { id, rank: value, index, suit: suits[suit(id)], label: index + ' ' + labels().suits.split(' ')[suit(id)] };
}

function pileName(i) {
  if (i < 13) return labels().column + ' ' + (i + 1);
  return labels().base + ' ' + (i < 17 ? 'A ↑ ' : 'K ↓ ') + labels().suits.split(' ')[(i - 13) % 4];
}

function preview(entry) {
  const scene = document.createElement('span');
  scene.className = 'gc-theme-preview-scene bisley-preview';
  scene.dataset.gcPalette = entry.id;
  scene.dir = 'ltr';
  for (const ids of [[4, 18, 26], [46, 9, 40], [16, 29, 11], [33, 2, 51]]) {
    const pile = document.createElement('span');
    GamesChestSolitaireLayout.renderPile(pile, { cards: ids.map(card), label: labels().column });
    scene.append(pile);
  }
  return scene;
}

const hosts = Array.from({ length: 21 }, (_, i) => {
  const host = document.createElement('div');
  host.dataset.pile = i;
  return host;
});
byId('bases').append(...hosts.slice(17), ...hosts.slice(13, 17));
byId('columns').append(...hosts.slice(0, 13));
const topCard = i => hosts[i].lastElementChild;
let lastFocus;
function focusCard(i) {
  lastFocus = topCard(i);
  lastFocus.focus({ preventScroll: true });
}

const stack = GamesChestCardStack.mount(felt, {
  key: i => i, motion, touchTarget: 'card',
  canDrop: (from, to) => accepts(game.piles, from, to, game.variant),
  onSelect(ref, target) {
    selected = ref;
    draw();
    focusCard(target);
  },
  onMove: play,
  onDoubleTap(from) {
    const bases = targets(game.piles, from, game.variant).filter(i => i >= 13);
    const to = rank(game.piles[from].at(-1)) === 13 ? bases.at(-1) : bases[0];
    return to !== undefined && play(from, to);
  },
});
felt.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const i = selected;
    selected = null;
    stack.reset();
    draw();
    if (i != null) focusCard(i);
  }
});

const columnView = mountCardPileViewer({
  id: 'column-view', labels, beforeOpen: () => stack.reset(),
  restoreFocus: host => focusCard(hosts.indexOf(host)),
});

function draw() {
  const text = labels();
  const possible = selected == null ? [] : targets(game.piles, selected, game.variant);
  const result = outcome(game.piles, game.variant);
  const count = collected(game.piles);
  byId('score').textContent = count + ' / 52';
  byId('variant-label').textContent = text[game.variant];
  byId('meter').value = count;
  const prompt = selected == null ? 'choose' : possible.length ? 'land' : 'blocked';
  byId('instructions').textContent = text[result === 'won' ? 'win' : result === 'lost' ? 'noJumps' : prompt];
  for (const [i, pile] of game.piles.entries()) {
    const base = i >= 13;
    const kingSuit = suits[i - 17];
    GamesChestSolitaireLayout.renderPile(hosts[i], {
      preview: base ? undefined : columnView,
      kind: base ? 'foundation' : 'tableau',
      cards: pile.map(card), label: pileName(i),
      marker: kingSuit ? 'K' + kingSuit : game.variant === 'easy' && !base ? '+' : '',
      bind(button, { card, top, empty }) {
        if (empty && kingSuit) button.firstElementChild.dataset.gcSuit = kingSuit;
        if (!top || (!base && empty && game.variant !== 'easy')) {
          button.disabled = true;
          return;
        }
        const legal = possible.includes(i);
        stack.bind(button, { ref: i, value: card?.id, selected, movable: !base && !empty && !result, legal });
        if (!base && empty) button.setAttribute('aria-label', text.emptyColumn + ' ' + (i + 1));
        if (legal) button.setAttribute('aria-label', button.getAttribute('aria-label') + ' · ' + text.land);
        if ((base || empty) && !legal) button.tabIndex = -1;
      },
    });
  }
}

function themes() {
  const text = labels();
  return themeIds.map(id => {
    const reward = stats.rewards[id];
    return { id, label: gallery.catalogue.name(id, preferences.language),
      available: !reward || progress.unlocked.includes(id),
      reward: reward && { goal: reward.goal, count: reward.count, description: text[reward.label] } };
  });
}
const updateTheme = gallery.mountTrigger(byId('theme'), {
  dialog: byId('themes'),
  open: () => gallery.open(byId('themes'), {
    trigger: byId('theme'), current: preferences.theme, entries: themes(), preview,
    choose: theme => changePreferences({ theme }),
  }),
});

const reset = byId('new-game-dialog');
const variantChoice = reset.querySelector('form').elements.variant;
const dealDialog = GamesChestNewGameDialog.mountSolitaire(reset, {
  pending,
  prepare() {
    variantChoice.value = preferences.variant;
  },
  onDeal(action) {
    restart(action === 'new' ? variantChoice.value : undefined, action === 'replay');
  },
});
const updateNewGame = GamesChestNewGame.mount(byId('new-game-controls'), {
  startId: 'new-game', optionsId: 'new-game-options', dialog: reset,
  onOptions: dealDialog.onOptions,
  onStart: dealDialog.onStart,
});
reset.addEventListener('close', () => {
  // Rotation can hide the opener while the dialog is open.
  if (toolbar.inert) GamesChestToolbar.focus(byId('new-game'));
});
const refreshToolbar = GamesChestToolbar.mount(toolbar);

const defeat = byId('defeat');
const defeatWindow = GamesChestDialogWindow.mount(defeat, {
  accentHeader: true,
  restoreFocus() {
    (lastFocus?.isConnected ? lastFocus : byId('new-game')).focus({ preventScroll: true });
  },
});
byId('view-board').addEventListener('click', () => defeat.close());
byId('play-again').addEventListener('click', () => {
  defeat.close();
  restart();
});

function restart(variant = preferences.variant, repeat = false) {
  const next = repeat ? GamesChestNewGameDialog.replayMatch(game, resume) : newMatch(variant);
  const nextPreferences = { ...preferences, variant };
  const nextProgress = structuredClone(progress);
  if (pending()) nextProgress.results[game.id] = { variant: game.variant, result: 'interrupted' };
  const progressKey = storageKey + '.progress';
  try {
    const previous = localStorage.getItem(progressKey);
    try {
      localStorage.setItem(progressKey, JSON.stringify(nextProgress));
      clockStore.write({ preferences: nextPreferences, match: snapshot(next) }, null);
    } catch (error) {
      if (previous === null) localStorage.removeItem(progressKey);
      else localStorage.setItem(progressKey, previous);
      throw error;
    }
  } catch {
    saveFailed = true;
    render();
    return;
  }
  game = next;
  previousCountGC = coinCount();
  preferences = nextPreferences;
  progress = nextProgress;
  stats = updateRewards(progress);
  clock.reset();
  drawer.reset();
  commit();
  showDeal();
}

function showDeal() {
  motion.dealSolitaire({
    groups: [byId('bases'), byId('columns')],
  });
}

function coinCount() { return collected(game.piles); }
let previousCountGC = coinCount();

function commit(live = false) {
  stack.reset();
  selected = null;
  const result = outcome(game.piles, game.variant);
  if (game.moves.length) clock.start();
  if (result) clock.finish();
  const progressGC = coinCount();
  const milestoneGC = 26;
  if (live && (result === 'won' || (previousCountGC < milestoneGC && progressGC >= milestoneGC))) {
    const receipt = JSON.stringify([game.cards, game.variant, game.rules]);
    window.GamesChestCoins?.submit(receipt, { progress:progressGC, won:result === 'won' });
  }
  previousCountGC = progressGC;
  recordResult(result);
  save();
  render();
  GameVictory(false);
  return result;
}

function animateMove(flights, mode, result) {
  motion.playSolitaire(flights, mode, {
    result,
    onWin: () => GameVictory(true, labels().win, felt),
    onLoss() {
      byId('defeat-reason').textContent = labels().noJumps;
      defeatWindow.render({ heading: labels().defeat, closeLabel: labels().close });
      defeatWindow.open();
    },
  });
}

function transition(from, to, mode, origins) {
  const start = origins?.[0] ?? motion.capture(topCard(from));
  const under = to >= 13 ? motion.capture(topCard(to)) : null;
  const result = commit(mode === 'move');
  lastFocus = topCard(to);
  if (mode === 'move' && result !== 'lost') focusCard(to);
  animateMove([{ from: start, to: topCard(to), under }], mode, result);
}

function play(from, to, origins) {
  if (clock.paused) return false;
  if (!act(game, from, to)) {
    byId('instructions').textContent = labels().invalid;
    return false;
  }
  transition(from, to, 'move', origins);
  return true;
}

for (const [action, button] of Object.entries(buttons)) {
  button.addEventListener('click', () => {
    if (clock.paused) return;
    const path = navigate(game, action);
    if (path) transition(...path, action);
  });
}

const order = mountHistoryOrder(byId('log-sort'), {
  list: byId('log'),
  onChange: renderMoves
});

function renderMoves() {
  const log = byId('log');
  byId('empty-log').hidden = game.cursor > 0;
  order.update(game.cursor, preferences.language);
  log.replaceChildren();
  const replay = deal(game.cards);
  const names = game.moves.slice(0, game.cursor).map(([from, to]) => {
    const name = card(replay[from].at(-1)).label;
    move(replay, from, to, game.variant);
    return name;
  });
  for (let offset = 0; offset < game.cursor; offset++) {
    const i = order.index(offset);
    const [from, to] = game.moves[i];
    const row = document.createElement('li');
    row.dataset.gcHistoryAnchor = i;
    if (i === game.cursor - 1) row.setAttribute('aria-current', 'step');
    row.textContent = (i + 1) + '. ' + names[i] + ' · ' + pileName(from) + (root.dir === 'rtl' ? ' ← ' : ' → ') + pileName(to);
    log.append(row);
  }
}

function renderHelpText(element, text) {
  const parts = text.split(/(\p{Nd}+[♥♦♣♠])/u);
  element.replaceChildren(...parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const symbol = part.at(-1);
    const example = document.createElement('bdi');
    example.dir = 'ltr';
    example.dataset.gcSuit = symbol;
    example.setAttribute('role', 'img');
    example.setAttribute('aria-label', part.slice(0, -1) + ' ' + labels().suits.split(' ')[suits.indexOf(symbol)]);
    example.textContent = part;
    return example;
  }));
}

function render() {
  clock.setLanguage(preferences.language);
  motion.cancel();
  const text = labels();
  root.lang = preferences.language;
  root.dir = preferences.language === 'ar' ? 'rtl' : 'ltr';
  document.title = text.title + ' · Games Chest';
  document.querySelector('meta[name="apple-mobile-web-app-title"]').content = text.title;
  const manifest = document.querySelector('link[rel="manifest"]');
  const path = preferences.language === 'pl' ? 'manifest.webmanifest' : 'manifest-' + preferences.language + '.webmanifest';
  if (manifest.getAttribute('href') !== path) manifest.href = path;
  root.dataset.theme = root.dataset.gcPalette = preferences.contrast ? 'contrast' : preferences.theme;
  if (scenicIds.includes(root.dataset.theme)) root.dataset.scenicReward = root.dataset.theme;
  else delete root.dataset.scenicReward;
  root.toggleAttribute('data-large-text', preferences.large);
  root.classList.toggle('larger', preferences.large);
  byId('language').value = preferences.language;
  byId('language').setAttribute('aria-label', text.language);
  byId('contrast').setAttribute('aria-pressed', preferences.contrast);
  byId('contrast').setAttribute('aria-label', text.highContrast);
  byId('large').checked = preferences.large;
  board.setAttribute('aria-label', text.title);
  byId('columns').setAttribute('aria-label', text.columns);
  byId('bases').setAttribute('aria-label', text.bases);
  toolbar.setAttribute('aria-label', text.title);
  for (const element of document.querySelectorAll('[data-copy]')) {
    const value = text[element.dataset.copy];
    if (element.closest('#help-dialog')) renderHelpText(element, value);
    else element.textContent = value;
  }
  byId('fullscreen').setAttribute('aria-pressed', fullscreen);
  byId("fullscreen").setAttribute("aria-label", fullscreen ? text.exitFullscreen : text.fullscreen);
  byId("help").setAttribute("aria-label", text.help);
  byId('fullscreen').querySelector('[data-gc-toolbar-label]').textContent = fullscreen ? text.exitFullscreen : text.fullscreen;
  updateTheme(gallery.catalogue.name(preferences.theme, preferences.language), text.theme);
  byId('theme').querySelector('.gc-theme-swatch').dataset.gcPalette = preferences.theme;
  updateNewGame({ label: text.newGame, startLabel: text.newGame + ' · ' + text[preferences.variant],
    optionsLabel: text.chooseVariant, confirmStart: pending() });
  renderHelp({ heading: text.help, closeLabel: text.close });
  const next = themes().find(entry => !entry.available);
  renderProgress({
    language: preferences.language, primary: { kind: 'completed', count: stats.completed },
    solitaire: () => ({
      outcomes: Object.values(progress.results).map(entry => {
        const result = typeof entry === 'string' ? entry : entry.result;
        return result === 'won' ? 'win' : 'loss';
      }),
      lossLabel: text.losses,
      extraMetrics: [[text.attempts, stats.completed]],
    }),
    rewards: { total: scenicIds.length, unlocked: progress.unlocked.length,
      next: next && { name: next.label, ...next.reward, detail: next.reward.description } },
  });
  settings.render(preferences.language);
  settings.showSaveResult(!saveFailed, { scroll: false });
  byId('save-note').textContent = saveFailed ? text.saveError : '';
  for (const [key, button] of Object.entries(buttons)) {
    button.querySelector('[data-gc-toolbar-label]').textContent = undoRedoText(key, preferences.language);
    button.setAttribute("aria-label", undoRedoText(key, preferences.language));
  }
  renderUndoButtons(buttons, game.history, preferences.undo, clock.paused);
  shelf.querySelector('[data-gc-history-close]').setAttribute('aria-label', text.close);
  drawer.update('moves', () => renderMoves());
  refreshHeader();
  draw();
  refreshToolbar();
}
byId('language').addEventListener('change', event => changePreferences({ language: event.target.value }));
byId('contrast').addEventListener('click', () => changePreferences({ contrast: !preferences.contrast }));
byId('large').addEventListener('change', event => changePreferences({ large: event.target.checked }));
bindGamePageFullscreen(page, {
  useNative: () => false,
  onChange(active) {
    fullscreen = active;
    render();
  },
});

const { exportButton, importButton, file, status } = settings.backup;
exportButton.addEventListener('click', () => {
  try {
    const backup = GamesChestBackup.stringify(preferences, progress, schema);
    const url = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bisley.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch { status.textContent = labels().saveError; }
});
let imported;
const confirmRestore = GamesChestDialogWindow.mountConfirmation(byId('restore'), {
  beforeConfirm() {
    mergeProgress(progress, imported.progress);
    stats = updateRewards(progress);
    changePreferences(imported.preferences);
    status.textContent = saveFailed ? labels().saveError : labels().backupDone;
  },
});
importButton.addEventListener('click', () => file.click());
file.addEventListener('change', async () => {
  const source = file.files[0];
  if (!source) return;
  try {
    if (source.size > GamesChestBackup.maxBytes) throw Error();
    const content = await source.text();
    const legacy = JSON.parse(content)?.configuration?.options?.variant === undefined;
    imported = GamesChestBackup.parse(content, legacy ? { ...schema, options: { undo: schema.options.undo } } : schema);
    if (legacy) imported.preferences.variant = 'classic';
    if (![...standardIds, ...imported.progress.unlocked].includes(imported.preferences.theme)) throw Error();
    byId('backup-preview').textContent = labels().backupPreview.replace('{count}', Object.keys(imported.progress.results).length);
    confirmRestore({ opener: importButton, heading: labels().backupImport, closeLabel: labels().close });
  } catch (error) {
    status.textContent = labels()[({ game: 'backupGame', version: 'backupVersion' })[error.code] ?? 'backupError'];
  } finally { file.value = ''; }
});
recordResult(outcome(game.piles, game.variant));
save();
render();
GamesChestWelcome.mount({
  game: storageKey,
  destination: byId('settings').querySelector('.settings-body'),
  getTitle: language => (copy[language] ?? copy.en).welcome,
  getContent: language => copy[language].rules,
});

if (saved.match?.id !== game.id) showDeal();

// These classic scripts insert their panels before <main>, so start them after mountGamePage.
const { pwaInstall, pwaUpdate } = byId('game-entry').dataset;
for (const url of [pwaInstall, pwaUpdate]) {
  const script = document.createElement('script');
  script.src = url;
  if (url === pwaUpdate) script.dataset.versionUrl = 'version.json';
  document.head.append(script);
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    console.warn('Games Chest: could not register the service worker.');
  });
}

window.GamesChestCoins?.configure({
  sky:()=>themes().find(entry=>entry.id==='starry-sky'),
  saved:()=>JSON.parse(localStorage.getItem(storageKey+'.progress'))?.unlocked?.includes('starry-sky'),
  grant() {
    if (!progress.unlocked.includes('starry-sky')) {
      progress.unlocked.push('starry-sky');
      save();
    }
  },
  use:()=>changePreferences({theme:'starry-sky',contrast:false}),
  units:()=>labels().bases || labels().base
});
