---
inclusion: always
---

- Keep the design simple.
- The goal is to complete the project in 20 minutes.
- Use HTML and JavaScript to build the app.
- Do not implement caching or classes or interfaces.
- Limit the unit test code to only basic testing. If `node --check` passes, the JavaScript is valid. No further test infrastructure is needed for this project.
- Do not hardcode or store city names in the web app code. Instead pass city names entered by the web app UI end user directly to the National Weather Service API.
- Avoid CORS errors by using Nominatim geocoding.
- Use relative paths (for example, `app.js`, not `/app.js`) for all scripts, styles, and links so the app works behind the IDE port proxy.
- The development environment is Amazon Linux with a Bash shell. If you face path issues trying to start the web app, create a Bash script to start the web app.
- Run the app on localhost:8080 using a Bash script that starts a local HTTP server with `python3 -m http.server 8080`. Run the server in the background so the terminal is not blocked.
- Do not try to open a web browser. The user tests the app in their own browser at the forwarded port 8080.
