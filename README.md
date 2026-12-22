# scroll-oracle

Scroll Oracle is a free, local-only personality quiz and a connected digital entertainment brand. It learns which jokes you like, then tells you how many days of your life your phone will take. You can also challenge a friend with a link or a generated image card.

## Run it

The project is a static site: open `index.html` through any static web server, or deploy the repository to GitHub Pages. There is no backend, account, analytics service, or external runtime dependency.

- `index.html` is the original Oracle Quiz. Keeping it at the deployment root preserves existing challenge links.
- `hub.html` is the central Scroll Oracle Hub, with shared navigation, four languages, and Arabic RTL support.
- `hub.css` and `hub.js` provide the Hub's visual system and shared language preference.

For a local server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/hub.html` for the Hub or `http://localhost:8000/` for the quiz. Service workers require HTTPS in production; `localhost` and `127.0.0.1` are supported for local development.

## Offline mode

After the first successful visit over HTTPS (or localhost), `sw.js` caches the quiz, Hub, and their local assets. Subsequent visits and reloads work without a connection, including the quiz, languages, generated share cards, challenge links, and Hub. Taste, language, sound, and daily-oracle progress remain in this browser's local storage; nothing is uploaded.

The service worker uses network-first navigation while online and a cached page or app-shell fallback while offline. Bump `CACHE_VERSION` in `sw.js` when changing the cached app shell so existing visitors receive the update. Offline mode is progressive enhancement: browsers without service-worker support continue to use the normal static site.

## Tests

The repository includes dependency-free Node calculation tests, carried forward from draft PR #2 after validating them against current `main`:

```sh
node --test
```

## Privacy

All calculations, graphics, sound, haptics, sharing, and storage happen on the device. The only network requests are for the static files needed to load or update the app. Challenge links contain the selected age, daily hours, mode, and persona; they do not contain answers or saved taste data.

Screen-time figures are entered by the user. Scroll Oracle does not read actual device screen-time statistics or request phone-blocking permissions.

## Planned experiences

Oracle Duels, Scroll Wrapped, Focus Quest, Oracle Studio, and Oracle Arcade are roadmap items, not yet implemented. The Hub labels them as planned instead of linking to empty pages.
