var panel = document.getElementById("resultsPanel");
var input = document.getElementById("cityInput");
var button = document.getElementById("searchButton");
var unitButton = document.getElementById("unitButton");

function show(html) {
  panel.innerHTML = html;
}
function showMsg(text) {
  document.body.className = "";
  show('<div class="msg">' + esc(text) + "</div>");
}
function theme(text) {
  var t = (text || "").toLowerCase();
  if (/thunder|storm/.test(t)) { return ["storm", "\u26C8\uFE0F"]; }
  if (/snow|sleet|ice|flurr/.test(t)) { return ["snow", "\u2744\uFE0F"]; }
  if (/rain|shower|drizzle/.test(t)) { return ["rain", "\uD83C\uDF27\uFE0F"]; }
  if (/fog|mist|haze|smoke/.test(t)) { return ["fog", "\uD83C\uDF2B\uFE0F"]; }
  if (/cloud|overcast/.test(t)) { return ["cloudy", "\u2601\uFE0F"]; }
  if (/clear|sunny|fair/.test(t)) { return ["clear", "\u2600\uFE0F"]; }
  return ["", "\uD83C\uDF21\uFE0F"];
}

function iconFor(text) {
  var t = (text || "").toLowerCase();
  if (/thunder|storm/.test(t)) { return "\u26C8\uFE0F"; }
  if (/snow|sleet|flurr|ice/.test(t)) { return "\u2744\uFE0F"; }
  if (/rain|shower|drizzle/.test(t)) { return "\uD83C\uDF27\uFE0F"; }
  if (/fog|mist|haze|smoke/.test(t)) { return "\uD83C\uDF2B\uFE0F"; }
  if (/cloud|overcast/.test(t)) { return "\u2601\uFE0F"; }
  if (/sunny|clear|fair/.test(t)) { return "\u2600\uFE0F"; }
  return "\uD83C\uDF21\uFE0F";
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

var unit = "F";
function tempText(f) {
  if (f === null || f === undefined || isNaN(f)) {
    return "N/A";
  }
  return unit === "F" ? Math.round(f) + "\u00B0F" : Math.round((f - 32) * 5 / 9) + "\u00B0C";
}
function tempSpan(f) {
  var attr = f === null || f === undefined ? "" : ' data-f="' + f + '"';
  return "<span class=\"t\"" + attr + ">" + tempText(f) + "</span>";
}
function refreshTemps() {
  var spans = document.querySelectorAll(".t[data-f]");
  for (var i = 0; i < spans.length; i++) {
    spans[i].textContent = tempText(parseFloat(spans[i].getAttribute("data-f")));
  }
  unitButton.textContent = unit === "F" ? "Switch to \u00B0C" : "Switch to \u00B0F";
}
function val(x, suffix) {
  if (x === null || x === undefined) {
    return "N/A";
  }
  return x + (suffix || "");
}

async function fetchJson(url) {
  var response = await fetch(url, { headers: { Accept: "application/geo+json" } });
  if (!response.ok) {
    throw new Error("HTTP " + response.status);
  }
  return response.json();
}

async function geocode(city) {
  var url = "https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent(city) +
    "&countrycodes=us&format=json&limit=1";
  var response = await fetch(url);
  if (!response.ok) {
    throw new Error("HTTP " + response.status);
  }
  var results = await response.json();
  return results.length > 0 ? results[0] : null;
}

async function getPoints(lat, lon) {
  var data = await fetchJson("https://api.weather.gov/points/" + lat + "," + lon);
  return data.properties;
}

async function getObservation(stationsUrl) {
  var stations = await fetchJson(stationsUrl);
  var id = stations.features[0].properties.stationIdentifier;
  var data = await fetchJson("https://api.weather.gov/stations/" + id + "/observations/latest");
  return data.properties;
}

function showCurrent(place, obs) {
  var c = obs.temperature ? obs.temperature.value : null;
  var h = obs.relativeHumidity ? obs.relativeHumidity.value : null;
  var w = obs.windSpeed ? obs.windSpeed.value : null;
  var temp = c === null || c === undefined ? null : c * 9 / 5 + 32;
  var hum = h === null || h === undefined ? null : Math.round(h);
  var wind = w === null || w === undefined ? null : Math.round(w / 1.609);
  var time = obs.timestamp ? new Date(obs.timestamp).toLocaleString() : null;
  var look = [theme(obs.textDescription)[0], iconFor(obs.textDescription)];
  document.body.className = look[0];
  show(
    '<div class="card"><h2>' + esc(place) + "</h2>" +
    '<p class="observed">Observed: ' + esc(val(time)) + "</p>" +
    '<div class="hero"><div class="icon">' + look[1] + "</div><div>" +
    '<div class="temp">' + tempSpan(temp) + "</div>" +
    '<p class="cond">' + esc(val(obs.textDescription || null)) + "</p></div></div>" +
    '<div class="stats">' +
    '<div class="stat"><span>Humidity</span><strong>' + val(hum, "%") + "</strong></div>" +
    '<div class="stat"><span>Wind</span><strong>' + val(wind, " mph") + "</strong></div>" +
    "</div></div>"
  );
}

async function getForecast(forecastUrl) {
  var data = await fetchJson(forecastUrl);
  return data.properties.periods;
}

function fTemp(p) {
  if (p.temperature === null || p.temperature === undefined) {
    return null;
  }
  return p.temperatureUnit === "C" ? p.temperature * 9 / 5 + 32 : p.temperature;
}
function showForecast(periods) {
  var rows = [];
  var seen = {};
  for (var i = 0; i < periods.length && rows.length < 5; i++) {
    var p = periods[i];
    var date = String(p.startTime || "").substring(0, 10);
    if (date === "" || seen[date]) {
      continue;
    }
    seen[date] = true;
    rows.push(p);
  }
  var html = '<table class="forecast"><thead><tr><th>Day</th><th></th><th>Forecast</th>' +
    "<th>Temp</th><th>Wind</th></tr></thead><tbody>";
  rows.forEach(function (p) {
    var date = String(p.startTime).substring(0, 10);
    var day = new Date(date + "T12:00:00").toLocaleDateString(undefined, { weekday: "long" });
    var wind = p.windSpeed ? p.windSpeed + (p.windDirection ? " " + p.windDirection : "") : null;
    html += "<tr><td>" + esc(day) + "</td><td>" + iconFor(p.shortForecast) + "</td><td>" +
      esc(val(p.shortForecast || null)) + "</td><td>" +
      tempSpan(fTemp(p)) + "</td><td>" +
      esc(val(wind)) + "</td></tr>";
  });
  html += "</tbody></table>";
  panel.insertAdjacentHTML("beforeend", html);
}

async function search() {
  var city = input.value.trim();
  if (city === "") {
    showMsg("Please enter a city name.");
    return;
  }
  showMsg("Loading...");

  var place;
  try {
    place = await geocode(city);
  } catch (e) {
    showMsg("Location lookup failed.");
    return;
  }
  if (place === null) {
    showMsg("City not found in the United States.");
    return;
  }

  var points;
  try {
    points = await getPoints(place.lat, place.lon);
    var obs = await getObservation(points.observationStations);
    showCurrent(place.display_name, obs);
  } catch (e) {
    showMsg("Weather data is unavailable.");
    return;
  }

  try {
    var periods = await getForecast(points.forecast);
    showForecast(periods);
  } catch (e) {
    panel.insertAdjacentHTML("beforeend", '<div class="msg">Forecast is unavailable.</div>');
  }
}

button.addEventListener("click", search);
unitButton.addEventListener("click", function () {
  unit = unit === "F" ? "C" : "F";
  refreshTemps();
});
input.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    search();
  }
});
