# City Search Geocoding Failure Bugfix Design

## Overview

Every city search in the US Weather App fails with "Location lookup failed." The `geocode()` function in `app.js` requests a malformed US Census Bureau URL (`https://geocoding.geo.census.gov/geocoder/locations/invalid<city>&countrycodes=us&format=json&limit=1`) instead of the Nominatim search endpoint required by the project steering. The request fails, so the NWS API is never queried.

The fix is minimal: change only the URL that `geocode()` builds so it targets `https://nominatim.openstreetmap.org/search` with a valid query string (`q`, `countrycodes=us`, `format=json`, `limit=1`). The code that reads the response (array result, `lat`, `lon`, `display_name`) already matches the Nominatim format and stays unchanged. No other code is touched.

## Glossary

- **Bug_Condition (C)**: A search with a non-empty (after trim) city name. Every such search triggers the bug because `geocode()` always builds the same invalid URL.
- **Property (P)**: The geocoding request goes to the Nominatim search endpoint with a valid query string, and the app proceeds to the NWS lookup for resolvable cities.
- **Preservation**: Behavior outside the geocoding URL that must not change: empty input handling, "City not found" message, error messages, NWS lookups, rendering, unit toggle, `start.sh` serving.
- **geocode(city)**: The function in `/awslabs/app.js` that requests coordinates for a city and returns the first result or `null`.
- **search()**: The function in `/awslabs/app.js` that validates input, calls `geocode()`, then queries NWS and renders results.
- **Nominatim**: The OpenStreetMap geocoder at `https://nominatim.openstreetmap.org/search`. It supports browser (CORS) requests and needs no API key.

## Bug Details

### Bug Condition

The bug manifests whenever a user submits a non-empty city name. `geocode()` builds a URL with host `geocoding.geo.census.gov`, path `/geocoder/locations/invalid<city>`, and no `?` to start a query string. `countrycodes` and `format=json` are Nominatim parameters, not Census parameters. The request fails (network/CORS error or HTTP error), and `search()` shows "Location lookup failed."

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type SearchRequest (city name string entered by the user)
  OUTPUT: boolean

  RETURN trim(input.city) != ""
END FUNCTION
```

### Examples

- Input `Seattle`: actual request is `https://geocoding.geo.census.gov/geocoder/locations/invalidSeattle&countrycodes=us&format=json&limit=1`, which fails and shows "Location lookup failed." Expected: request `https://nominatim.openstreetmap.org/search?q=Seattle&countrycodes=us&format=json&limit=1`, then weather for Seattle.
- Input `New York`: actual request fails the same way. Expected: `q=New%20York` in a valid Nominatim query, then weather for New York.
- Input `Springfield, IL`: the city text is URL-encoded (comma and space) and sent as `q`. Expected: first Nominatim result is used.
- Edge case, input `   ` (whitespace): not a bug condition. `search()` shows "Please enter a city name." and sends no request. This stays the same.
- Edge case, input `Xyzzyville`: Nominatim returns `[]`, so `geocode()` returns `null` and the app shows "City not found in the United States." (unchanged).

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Empty or whitespace input shows "Please enter a city name." with no request sent.
- An empty Nominatim result shows "City not found in the United States."
- A genuine geocoding failure (no network, non-OK HTTP status) shows "Location lookup failed."
- NWS failures show "Weather data is unavailable."; a forecast failure shows current conditions then "Forecast is unavailable."
- Icons, themes, humidity, wind, forecast table, and the °F/°C toggle render as before.
- `start.sh` continues to serve the app at http://localhost:8080 with relative paths.
- No hardcoded city names and no caching.

**Scope:**
All inputs where the bug condition does NOT hold (empty or whitespace input) are unaffected. Within a search, everything after the geocoding URL (response parsing, NWS calls, rendering) is unaffected.

## Hypothesized Root Cause

The cause is confirmed by reading `app.js`, not only hypothesized:

1. **Wrong geocoder URL**: `geocode()` points at a Census Bureau URL that has an `invalid` path segment. The Census geocoder does not send CORS headers for browser requests, and the project steering requires Nominatim.
2. **Malformed URL structure**: The city is concatenated onto the path and no `?` precedes `&countrycodes=...`, so even a correct host would not receive a valid query.
3. **Mismatched parameters**: `countrycodes` and `format=json` belong to Nominatim, which shows the Nominatim URL was the intent and the host/path was replaced incorrectly.
4. **Not a cause (ruled out)**: `index.html`, `start.sh`, the static server (log shows 200/304), API keys (none needed), and the `Accept: application/geo+json` header (used only by `fetchJson` for NWS, not by `geocode()`).

## Correctness Properties

Property 1: Bug Condition - Geocoding Uses a Valid Nominatim Request

_For any_ input where the bug condition holds (isBugCondition returns true), the fixed `geocode()` SHALL request `https://nominatim.openstreetmap.org/search` with a valid query string containing `q=encodeURIComponent(city)`, `countrycodes=us`, `format=json`, and `limit=1`, and for a city Nominatim resolves SHALL return the first result with `lat`, `lon`, and `display_name`, so that `search()` proceeds to the NWS lookup and displays current conditions and the forecast.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Preservation - Non-Geocoding Behavior Unchanged

_For any_ input where the bug condition does NOT hold (isBugCondition returns false), and for all code paths in `search()` other than the geocoding URL, the fixed code SHALL produce the same result as the original code, preserving the empty-input message, the "City not found" message, the failure messages, rendering, the unit toggle, and the `start.sh` serving behavior.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File**: `/awslabs/app.js`

**Function**: `geocode`

**Specific Changes**:
1. **Replace the base URL**: Use `https://nominatim.openstreetmap.org/search` instead of the Census URL.
2. **Start a valid query string**: Build `?q=` + `encodeURIComponent(city)` followed by `&countrycodes=us&format=json&limit=1`.
3. **Leave the rest unchanged**: Keep the `response.ok` check, `response.json()` parsing, and `results.length > 0 ? results[0] : null`. Do not add the `Accept: application/geo+json` header to this call.
4. **No other files change**: `index.html`, `start.sh`, and all other functions in `app.js` stay as they are.

Resulting URL construction:
```
var url = "https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent(city) +
  "&countrycodes=us&format=json&limit=1";
```

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior. The steering file limits test effort to basic checks: `node --check app.js` must pass, and no test infrastructure is added.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm the root cause analysis.

**Test Plan**: Stub `fetch` to record the requested URL, call `geocode("Seattle")` on the UNFIXED code, and assert the URL targets Nominatim with a valid query string.

**Test Cases**:
1. **Seattle URL Test**: Assert the recorded URL starts with `https://nominatim.openstreetmap.org/search?q=Seattle` (will fail on unfixed code)
2. **Encoding Test**: Call `geocode("New York")` and assert `q=New%20York` (will fail on unfixed code)
3. **Query String Test**: Assert the URL contains exactly one `?` before `countrycodes=us` (will fail on unfixed code)
4. **Manual Browser Check**: Search any city in the browser and observe "Location lookup failed." (fails on unfixed code)

**Expected Counterexamples**:
- The recorded URL is `https://geocoding.geo.census.gov/geocoder/locations/invalidSeattle&countrycodes=us&format=json&limit=1`.
- Cause: wrong host and path, and no `?` before the parameters.

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  request := geocodeRequestUrl_fixed(input)
  ASSERT request.host = "nominatim.openstreetmap.org"
     AND request.path = "/search"
     AND request.query.q = input.city
     AND request.query.countrycodes = "us"
     AND request.query.format = "json"
     AND request.query.limit = "1"
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalSearch(input) = fixedSearch(input)
END FOR
```

**Testing Approach**: Because the fix changes one string expression, preservation is checked by confirming the diff touches only the URL line in `geocode()`. Property-based testing is not worth adding for this change given the steering's basic-testing limit.

**Test Plan**: Observe on UNFIXED code that whitespace input shows "Please enter a city name." with no fetch, then verify the same after the fix.

**Test Cases**:
1. **Empty Input Preservation**: Whitespace input shows "Please enter a city name." and sends no request.
2. **No Results Preservation**: A stubbed `[]` response shows "City not found in the United States."
3. **Failure Preservation**: A rejected or non-OK geocoding fetch shows "Location lookup failed."

### Unit Tests

- `node --check app.js` passes after the change.
- Stubbed `fetch` confirms the geocoding URL for `Seattle` and `New York`.
- Stubbed responses confirm `geocode()` returns the first result or `null`.

### Property-Based Tests

- Not planned. A basic check that `decodeURIComponent` of the `q` parameter equals the typed city, for several sample names, is sufficient.

### Integration Tests

- In a browser at http://localhost:8080, search a known US city and confirm current conditions and the 5-day forecast appear.
- Search a nonsense name and confirm "City not found in the United States."
- Toggle °F/°C after a successful search and confirm temperatures update.
