# Design Document

## Overview

The US Weather App is a single-page app made of three files: `index.html`, `app.js`, and `start.sh`. The user types a US city name, the app geocodes it with Nominatim, then calls the National Weather Service (NWS) API for current conditions and a 5-day forecast. Results show in one panel with emoji weather icons.

Design choices, driven by the project steering and requirements:

- Plain HTML and JavaScript with `fetch`. No classes, no interfaces, no caching, no build step.
- Nominatim is used for geocoding because it sends CORS headers. The US Census geocoder does not, so browser calls to it would fail.
- The city name is passed to Nominatim exactly as typed. No city names appear in the source.
- All paths are relative (`app.js`, not `/app.js`) so the app works behind the IDE port proxy.
- `start.sh` runs `python3 -m http.server 8080` in the background. The development process never opens a browser. The user tests in their own browser.
- The only automated check is `node --check app.js`. Property-based testing does not apply (see Testing Strategy), so there is no Correctness Properties section.

### Research summary

- Nominatim search: `https://nominatim.openstreetmap.org/search?q=<city>&countrycodes=us&format=json&limit=1`. Returns an array of objects with `lat`, `lon` (strings) and `display_name`. It allows browser CORS requests. Its usage policy asks for light use, which fits a single search per click.
- NWS points: `https://api.weather.gov/points/{lat},{lon}` returns `properties.forecast` (forecast URL) and `properties.observationStations` (stations URL). It returns 404 outside NWS coverage.
- NWS stations: the `observationStations` URL returns `features[]`. `features[0].properties.stationIdentifier` is the nearest station.
- NWS latest observation: `https://api.weather.gov/stations/{id}/observations/latest` returns `properties.timestamp`, `textDescription`, `temperature.value` (Celsius), `relativeHumidity.value` (percent), and `windSpeed.value` (km/h). Any value may be null.
- NWS forecast: `properties.periods[]` has `name`, `isDaytime`, `temperature`, `temperatureUnit` (Fahrenheit), `windSpeed` (text such as "5 to 10 mph"), `windDirection`, `shortForecast`, and `startTime`.
- NWS asks for an identifying `User-Agent`, but browsers do not let scripts set it. The app sends only an `Accept` header and relies on api.weather.gov's CORS support.

Sources: [Nominatim search API](https://nominatim.org/release-docs/latest/api/Search/), [NWS API documentation](https://www.weather.gov/documentation/services-web-api). Content was rephrased for compliance with licensing restrictions.

## Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant P as index.html + app.js
    participant G as Nominatim
    participant N as api.weather.gov
    U->>P: Type city, click Search or press Enter
    P->>G: GET search?q=city&countrycodes=us
    G-->>P: lat, lon, display_name
    P->>N: GET points/lat,lon
    N-->>P: stations URL, forecast URL
    P->>N: GET stations URL
    N-->>P: first station id
    P->>N: GET stations/id/observations/latest
    N-->>P: Observation
    P->>U: Show current conditions and icon
    P->>N: GET forecast URL
    N-->>P: periods
    P->>U: Show 5-day Forecast_Table
```

Files in the workspace root (the app directory):

| File | Purpose |
|------|---------|
| `index.html` | Page markup: City_Input, Search_Button, Results_Panel, small inline CSS, `<script src="app.js">` |
| `app.js` | All logic as plain functions |
| `start.sh` | Starts the HTTP_Server on port 8080 in the background |

### Development process and Prototype Checkpoint

The development process builds the app in two stages with a user checkpoint between them (Requirements 4.4, 4.5):

1. **Prototype stage.** Build `index.html`, `start.sh`, and the city entry, geocoding, points, and current-weather code in `app.js`. Run `node --check app.js`. Run `start.sh` so the HTTP_Server serves port 8080 in the background.
2. **Prototype_Checkpoint.** The development process stops and asks the user to test the Weather_App in their own browser at the forwarded port 8080. It does not open a browser. It waits for feedback.
3. **Feedback.** The development process incorporates the user's feedback before continuing.
4. **Completion stage.** Add the Weather_Icon function and the Forecast_Table. Run `node --check app.js` again. Confirm the server is still running.

The prototype shows current conditions as text without an icon. Icons and the forecast table are built only after the checkpoint.

## Components and Interfaces

All code lives in `app.js` as top-level functions. No classes, no caching, and no stored state beyond the DOM.

| Function | Responsibility | Requirements |
|----------|----------------|--------------|
| `search()` | Click and Enter handler. Reads City_Input, shows the message for an empty value, shows the loading message, then calls the steps below inside one `try/catch`. | 1.2, 1.3, 2.7, 2.8 |
| `geocode(city)` | `fetch` Nominatim with `encodeURIComponent(city)` (the text as typed, URL-encoded only) and `countrycodes=us`. Returns the first result or `null`. Throws on network or HTTP failure. | 1.4, 1.5, 1.6, 1.7 |
| `getPoints(lat, lon)` | `fetch` `https://api.weather.gov/points/{lat},{lon}`. Returns the `properties` object. | 2.1 |
| `getObservation(stationsUrl)` | Fetch the station list, then the latest observation from the first station. Returns the observation `properties`. | 2.2 |
| `showCurrent(place, obs)` | Render place name, observation time, description, temperature in Fahrenheit, humidity, and wind in mph. Uses `"N/A"` for null values. After the checkpoint it also renders the icon. | 2.3, 2.4, 2.5 |
| `getForecast(forecastUrl)` | `fetch` the forecast URL. Returns `properties.periods`. | 3.1 |
| `showForecast(periods)` | Pick the first period of each of the next 5 days and render the Forecast_Table. | 3.2, 3.3, 3.5 |
| `iconFor(text)` | Map condition text to an emoji. | 2.4, 3.3 |
| `show(html)` | Set `resultsPanel.innerHTML`, which replaces earlier contents. Used for messages and results. | 2.8 |

Helper conversions are inline: Fahrenheit is `C * 9 / 5 + 32`, and mph is `km/h / 1.609`, both rounded. A small `val(x, suffix)` helper returns `"N/A"` when `x` is null or undefined.

### Control flow in `search()`

1. Read and trim the City_Input value. If empty, `show` "Please enter a city name." and return.
2. `show` "Loading...".
3. `geocode`. On `null`, show "City not found in the United States." On a thrown error, show "Location lookup failed."
4. `getPoints` and `getObservation`. On any failure (including 404 outside coverage), show "Weather data is unavailable."
5. `showCurrent`.
6. After the checkpoint: `getForecast` in its own `try/catch`. On failure, append "Forecast is unavailable." below the current conditions. On success, append the Forecast_Table.

The geocode errors and weather errors use separate `try/catch` blocks so that each failure shows its own message.

### Weather_Icon mapping

`iconFor(text)` lowercases the text and returns the first match in this order, because "thunderstorm with rain" must map to stormy before rainy:

| Category | Match words | Icon |
|----------|-------------|------|
| stormy | thunder, storm | ⛈️ |
| snowy | snow, sleet, flurr, ice | ❄️ |
| rainy | rain, shower, drizzle | 🌧️ |
| foggy | fog, mist, haze, smoke | 🌫️ |
| cloudy | cloud, overcast | ☁️ |
| sunny | sunny, clear, fair | ☀️ |
| default | anything else, or missing text | 🌡️ |

### Forecast day selection

Periods alternate day and night. The app iterates `periods`, tracks the date part of `startTime` (first 10 characters), and keeps the first period for each new date until 5 rows exist. Periods are not reordered or filtered by `isDaytime`, so an evening search starts with "Tonight" as day 1.

### Start_Script

`start.sh`:

```bash
#!/bin/bash
cd "$(dirname "$0")"
nohup python3 -m http.server 8080 > server.log 2>&1 &
echo "Weather app running at http://localhost:8080"
```

It serves the directory that contains the app files, runs the server in the background, and returns control to the terminal. The app is served at `http://localhost:8080`.

## Data Models

There are no stored models. These are the shapes the code reads.

```text
Geocoder result      { lat: "39.1", lon: "-94.5", display_name: "Kansas City, ..." }
Points properties    { forecast: <url>, observationStations: <url> }
Observation          { timestamp, textDescription,
                       temperature.value (C), relativeHumidity.value (%),
                       windSpeed.value (km/h) }
Forecast period      { name, startTime, temperature, temperatureUnit,
                       windSpeed ("5 mph"), windDirection ("NW"), shortForecast }
```

Display rows:

```text
Current:  icon, place name, observation time, description, temp F, humidity %, wind mph
Forecast: day name | icon | short forecast | temp F | wind speed + direction
```

## Error Handling

| Situation | Message in Results_Panel | Requirement |
|-----------|--------------------------|-------------|
| Empty or whitespace city | "Please enter a city name." | 1.3 |
| Geocoder returns an empty array | "City not found in the United States." | 1.6 |
| Geocoder request fails | "Location lookup failed." | 1.7 |
| NWS points returns 404, or any current-conditions request fails | "Weather data is unavailable." | 2.6 |
| Forecast request fails | "Forecast is unavailable." shown below current conditions | 3.4 |
| Null observation or forecast field | `"N/A"` in that field | 2.5, 3.5 |

`fetch` does not reject on HTTP error status, so each fetch helper checks `response.ok` and throws when it is false. A new search always replaces the panel contents.

## Testing Strategy

Property-based testing does not apply. The app is thin UI glue around external services (Nominatim and NWS), which the steering file excludes from PBT. The steering file also limits testing to `node --check`, so there is no test framework or unit test file.

- **Syntax check:** run `node --check app.js` after the prototype stage and again after the completion stage. It must pass without errors (Requirement 5.1).
- **Server check:** after running `start.sh`, confirm that `curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/` returns 200. This is a one-time smoke check, not a test suite.
- **Manual testing:** the user tests in their own browser at the forwarded port 8080. The first manual test happens at the Prototype_Checkpoint. The development process does not open a browser.

## Task plan guidance

The task list must have 6 or fewer top-level tasks. Suggested grouping:

1. Create `index.html` and `start.sh` (relative paths, inline CSS).
2. Write `app.js` for city entry, geocoding, points, and current weather text, with error messages and loading state.
3. Run `node --check app.js`, start the HTTP_Server on port 8080 in the background.
4. Prototype_Checkpoint: the development process asks the user to test in their own browser, then waits.
5. Incorporate the user's feedback.
6. Add `iconFor`, icons in current conditions, and the Forecast_Table. Run `node --check app.js` and confirm the server still responds.
