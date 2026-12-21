const current = 'https://bisley.games-chest.com';
const previous = 'https://games-chest.com';

// Keep the original PWA usable offline, and allow explicit access to the old save.
async function redirectIfAvailable() {
  const query = new URLSearchParams(location.search);
  if (query.get('local') === '1') return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(current + '/version.json', { cache: 'no-store', signal: controller.signal });
    if (!response.ok || !(await response.json()).version) return;
    const destination = new URL(current);
    if (query.has('gc-recent')) destination.searchParams.set('gc-recent', query.get('gc-recent'));
    location.replace(destination);
  } catch { /* Keep playing here if the new site is unavailable. */ }
  finally { clearTimeout(timeout); }
}

// Copy the old game's local save on the first visit to the new origin.
export async function migrateSave() {
  if (!navigator.onLine) return;
  if (location.origin === previous) return redirectIfAvailable();
  if (location.origin !== current) return;
  const keys = ['bisley', 'bisley.progress', 'games-chest-bisley-hide-welcome', 'games-chest-landscape-controls'];
  try {
    if (keys.slice(0, 2).some(key => localStorage.getItem(key) !== null)) return;
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.src = previous + '/bisley/transfer.html';
    const data = await new Promise(resolve => {
      function finish(value) {
        clearTimeout(timeout);
        window.removeEventListener('message', receive);
        frame.remove();
        resolve(value);
      }
      function receive(event) {
        if (event.origin === previous && event.source === frame.contentWindow) finish(event.data);
      }
      const timeout = setTimeout(() => finish(null), 3000);
      window.addEventListener('message', receive);
      frame.onerror = () => finish(null);
      document.body.append(frame);
    });
    if (!data || keys.slice(0, 2).some(key => localStorage.getItem(key) !== null)) return;
    const entries = keys.filter(key => typeof data[key] === 'string' && localStorage.getItem(key) === null);
    for (const key of keys.slice(0, 2)) if (entries.includes(key)) JSON.parse(data[key]);
    for (const key of entries) localStorage.setItem(key, data[key]);
  } catch { /* The original save remains available on the previous host. */ }
}
