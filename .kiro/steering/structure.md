# Project Structure

```
/awslabs
├── index.html   # Page markup, inline CSS, loads app.js
├── app.js       # All app logic: geocode, NWS fetches, rendering, icon/theme mapping
├── start.sh     # Starts python http.server on 8080 in the background
├── server.log   # HTTP server output (generated, don't edit)
└── .kiro/
    ├── steering/  # Steering rules (project-steering.md has the core project rules)
    └── specs/us-weather-app/  # requirements.md, design.md, tasks.md
```

- Flat layout. Keep the app in `index.html` and `app.js` unless there's a strong reason to split.
- Element ids used by JS: `resultsPanel`, `cityInput`, `searchButton`.
- Weather theme CSS classes on `<body>`: `clear`, `cloudy`, `rain`, `snow`, `storm`, `fog`.
- `app.js` has two similar keyword-to-emoji mappers (`theme` and `iconFor`). Keep them consistent when changing either.
