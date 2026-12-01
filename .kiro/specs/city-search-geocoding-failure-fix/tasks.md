# Implementation Plan

- [~] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Geocoding Uses a Valid Nominatim Request
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: The bug is deterministic (every non-empty city triggers it), so scope the property to concrete cases: `Seattle`, `New York`, `Springfield, IL`
  - Keep the test basic per steering: a small Node script (not added to the project test infrastructure) that stubs `fetch` to record the requested URL, then calls `geocode(city)` from `app.js`
  - For each city where isBugCondition holds (`trim(city) != ""`), assert the recorded URL has host `nominatim.openstreetmap.org`, path `/search`, and query containing `q=encodeURIComponent(city)`, `countrycodes=us`, `format=json`, `limit=1`
  - Assert exactly one `?` appears before `countrycodes=us`
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct - it proves the bug exists)
  - Document counterexamples found (e.g., `geocode("Seattle")` requests `https://geocoding.geo.census.gov/geocoder/locations/invalidSeattle&countrycodes=us&format=json&limit=1`)
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [~] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Non-Geocoding Behavior Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe on UNFIXED code: whitespace-only input (isBugCondition false) shows "Please enter a city name." and sends no fetch request
  - Observe on UNFIXED code: a stubbed `[]` geocoding response makes `geocode()` return `null` and the app show "City not found in the United States."
  - Observe on UNFIXED code: a rejected or non-OK geocoding fetch shows "Location lookup failed."
  - Observe on UNFIXED code: a stubbed array response returns the first result with `lat`, `lon`, `display_name`
  - Write property-based checks over generated whitespace strings (spaces, tabs, empty): message is "Please enter a city name." and fetch call count is 0
  - Write checks that the response-handling behavior above is identical regardless of the request URL
  - Confirm `node --check app.js` passes
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [ ] 3. Fix for city search geocoding failure

  - [~] 3.1 Implement the fix
    - In `/awslabs/app.js`, function `geocode`, replace the URL with `"https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent(city) + "&countrycodes=us&format=json&limit=1"`
    - Keep the `response.ok` check, `response.json()` parsing, and `results.length > 0 ? results[0] : null` unchanged
    - Do not add the `Accept: application/geo+json` header to the geocoding call
    - Do not change `index.html`, `start.sh`, or any other function
    - _Bug_Condition: isBugCondition(input) where trim(input.city) != ""_
    - _Expected_Behavior: request host = nominatim.openstreetmap.org, path = /search, query has q, countrycodes=us, format=json, limit=1; first result's lat, lon, display_name feed the NWS lookup_
    - _Preservation: empty-input message, "City not found" message, failure messages, rendering, unit toggle, start.sh serving, no hardcoded cities, no caching_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [~] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Geocoding Uses a Valid Nominatim Request
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [~] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Non-Geocoding Behavior Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Confirm `node --check app.js` still passes and the diff touches only the URL line in `geocode()`
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [~] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
  - Manual check for the user at http://localhost:8080: search a known US city and confirm current conditions and forecast appear; search a nonsense name and confirm "City not found in the United States."
