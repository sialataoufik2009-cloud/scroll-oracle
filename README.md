# scroll-oracle

Scroll Oracle is a free, local-only swipe quiz. It learns which jokes you like, then tells you how many days of your life your phone will take. You can also challenge a friend with a link or a generated image card.

## Run it

The site is a static app: open `index.html` through any static web server, or deploy the repository to GitHub Pages. There is no backend, account, analytics service, or external runtime dependency.

For a local server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`. Service workers require HTTPS in production; `localhost` and `127.0.0.1` are supported for local development.

## Offline mode

After the first successful visit over HTTPS (or localhost), `sw.js` caches the app shell. Subsequent visits and reloads work without a connection, including the quiz, languages, generated share cards, and challenge links. Taste, language, sound, and daily-oracle progress remain in this browser's local storage; nothing is uploaded.

The service worker uses network-first navigation while online and a cached `index.html` fallback while offline. Bump `CACHE_VERSION` in `sw.js` when changing the cached app shell so existing visitors receive the update. Offline mode is progressive enhancement: browsers without service-worker support continue to use the normal static site.

## Privacy

All calculations, graphics, sound, haptics, sharing, and storage happen on the device. The only network requests are for the static files needed to load or update the app. Challenge links contain the selected age, daily hours, mode, and persona; they do not contain answers or saved taste data.
