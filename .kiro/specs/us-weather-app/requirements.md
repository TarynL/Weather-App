# Requirements Document

## Introduction

The US Weather App is a single-page web application built with HTML and JavaScript. An end user enters a United States city name and the app displays the current weather conditions and a 5-day forecast table for that city, with a weather icon for each condition. City names are passed as typed by the user to a geocoding service. Weather data comes from the National Weather Service API (api.weather.gov). A Bash script serves the app on localhost:8080. Development is kept quick and simple: no caching, no classes, and a prototype checkpoint where the user tests the app in their own browser early.

Geocoding note: the project steering requires Nominatim geocoding to avoid CORS errors, because the US Census Bureau geocoder does not send CORS headers for browser requests. Nominatim is an OpenStreetMap service, not a government source. The National Weather Service remains the weather source.

## Glossary

- **Weather_App**: The browser-based HTML and JavaScript application that accepts a city name and displays current weather and a 5-day forecast.
- **City_Input**: The text field in which the end user types a city name.
- **Search_Button**: The control that submits the city name.
- **Results_Panel**: The area of the page that shows weather conditions, the forecast table, or error messages.
- **Geocoder**: The Nominatim geocoding service, queried with the city name restricted to the United States, returning latitude and longitude.
- **NWS_API**: The National Weather Service API at api.weather.gov.
- **Observation**: The latest current-conditions record returned by the NWS_API for the nearest observation station.
- **Forecast_Table**: An HTML table in the Results_Panel with one row per forecast day for 5 days, built from the NWS_API forecast data.
- **Weather_Icon**: A graphic symbol (for example an emoji) representing one of the categories sunny, rainy, cloudy, snowy, stormy, or foggy, chosen from a condition description text.
- **Start_Script**: The Bash script that starts the HTTP server for the Weather_App.
- **HTTP_Server**: The `python3 -m http.server 8080` process started by the Start_Script.
- **Prototype_Checkpoint**: The point in development, after city entry, geocoding, and current weather work, at which the HTTP_Server is started on port 8080 and the user is asked to test the Weather_App in their own browser.

## Requirements

### Requirement 1: Enter and Locate a City

**User Story:** As a user, I want to enter a US city name and have the app find its location, so that weather can be retrieved for the right place.

#### Acceptance Criteria

1. THE Weather_App SHALL display a City_Input and a Search_Button on page load.
2. WHEN the user activates the Search_Button or presses the Enter key while the City_Input has focus, THE Weather_App SHALL submit the City_Input value for lookup.
3. IF the City_Input value is empty or contains only whitespace, THEN THE Weather_App SHALL display a message in the Results_Panel asking the user to enter a city name.
4. WHEN a city name is submitted, THE Weather_App SHALL send the city name exactly as entered to the Geocoder with the search restricted to the United States.
5. WHEN the Geocoder returns at least one result, THE Weather_App SHALL use the latitude and longitude of the first result to query the NWS_API.
6. IF the Geocoder returns no results, THEN THE Weather_App SHALL display a message in the Results_Panel stating that the city was not found in the United States.
7. IF the request to the Geocoder fails, THEN THE Weather_App SHALL display an error message in the Results_Panel stating that the location lookup failed.
8. THE Weather_App SHALL contain no hardcoded city names in its source code.

### Requirement 2: Display Current Weather with an Icon

**User Story:** As a user, I want to see current weather conditions with an icon, so that I can tell at a glance what the weather is like now.

#### Acceptance Criteria

1. WHEN the Weather_App has a latitude and longitude, THE Weather_App SHALL request the NWS_API points endpoint for that location to find the nearest observation stations and the forecast URL.
2. WHEN the NWS_API returns an observation station list, THE Weather_App SHALL request the latest Observation from the first station.
3. WHEN an Observation is received, THE Weather_App SHALL display the matched place name, the observation time, the text description of conditions, the temperature in degrees Fahrenheit, the relative humidity as a percentage, and the wind speed in miles per hour in the Results_Panel.
4. WHEN an Observation is received, THE Weather_App SHALL display the Weather_Icon that matches the text description of conditions next to the current conditions.
5. IF an Observation field is null, THEN THE Weather_App SHALL display "N/A" for that field.
6. IF the location is outside NWS_API coverage or an NWS_API request for current conditions fails, THEN THE Weather_App SHALL display an error message in the Results_Panel stating that weather data is unavailable.
7. WHILE a lookup is in progress, THE Weather_App SHALL display a loading message in the Results_Panel.
8. WHEN a new lookup starts, THE Weather_App SHALL replace the previous contents of the Results_Panel.

### Requirement 3: Display a 5-Day Forecast Table

**User Story:** As a user, I want to see a 5-day forecast in a table with icons, so that I can plan ahead.

#### Acceptance Criteria

1. WHEN the NWS_API points response contains a forecast URL, THE Weather_App SHALL request the forecast data from that URL.
2. WHEN forecast data is received, THE Weather_App SHALL display a Forecast_Table in the Results_Panel with one row for each of the next 5 days, using the first forecast period of each day.
3. THE Forecast_Table SHALL show in each row the day name, the Weather_Icon matching the short forecast text, the short forecast text, the temperature in degrees Fahrenheit, and the wind speed and direction.
4. IF the forecast request fails, THEN THE Weather_App SHALL display a message below the current conditions stating that the forecast is unavailable.
5. IF a forecast field is missing, THEN THE Weather_App SHALL display "N/A" for that field in the Forecast_Table.

### Requirement 4: Start the App and Run the Prototype Checkpoint

**User Story:** As a developer, I want to start the app with one script and test a working prototype early, so that I can give feedback before more work is done.

#### Acceptance Criteria

1. WHEN the Start_Script is run, THE Start_Script SHALL start the HTTP_Server on port 8080 in the background, serving the directory that contains the Weather_App files, and return control to the terminal.
2. WHEN the HTTP_Server is running, THE HTTP_Server SHALL serve the Weather_App at http://localhost:8080.
3. THE Weather_App SHALL reference its scripts, styles, and links with relative paths.
4. WHEN city entry, geocoding, and current weather display work, THE development process SHALL start the HTTP_Server on port 8080 and ask the user to test the Weather_App in their own browser before the forecast table and icons are built.
5. WHEN the user reports Prototype_Checkpoint feedback, THE development process SHALL incorporate the feedback before continuing.

### Requirement 5: Validate JavaScript Syntax

**User Story:** As a developer, I want a basic validity check of the JavaScript, so that syntax errors are caught.

#### Acceptance Criteria

1. WHEN `node --check` is run on the Weather_App JavaScript file, THE JavaScript file SHALL pass without syntax errors.
