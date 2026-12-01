# Tech Stack

- Plain HTML + vanilla JavaScript in the browser. No framework, no bundler, no npm dependencies, no build step.
- Styles are inline in `index.html` (`<style>`), using CSS variables for the background themes.
- JS style in `app.js`: `var`, `function` declarations, `async/await` with `fetch`. No classes, interfaces or caching.
- Escape all API-derived text with `esc()` before inserting it into `innerHTML`.
- External APIs: `nominatim.openstreetmap.org/search` (geocoding, avoids CORS issues) and `api.weather.gov` (`/points`, stations, `/observations/latest`, forecast). City names come from user input only and are never hardcoded.
- Use relative paths (`app.js`, not `/app.js`) so the app works behind the IDE port proxy.

## Commands

- Start the server (background, port 8080): `./start.sh` (runs `python3 -m http.server 8080`, logs to `server.log`).
- Validate JS: `node --check app.js`. This is the only testing required. Don't add test infrastructure.
- Don't open a browser. The user tests at the forwarded port 8080.

## Environment

Amazon Linux, Bash. Also follow `project-steering.md` in this folder.
