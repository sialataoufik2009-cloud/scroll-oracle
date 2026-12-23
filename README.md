# scroll-oracle

Scroll Oracle is a free, local-first personality quiz and a connected digital entertainment brand. It learns which jokes you like, then tells you how many days of your life your phone will take. You can challenge a friend with the original result link or a generated image card, or play the asynchronous Oracle Duels experience.

## Experiences

- `index.html` is the original Oracle Quiz. Its deployment-root URL and legacy `#c=age-hours-mode-persona` challenge links are preserved.
- `hub.html` is the central Scroll Oracle Hub, with shared navigation, four languages, Arabic RTL, and clear available/planned states.
- `duels.html` is the Oracle Duels game. The Hub and the quiz result both link to it with relative URLs.
- `oracle-library.js` is the shared question, voice-colour, and persona library used by the quiz and Duels.

The other Hub experiences—Scroll Wrapped, Focus Quest, Oracle Studio, and Oracle Arcade—remain planned. No empty pages or simulated features are provided for them.

## Run it

The project is a static site: open it through any static web server, or deploy the repository to GitHub Pages. There is no application backend, account, analytics service, paid API, or external runtime dependency.

For a local server:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/hub.html` for the Hub, `http://localhost:8000/` for the quiz, or `http://localhost:8000/duels.html` for Duels. Service workers require HTTPS in production; `localhost` and `127.0.0.1` are supported for local development. All links use relative paths so the same files work below GitHub Pages' `/scroll-oracle/` prefix.

## Oracle Duels

### Asynchronous flow—not live multiplayer

1. **Player One** chooses a nickname, avatar, and Oracle mode, then completes five rounds on their device.
2. The game creates a unique invitation containing Player One's completed scores. Player One copies the link, uses native Web Share, or opens it in WhatsApp.
3. **Player Two** opens the link directly, without registering, sees the inviter's nickname/personality/challenge information and score, accepts, and plays the identical five seeded scenarios in the identical order.
4. The comparison is calculated locally on Player Two's device. Player Two can share the result back to Player One, copy it, or generate a shareable result card.
5. Either player can open a shared result later. There is no live socket, account, mandatory synchronization, or claim of real-time multiplayer.

A rematch follows the same asynchronous protocol. The player starting it becomes Player One for that rematch, completes fresh rounds, and sends a fresh invitation to the same friend. **Rematch** keeps the original seed; **New challenge** generates a different seed. **Replay same rounds** on the invitation-ready screen replays the host's rounds before creating another invitation. **Challenge another friend** returns to a fresh setup.

### Five-round scoring

- A random seed is created for a new challenge (using Web Crypto when available). The seed deterministically shuffles eight existing Oracle scenarios and selects five, so both players receive the same scenarios and order.
- Each round has a deterministic Oracle target. An exact answer earns **3 points**, a circularly adjacent answer earns **1 point**, and an opposite answer earns **0 points**.
- All five rounds are played. Round wins decide the duel first; if round wins are tied, total points break the tie; if both are equal, the result is a draw.
- There is no stopwatch, speed bonus, screen-time estimate, or competitive use of actual phone statistics. Answers and scores are not timed.
- The result shows both nicknames, personalities/modes, each round's points, totals, round wins, winner or draw, and a playful result message.

### What links contain

Invitation and result links use URL-safe base64url payloads with a checksum and strict version/range validation. An invitation contains only the seed, nickname, avatar/persona ID, mode ID, and five round scores. A result additionally contains both players' public duel details, their five scores, and the intended result recipient role. **Raw answer selections, saved quiz answers, screen-time estimates, and taste-history data are not included.**

The checksum helps detect accidental or simple manipulation; it is not cryptographic authentication. Anyone who receives a link can view its public duel details. Invitations do not expire in this version. Malformed, unsupported, or manipulated links show a clear invalid-link screen instead of being trusted.

Sharing uses the browser's native Web Share when available, copy fallback, and an explicit WhatsApp link (`wa.me`) that opens only when the user chooses it. Result cards are rendered locally on a canvas and can be shared as an image when the browser supports file sharing.

### Local progress and reset

Language, unfinished duel state, and a small local duel history are stored in this browser's local storage. The Duels page includes **Reset local duel history**, which also clears the saved unfinished duel after confirmation. No history is uploaded.

## Offline mode

After the first successful visit over HTTPS (or localhost), `sw.js` caches the quiz, Hub, Duels, shared library, game engine, translations, and local styles/scripts. Subsequent visits and reloads work without a connection, including languages, generated share cards, challenge links, and the Duels app shell. Offline mode is progressive enhancement; browsers without service-worker support continue to use the normal static site.

The service worker uses network-first navigation while online and a cached page or app-shell fallback while offline. It uses cache-first local assets. The cache version is `scroll-oracle-shell-v4`; bump it when changing the cached shell so existing visitors receive the update.

## Tests

The repository includes dependency-free Node tests, including the reviewed calculation tests carried forward from draft PR #2:

```sh
node --test
```

The Duels tests cover deterministic seeds, identical rounds, 3/1/0 scoring, winners/draws/tie-breaks, Unicode payloads, invalid/tampered links, and score validation. Browser review used separate Playwright browser contexts for creation, invitation opening, acceptance, identical prompts, scoring, draws, winners, rematches, new challenges, result sharing/cards, invalid links, mobile/desktop layouts, all four languages, Arabic RTL, offline reloads, and legacy `#c=` links. The original quiz sharing/language/result suites and Hub/deployment checks are also run against the final files.

Final verification results:

- `node --test`: **9/9 passed**.
- Two-context Duels audit: **52/52 passed**.
- Cross-language Duels axe/layout audit: **105/105 passed**, with zero browser errors.
- Original quiz suite: **73/73 passed**; all four localized quiz flows completed without browser errors or layout overflow.
- Quiz axe checks: **0 violations**; Hub checks: **21/21**, **26/26**, and **16/16 passed**.
- GitHub Pages subpath checks: **7/7 passed**; full offline quiz checks: **12/12 passed**.
- `html-validate`, JavaScript syntax checks, and `git diff --check`: clean.

The older landscape `p3.mjs` sweep is not claimed as a clean gate: its previously observed `NOT REACHED` notes for hours cards at 667×375 and 568×320 remain a legacy review limitation, not a Duels regression.

## Screenshots

Review captures are included in `docs/screenshots/` and use the canonical `/scroll-oracle/` URL style:

- [Hub — desktop English](docs/screenshots/hub-desktop-en.png)
- [Oracle Duels — desktop setup](docs/screenshots/duels-setup-desktop-en.png)
- [Oracle Duels — mobile result](docs/screenshots/duels-result-mobile-en.png)
- [Oracle Duels — result-card dialog](docs/screenshots/duels-result-card-desktop-en.png)
- [Oracle Duels — mobile Arabic RTL](docs/screenshots/duels-setup-mobile-ar.png)

## Privacy

All quiz calculations, graphics, sound, haptics, sharing, and storage happen on the device. The only application network requests are for static files needed to load or update the app; choosing WhatsApp or native sharing intentionally opens the selected sharing destination.

Screen-time figures in the original quiz are entered by the user. Scroll Oracle does not read actual device screen-time statistics or request phone-blocking permissions. Duels do not use screen-time estimates as a competitive score or shame phone habits.

## Future architecture

A backend or real-time rooms are **not implemented**. If that is requested later, it needs a separate design, privacy review, and approval; any free hosting option would need to be proposed and approved separately. The current static GitHub Pages architecture remains the default.
