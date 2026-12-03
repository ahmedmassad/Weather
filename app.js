(() => {
  "use strict";

  // WeatherAPI key. Anything in front-end code is visible to visitors,
  // so restrict this key in the WeatherAPI dashboard or move the call to a server.
  const API_KEY = "6e9d6e25b3554ea2a1290441241307";
  const API_URL = "https://api.weatherapi.com/v1/forecast.json";
  const DEFAULT_CITY = "Cairo";
  const MIN_QUERY_LENGTH = 2;
  const SEARCH_DELAY_MS = 500;

  const $ = (id) => document.getElementById(id);
  const els = {
    form: $("search-form"),
    input: $("search"),
    locate: $("locate"),
    status: $("status"),
    weather: $("weather"),
    localTime: $("local-time"),
    city: $("city"),
    condition: $("condition"),
    icon: $("current-icon"),
    temp: $("current-temp"),
    humidity: $("humidity"),
    wind: $("wind"),
    rain: $("rain"),
    feels: $("feels"),
    forecast: $("forecast"),
  };

  let controller = null;
  let timer = null;
  let lastQuery = "";

  // ---------- helpers ----------

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const iconUrl = (url) => (url.startsWith("//") ? "https:" + url : url);
  const round = (n) => Math.round(n);

  // WeatherAPI dates are "YYYY-MM-DD". Parsing them as local dates avoids a
  // one-day shift in time zones west of UTC.
  const weekday = (dateStr) =>
    new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" });

  // ---------- status messages ----------

  function showStatus(text, isError = false) {
    els.status.textContent = text;
    els.status.classList.toggle("error", isError);
    els.status.hidden = false;
    els.weather.hidden = true;
  }

  function showWeather() {
    els.status.hidden = true;
    els.weather.hidden = false;
  }

  // ---------- data ----------

  async function fetchWeather(query, signal) {
    const url = `${API_URL}?key=${API_KEY}&q=${encodeURIComponent(query)}&days=3&aqi=no&alerts=no`;
    let res;
    try {
      res = await fetch(url, { signal });
    } catch (err) {
      if (err.name === "AbortError") throw err;
      // Browsers report blocked requests, CORS failures and offline states as "Failed to fetch".
      console.error("Weather request failed:", err);
      throw new Error("Couldn't reach the weather service. Check your connection and try again.");
    }
    const data = await res.json().catch(() => null);

    if (!res.ok || !data || data.error) {
      const message = data?.error?.message || "Could not load the weather. Please try again.";
      throw new Error(message);
    }
    return data;
  }

  // ---------- rendering ----------

  function renderCurrent(data) {
    const { location: loc, current: cur, forecast } = data;
    const today = forecast.forecastday[0];

    // Local time of the searched city, not the visitor's time zone.
    const local = new Date(loc.localtime.replace(" ", "T"));
    els.localTime.textContent =
      local.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) +
      " · " +
      local.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

    els.city.textContent = loc.country ? `${loc.name}, ${loc.country}` : loc.name;
    els.condition.textContent = cur.condition.text;

    els.icon.src = iconUrl(cur.condition.icon);
    els.icon.alt = cur.condition.text;
    els.temp.textContent = `${round(cur.temp_c)}°C`;

    els.humidity.textContent = `${cur.humidity}%`;
    els.wind.textContent = `${round(cur.wind_kph)} km/h ${cur.wind_dir}`;
    els.rain.textContent = `${today.day.daily_chance_of_rain}%`;
    els.feels.textContent = `${round(cur.feelslike_c)}°C`;
  }

  function forecastCard(day, label) {
    const card = el("article", "card card-forecast");
    card.append(
      el("p", "label", label),
      el("h3", "", weekday(day.date))
    );

    const img = el("img");
    img.src = iconUrl(day.day.condition.icon);
    img.alt = day.day.condition.text;
    img.width = 64;
    img.height = 64;

    const temps = el("div", "hi-lo");
    temps.append(
      el("span", "hi", `${round(day.day.maxtemp_c)}°`),
      el("span", "lo", `${round(day.day.mintemp_c)}°`)
    );

    card.append(
      img,
      temps,
      el("p", "cond", day.day.condition.text),
      el("p", "rain", `Rain ${day.day.daily_chance_of_rain}%`)
    );
    return card;
  }

  function renderForecast(data) {
    const days = data.forecast.forecastday.slice(1, 3);
    const labels = ["Tomorrow", "Day after"];
    els.forecast.replaceChildren(...days.map((day, i) => forecastCard(day, labels[i])));
  }

  function render(data) {
    renderCurrent(data);
    renderForecast(data);
    showWeather();
  }

  // ---------- search ----------

  function load(query) {
    if (!query) return;
    lastQuery = query;

    if (controller) controller.abort();
    controller = new AbortController();

    showStatus("Loading weather…");

    fetchWeather(query, controller.signal)
      .then(render)
      .catch((err) => {
        if (err.name === "AbortError") return; // a newer search replaced this one
        showStatus(err.message, true);
      });
  }

  function searchFromInput() {
    const query = els.input.value.trim();
    if (query.length < MIN_QUERY_LENGTH || query === lastQuery) return;
    load(query);
  }

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(timer);
    const query = els.input.value.trim();
    if (query) {
      lastQuery = "";
      load(query);
    }
  });

  els.input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(searchFromInput, SEARCH_DELAY_MS);
  });

  els.locate.addEventListener("click", () => {
    if (!navigator.geolocation) {
      showStatus("Your browser does not support location.", true);
      return;
    }
    showStatus("Getting your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        els.input.value = "";
        lastQuery = "";
        load(`${pos.coords.latitude},${pos.coords.longitude}`);
      },
      () => showStatus("Location access was denied or unavailable.", true),
      { timeout: 10000 }
    );
  });

  // ---------- start ----------

  load(DEFAULT_CITY);
})();
