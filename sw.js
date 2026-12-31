const release = "1.17.0";
const revision = "70398cfe404b27d12b965d2a46b3725f0caad5331eb68b0bb5f7fafe4836ea17";
const files = [
  "UI-NOTICES.md",
  "apple-touch-icon.png",
  "credits.html",
  "engine.js",
  "favicon-16.png",
  "favicon-32.png",
  "favicon.svg",
  "game.css",
  "game.js",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable.png",
  "index.html",
  "logo.svg",
  "manifest-ar.webmanifest",
  "manifest-de.webmanifest",
  "manifest-en.webmanifest",
  "manifest-es.webmanifest",
  "manifest-fr.webmanifest",
  "manifest-hi.webmanifest",
  "manifest-it.webmanifest",
  "manifest-uk.webmanifest",
  "manifest-zh-Hans.webmanifest",
  "manifest.webmanifest",
  "maskable.svg",
  "migration.js",
  "progress.js",
  "session.js",
  "strings.js",
  "transfer.html",
  "vendor/games-chest-ui/andromeda-portrait.webp",
  "vendor/games-chest-ui/beach.webp",
  "vendor/games-chest-ui/card-backs.css",
  "vendor/games-chest-ui/card-motion.css",
  "vendor/games-chest-ui/card-motion.js",
  "vendor/games-chest-ui/card-pile.css",
  "vendor/games-chest-ui/card-pile.js",
  "vendor/games-chest-ui/card-stack.css",
  "vendor/games-chest-ui/card-stack.js",
  "vendor/games-chest-ui/chest-coin-obverse.png",
  "vendor/games-chest-ui/chest-coin-reverse.png",
  "vendor/games-chest-ui/chest-coin.svg",
  "vendor/games-chest-ui/chest-coins-game.js",
  "vendor/games-chest-ui/chest-coins-view.js",
  "vendor/games-chest-ui/chest-coins.css",
  "vendor/games-chest-ui/chest-coins.js",
  "vendor/games-chest-ui/classic-control-borders.css",
  "vendor/games-chest-ui/contrast-control.css",
  "vendor/games-chest-ui/copper-portrait.webp",
  "vendor/games-chest-ui/copper-table.webp",
  "vendor/games-chest-ui/court/jack-clubs.svg",
  "vendor/games-chest-ui/court/jack-diamonds.svg",
  "vendor/games-chest-ui/court/jack-hearts.svg",
  "vendor/games-chest-ui/court/jack-spades.svg",
  "vendor/games-chest-ui/court/king-clubs.svg",
  "vendor/games-chest-ui/court/king-diamonds.svg",
  "vendor/games-chest-ui/court/king-hearts.svg",
  "vendor/games-chest-ui/court/king-spades.svg",
  "vendor/games-chest-ui/court/queen-clubs.svg",
  "vendor/games-chest-ui/court/queen-diamonds.svg",
  "vendor/games-chest-ui/court/queen-hearts.svg",
  "vendor/games-chest-ui/court/queen-spades.svg",
  "vendor/games-chest-ui/credits-notices.js",
  "vendor/games-chest-ui/credits-page.css",
  "vendor/games-chest-ui/credits-page.js",
  "vendor/games-chest-ui/dialog-buttons.css",
  "vendor/games-chest-ui/dialog-window.css",
  "vendor/games-chest-ui/dialog-window.js",
  "vendor/games-chest-ui/game-clock.css",
  "vendor/games-chest-ui/game-clock.js",
  "vendor/games-chest-ui/game-header.css",
  "vendor/games-chest-ui/game-header.js",
  "vendor/games-chest-ui/game-install.js",
  "vendor/games-chest-ui/game-page.css",
  "vendor/games-chest-ui/game-page.js",
  "vendor/games-chest-ui/game-panel.css",
  "vendor/games-chest-ui/game-prompt.css",
  "vendor/games-chest-ui/game-toolbar.css",
  "vendor/games-chest-ui/game-toolbar.js",
  "vendor/games-chest-ui/game-update.css",
  "vendor/games-chest-ui/game-update.js",
  "vendor/games-chest-ui/games-chest-menu.css",
  "vendor/games-chest-ui/games-chest-menu.js",
  "vendor/games-chest-ui/games-chest/358-icon.png",
  "vendor/games-chest-ui/games-chest/358-v3.png",
  "vendor/games-chest-ui/games-chest/bisley-icon.png",
  "vendor/games-chest-ui/games-chest/bisley-v3.png",
  "vendor/games-chest-ui/games-chest/demon-icon.png",
  "vendor/games-chest-ui/games-chest/demon-v3.png",
  "vendor/games-chest-ui/games-chest/dice-poker-icon.svg",
  "vendor/games-chest-ui/games-chest/dice-poker-v3.png",
  "vendor/games-chest-ui/games-chest/domino-icon.png",
  "vendor/games-chest-ui/games-chest/domino-logo.svg",
  "vendor/games-chest-ui/games-chest/domino-v3.png",
  "vendor/games-chest-ui/games-chest/eight-aces-v3.png",
  "vendor/games-chest-ui/games-chest/eightaces-icon.png",
  "vendor/games-chest-ui/games-chest/farkle-icon-192.png",
  "vendor/games-chest-ui/games-chest/farkle-v3.png",
  "vendor/games-chest-ui/games-chest/fifteen-puzzle-koral.png",
  "vendor/games-chest-ui/games-chest/fifteen-puzzle-v3.png",
  "vendor/games-chest-ui/games-chest/flower-garden-icon.png",
  "vendor/games-chest-ui/games-chest/flower-garden-v3.png",
  "vendor/games-chest-ui/games-chest/fundament-v3.png",
  "vendor/games-chest-ui/games-chest/games.json",
  "vendor/games-chest-ui/games-chest/garibaldka-icon.png",
  "vendor/games-chest-ui/games-chest/garibaldka-v3.png",
  "vendor/games-chest-ui/games-chest/gomoku-icon.png",
  "vendor/games-chest-ui/games-chest/grand-solitaire-icon.png",
  "vendor/games-chest-ui/games-chest/grand-solitaire-v3.png",
  "vendor/games-chest-ui/games-chest/joker-solitaire-v3.png",
  "vendor/games-chest-ui/games-chest/kierki-icon.png",
  "vendor/games-chest-ui/games-chest/kierki-v3.png",
  "vendor/games-chest-ui/games-chest/king-albert-v3.png",
  "vendor/games-chest-ui/games-chest/klondike-icon.png",
  "vendor/games-chest-ui/games-chest/klondike-v3.png",
  "vendor/games-chest-ui/games-chest/metternich-v3.png",
  "vendor/games-chest-ui/games-chest/monte-carlo-icon.png",
  "vendor/games-chest-ui/games-chest/monte-carlo-v3.png",
  "vendor/games-chest-ui/games-chest/ninety-one-v3.png",
  "vendor/games-chest-ui/games-chest/pan-icon.png",
  "vendor/games-chest-ui/games-chest/pan-v3.png",
  "vendor/games-chest-ui/games-chest/peg-solitaire-icon.png",
  "vendor/games-chest-ui/games-chest/peg-solitaire-v3.png",
  "vendor/games-chest-ui/games-chest/piec-w-rzedzie-v3.png",
  "vendor/games-chest-ui/games-chest/sir-tommy-icon.png",
  "vendor/games-chest-ui/games-chest/sir-tommy-v3.png",
  "vendor/games-chest-ui/games-chest/sudoku-logo.svg",
  "vendor/games-chest-ui/games-chest/sudoku-v3.png",
  "vendor/games-chest-ui/games-chest/trojaczki-v3.png",
  "vendor/games-chest-ui/games-chest/trojlistki-v3.png",
  "vendor/games-chest-ui/games-chest/tysiac-icon.svg",
  "vendor/games-chest-ui/games-chest/tysiac-v3.png",
  "vendor/games-chest-ui/games-chest/wieczny-tulacz-v3.png",
  "vendor/games-chest-ui/garden.webp",
  "vendor/games-chest-ui/help-dialog.css",
  "vendor/games-chest-ui/help-dialog.js",
  "vendor/games-chest-ui/history-panel.css",
  "vendor/games-chest-ui/history-panel.js",
  "vendor/games-chest-ui/language-flags.png",
  "vendor/games-chest-ui/language-menu.js",
  "vendor/games-chest-ui/manifest.json",
  "vendor/games-chest-ui/new-game-button.css",
  "vendor/games-chest-ui/new-game-button.js",
  "vendor/games-chest-ui/new-game-dialog.css",
  "vendor/games-chest-ui/new-game-dialog.js",
  "vendor/games-chest-ui/orange-grove.webp",
  "vendor/games-chest-ui/playing-card.css",
  "vendor/games-chest-ui/playing-card.js",
  "vendor/games-chest-ui/progress-bar.css",
  "vendor/games-chest-ui/progress-bar.js",
  "vendor/games-chest-ui/progress-overview.css",
  "vendor/games-chest-ui/progress-overview.js",
  "vendor/games-chest-ui/progress-summary.css",
  "vendor/games-chest-ui/pwa-identity.js",
  "vendor/games-chest-ui/pwa-manifest.js",
  "vendor/games-chest-ui/save-transfer.html",
  "vendor/games-chest-ui/settings-gear.svg",
  "vendor/games-chest-ui/shared-footer.css",
  "vendor/games-chest-ui/shared-footer.js",
  "vendor/games-chest-ui/shared-game.css",
  "vendor/games-chest-ui/shared-palettes.css",
  "vendor/games-chest-ui/shared-preferences.js",
  "vendor/games-chest-ui/shared-progress-backup.js",
  "vendor/games-chest-ui/shared-settings.css",
  "vendor/games-chest-ui/shared-settings.js",
  "vendor/games-chest-ui/shared-theme-components.css",
  "vendor/games-chest-ui/shared-theme-gallery.css",
  "vendor/games-chest-ui/shared-theme-gallery.js",
  "vendor/games-chest-ui/shared-undo-redo.css",
  "vendor/games-chest-ui/shared-undo-redo.js",
  "vendor/games-chest-ui/shared-victory.css",
  "vendor/games-chest-ui/shared-victory.js",
  "vendor/games-chest-ui/shared-welcome.css",
  "vendor/games-chest-ui/shared-welcome.js",
  "vendor/games-chest-ui/solitaire-layout.css",
  "vendor/games-chest-ui/solitaire-layout.js",
  "vendor/games-chest-ui/solitaire-panel.css",
  "vendor/games-chest-ui/starry-sky.webp",
  "vendor/games-chest-ui/statistics-reset.js",
  "vendor/games-chest-ui/tropics.webp",
  "version.json"
];
const scope = self.registration.scope;
const prefix = 'bisley:' + scope + ':';
const cacheName = prefix + revision;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(new URL(file, scope), { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'game-update-activate') event.waitUntil(self.skipWaiting());
  if (event.data === 'game-update-version') event.ports[0]?.postMessage(release);
});

importScripts('./vendor/games-chest-ui/pwa-manifest.js');
const handleManifest = self.createGameManifestHandler(cacheName, files);

self.addEventListener('fetch', event => {
  if (handleManifest(event)) return;
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  if (url.pathname === new URL('version.json', scope).pathname && url.searchParams.has('check-update')) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = request.mode === 'navigate' && url.pathname === new URL(scope).pathname
      ? new URL('index.html', scope).href : request;
    return await cache.match(key, { ignoreSearch: true }) ?? fetch(request);
  })());
});
