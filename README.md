# Weather

A small weather app that shows the current conditions and the next two days' forecast for any city, with search and a "use my location" button.

## Run it

Open `index.html` in a browser, or serve the folder with any static server.

## Files

- `index.html`: home page (search, current weather, forecast)
- `contact.html`: contact page
- `app.js`: fetches data from WeatherAPI and renders it
- `style.css`: all styles
- `banner.jpg`, `logo.png`: images

## Notes

- Weather data comes from [WeatherAPI.com](https://www.weatherapi.com/). The API key is in `app.js`, so anyone can see it. Restrict it in your WeatherAPI dashboard, or move the request to a server.
- The contact form in `contact.html` has no backend yet. Connect it to a form service before publishing.
