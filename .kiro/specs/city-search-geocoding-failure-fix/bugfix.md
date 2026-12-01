# Bugfix Requirements Document

## Introduction

Every city search in the US Weather App fails. Users see an error instead of weather data, no matter which city they enter. The app's `geocode()` function in `app.js` does not call the Nominatim geocoder that the project steering and the us-weather-app spec require. It requests a US Census Bureau URL that is malformed and has no valid endpoint path. The browser blocks or the server rejects the request, so the app shows "Location lookup failed." (the code's message for a geocoding failure) and never reaches the National Weather Service API. Users describe this as "Unable to reach the geocoding service"; that string does not appear in the code, so the report paraphrases the on-screen message.

Evidence from the investigation:
- `app.js` `geocode()` builds `https://geocoding.geo.census.gov/geocoder/locations/invalid` + city + `&countrycodes=us&format=json&limit=1`. The path ends in `invalid`, the city is appended to the path, and there is no `?` to start a query string. `countrycodes` and `format=json` are Nominatim parameters, not Census parameters.
- The steering file requires Nominatim geocoding to avoid CORS errors. The us-weather-app requirements (Requirement 1) say the Census geocoder does not send CORS headers for browser requests.
- The code that reads the result (`place.lat`, `place.lon`, `place.display_name`, array response) matches the Nominatim response format, not the Census format. This confirms that the Nominatim URL was the intended request.
- `index.html` and `start.sh` are not involved. The server log shows `index.html` and `app.js` served successfully (200/304). The static server works, and no geocoding request goes through it.
- No API key is involved. Nominatim and the NWS API need none. A custom `Accept: application/geo+json` header is used only for NWS calls through `fetchJson`, and the geocoder call does not use it.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user submits any non-empty city name THEN the system requests a malformed Census Bureau URL (`.../geocoder/locations/invalid<city>&countrycodes=us&format=json&limit=1`) instead of a Nominatim search request
1.2 WHEN the geocoding request is made to the Census Bureau host from the browser THEN the system fails with a network or CORS error (or an HTTP error status), and the app displays "Location lookup failed."
1.3 WHEN the geocoding request fails THEN the system never queries the NWS API, so no current conditions or forecast are shown for any city
1.4 WHEN a user enters a valid US city name such as one that Nominatim could resolve THEN the system still reports a failure, so no city can be searched

### Expected Behavior (Correct)

2.1 WHEN a user submits any non-empty city name THEN the system SHALL send the city name, exactly as entered and URL-encoded, to the Nominatim search endpoint (`https://nominatim.openstreetmap.org/search`) with a valid query string that restricts results to the United States, requests JSON output, and limits results to one
2.2 WHEN the Nominatim request is made from the browser THEN the system SHALL receive a successful, CORS-readable response and SHALL NOT show "Location lookup failed." for a resolvable city
2.3 WHEN Nominatim returns at least one result THEN the system SHALL use the first result's latitude, longitude, and display name to query the NWS API and display current conditions and the 5-day forecast
2.4 WHEN a user enters a valid US city name THEN the system SHALL display the weather for that city

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the City_Input is empty or only whitespace THEN the system SHALL CONTINUE TO display "Please enter a city name." without sending any request
3.2 WHEN Nominatim returns no results for a city name THEN the system SHALL CONTINUE TO display "City not found in the United States."
3.3 WHEN the geocoding request genuinely fails (for example, no network) THEN the system SHALL CONTINUE TO display "Location lookup failed."
3.4 WHEN a location is outside NWS coverage or an NWS request for current conditions fails THEN the system SHALL CONTINUE TO display "Weather data is unavailable."
3.5 WHEN the forecast request fails after current conditions load THEN the system SHALL CONTINUE TO display current conditions followed by "Forecast is unavailable."
3.6 WHEN weather data loads THEN the system SHALL CONTINUE TO show the icon, theme, humidity, wind, forecast table, and the °F/°C toggle as it does now
3.7 WHEN the app is started with `start.sh` THEN the system SHALL CONTINUE TO serve the app at http://localhost:8080 using relative paths
3.8 THE system SHALL CONTINUE TO contain no hardcoded city names and no caching

## Bug Condition

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type SearchRequest (city name string entered by the user)
  OUTPUT: boolean

  // Every non-empty city search triggers the bug, because geocode() always
  // builds the same invalid Census URL regardless of the city.
  RETURN trim(X.city) ≠ ""
END FUNCTION
```

```pascal
// Property: Fix Checking - Geocoding Request Uses Nominatim
FOR ALL X WHERE isBugCondition(X) DO
  request ← geocodeRequestUrl'(X)
  ASSERT request.host = "nominatim.openstreetmap.org"
     AND request.path = "/search"
     AND request.query CONTAINS q = encodeURIComponent(X.city)
     AND request.query CONTAINS countrycodes = "us"
     AND request.query CONTAINS format = "json"
     AND request.query CONTAINS limit = "1"
  AND for a city that Nominatim resolves, result' has numeric lat, lon and a display_name
     AND the app proceeds to the NWS lookup
END FOR
```

```pascal
// Property: Preservation Checking
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT F(X) = F'(X)   // empty or whitespace input still shows "Please enter a city name."
END FOR
```

Counterexample: searching for any city (for example, a name typed as `Seattle`) in the unfixed app requests `https://geocoding.geo.census.gov/geocoder/locations/invalidSeattle&countrycodes=us&format=json&limit=1` and ends with "Location lookup failed."

Note on the preservation clauses 3.2 to 3.8: they apply to non-buggy paths inside a search (no results, NWS failures, UI behavior). They are verified by checking that the rest of `search()` is unchanged after the fix.
