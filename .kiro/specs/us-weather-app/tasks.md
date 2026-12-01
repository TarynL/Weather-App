# Implementation Plan: US Weather App

## Overview

Build the app in two stages with a user checkpoint between them. The prototype stage covers city entry, Nominatim geocoding, and current weather as text. After the user tests in their own browser, the completion stage adds weather icons and the 5-day forecast table. The only automated check is `node --check app.js`. Use plain functions only: no classes, no interfaces, no caching, no hardcoded city names, and relative paths everywhere. Never open a browser.

## Tasks

- [x] 1. Create `index.html` and `start.sh`
  - `index.html`: City_Input, Search_Button, Results_Panel, small inline CSS, and `<script src="app.js">` (relative path)
  - `start.sh`: `cd "$(dirname "$0")"`, then `nohup python3 -m http.server 8080 > server.log 2>&1 &`, then echo the URL. Make it executable with `chmod +x`.
  - _Requirements: 1.1, 4.1, 4.2, 4.3_

- [x] 2. Write `app.js` for the prototype (city entry, geocoding, current weather as text)
  - `show(html)`, `val(x, suffix)` (returns "N/A" for null), and `search()` wired to the Search_Button click and the Enter key
  - `search()`: trim the input, show "Please enter a city name." if empty, otherwise show "Loading..."
  - `geocode(city)`: fetch Nominatim with `encodeURIComponent(city)`, `countrycodes=us`, `format=json`, `limit=1`. Check `response.ok`. Return the first result or `null`. Show "City not found in the United States." for `null` and "Location lookup failed." on error.
  - `getPoints(lat, lon)` and `getObservation(stationsUrl)`: fetch the NWS points endpoint, the first station, and its latest observation. Check `response.ok`. Show "Weather data is unavailable." on any failure.
  - `showCurrent(place, obs)`: show the place name, observation time, description, temperature in °F, humidity %, and wind in mph, with "N/A" for null values. Do not add the icon yet.
  - Do not hardcode any city names.
  - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 2.5, 2.6, 2.7, 2.8_

- [x] 3. Validate the prototype and start the server
  - Run `node --check app.js` and fix any syntax errors
  - Run `./start.sh` so the server runs in the background on port 8080
  - Confirm `curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/` returns 200
  - _Requirements: 4.1, 4.2, 5.1_

- [x] 4. Prototype checkpoint: ask the user to test in their browser
  - Tell the user the app is running on port 8080 and ask them to test it in their own browser at the forwarded port 8080 (try a city, an empty search, and a nonsense name). Do not open a browser.
  - Use the user_input tool to ask for feedback, then stop and wait for the reply before building the forecast table and icons
  - _Requirements: 4.4_

- [x] 5. Incorporate the user's prototype feedback
  - Apply the changes the user requested in `index.html` and `app.js`
  - Run `node --check app.js` again
  - If the user reported no issues, make no changes
  - _Requirements: 4.5, 5.1_

- [x] 6. Add weather icons and the 5-day forecast table
  - `iconFor(text)`: lowercase the text and return the first match in this order: stormy ⛈️ (thunder, storm), snowy ❄️ (snow, sleet, flurr, ice), rainy 🌧️ (rain, shower, drizzle), foggy 🌫️ (fog, mist, haze, smoke), cloudy ☁️ (cloud, overcast), sunny ☀️ (sunny, clear, fair), default 🌡️
  - Show the icon next to the current conditions in `showCurrent`
  - `getForecast(forecastUrl)`: fetch the forecast URL, check `response.ok`, return `properties.periods`. Call it from `search()` in its own `try/catch`. On failure, append "Forecast is unavailable." below the current conditions.
  - `showForecast(periods)`: keep the first period for each new date (first 10 characters of `startTime`) until 5 rows exist. Render a table with columns day name, icon, short forecast, temperature in °F, and wind speed plus direction, with "N/A" for missing fields.
  - Run `node --check app.js` and confirm the server on port 8080 still responds with 200
  - _Requirements: 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 5.1_

## Notes

- Per the project steering, there are no test files. `node --check app.js` is the only automated check.
- Task 4 is a hard stop: do not start task 6 until the user has replied.
- Run the server in the background with `start.sh`, and do not open a browser.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] }
  ]
}
```
