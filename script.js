console.log("script.js подключен");

// ===== Настройки =====
// DEMO = true — запасной режим без интернета: ответы из папки demo
const DEMO = false;
const API = "https://api.open-meteo.com/v1/forecast";

// ===== Данные: города Казахстана — готовы =====
// slug — короткое имя для адреса: #/city/almaty
const CITIES = [
  { slug: "almaty", name: "Алматы", lat: 43.25, lon: 76.92 },
  { slug: "astana", name: "Астана", lat: 51.17, lon: 71.43 },
  { slug: "shymkent", name: "Шымкент", lat: 42.32, lon: 69.59 },
  { slug: "karaganda", name: "Караганда", lat: 49.8, lon: 73.1 },
  { slug: "aktobe", name: "Актобе", lat: 50.28, lon: 57.17 },
  { slug: "aktau", name: "Актау", lat: 43.65, lon: 51.17 },
  { slug: "oskemen", name: "Усть-Каменогорск", lat: 49.95, lon: 82.61 },
  { slug: "turkestan", name: "Туркестан", lat: 43.3, lon: 68.25 },
];

// ===== Коды погоды WMO → описание и значок — готово =====
const WEATHER = {
  0: ["Ясно", "☀️"],
  1: ["Почти ясно", "🌤️"],
  2: ["Переменная облачность", "⛅"],
  3: ["Пасмурно", "☁️"],
  45: ["Туман", "🌫️"],
  48: ["Изморозь", "🌫️"],
  51: ["Морось", "🌦️"],
  53: ["Морось", "🌦️"],
  55: ["Сильная морось", "🌦️"],
  61: ["Небольшой дождь", "🌧️"],
  63: ["Дождь", "🌧️"],
  65: ["Сильный дождь", "🌧️"],
  71: ["Небольшой снег", "🌨️"],
  73: ["Снег", "🌨️"],
  75: ["Сильный снег", "❄️"],
  80: ["Ливень", "🌦️"],
  85: ["Снегопад", "🌨️"],
  95: ["Гроза", "⛈️"],
};

function describe(code) {
  const w = WEATHER[code];
  if (w === undefined) {
    return `код погоды ${code}`;
  }
  return `${w[1]} ${w[0]}`;
}

// ===== Элементы =====
const view = document.querySelector("#view");
const nav = document.querySelector("#nav");

// ===== Помощники вывода — готово =====
// el('p', 'note', 'Текст') — новый элемент с классом и текстом
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

// show('Заголовок', узел1, узел2…) — заменить экран целиком
function show(title, ...nodes) {
  view.innerHTML = "";
  view.append(el("h2", "view-title", title), ...nodes);
}

function message(text, kind) {
  return el("p", `message ${kind || ""}`, text);
}

// Кнопка «Повторить» — заново открывает текущий экран
function retryButton() {
  const btn = el("button", "btn", "Повторить");
  btn.addEventListener("click", () => router());
  return btn;
}

// Подсветить пункт меню: data-page у ссылки совпадает с экраном
function setActive(page) {
  let current = page;
  if (page === "place") {
    current = "search";
  }
  if (page === "city") {
    current = "cities"; // город — часть раздела «Города»
  }
  for (const a of nav.querySelectorAll("a")) {
    a.classList.toggle("is-active", a.dataset.page === current);
  }
}

function parseHash() {
  const hash = location.hash.slice(2);
  const parts = hash.split("/");
  return {
    page: parts[0] || "home",
    param: parts[1] || "",
    params: parts.slice(1),
  };
}

function showHome() {
  show("Ауа райы", message("Главная страница погоды."));
}

function showAbout() {
  show("О проекте", message("Ауа райы — учебное SPA урока 52. Данные о погоде — Open-Meteo.com."));
}

function showNotFound() {
  show("Страница не найдена", message("Такого адреса нет.", "error"));
}

const ROUTES = {
  home: showHome,
  about: showAbout,
};

function router() {
  const route = parseHash();
  const screen = ROUTES[route.page];

  if (screen === undefined) {
    showNotFound();
  } else {
    screen(...route.params);
  }

  setActive(route.page);
}

window.addEventListener("hashchange", router);

function showCities() {
  const list = el("ul", "city-list");

  for (const city of CITIES) {
    const link = el("a", "city-link", city.name);
    link.href = `#/city/${city.slug}`;

    const li = el("li");
    li.append(link);
    list.append(li);
  }

  show("Города", list);
}

ROUTES.cities = showCities;

const FIELDS = ["temperature_2m", "relative_humidity_2m", "weather_code", "wind_speed_10m"];

function buildUrl(city) {
  const params = new URLSearchParams({
    latitude: city.lat,
    longitude: city.lon,
    current: FIELDS.join(","),
    timezone: "auto",
  });
  return `${API}?${params.toString()}`;
}

async function getWeather(city) {
  let url = buildUrl(city);
  if (DEMO) {
    url = `demo/${city.slug}.json`;
  }
  console.log(`запрос: ${url}`);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`сервер ответил ${response.status}`);
  }

  return response.json();
}

function weatherCard(data) {
  const now = data.current;
  const units = data.current_units;

  const card = el("div", "weather-card");
  const temp = el("p", "weather-temp", `${Math.round(now.temperature_2m)}${units.temperature_2m}`);
  const desc = el("p", "weather-desc", describe(now.weather_code));
  const wind = el("p", "weather-meta", `Ветер ${now.wind_speed_10m} ${units.wind_speed_10m}`);
  const humidity = el(
    "p",
    "weather-meta",
    `Влажность ${now.relative_humidity_2m}${units.relative_humidity_2m}`,
  );
  const time = el("p", "weather-meta", `Обновлено: ${now.time}`);

  card.append(temp, desc, wind, humidity, time);
  return card;
}

async function showCity(slug) {
  const city = CITIES.find((c) => c.slug === slug);
  if (city === undefined) {
    showNotFound();
    return;
  }

  const myHash = location.hash;
  show(city.name, message("Загружаем погоду...", "loading"));

  try {
    const data = await getWeather(city);
    if (location.hash !== myHash) {
      return;
    }
    show(city.name, weatherCard(data));
  } catch (error) {
    if (location.hash !== myHash) {
      return;
    }
    const text = `Не удалось загрузить погоду: ${error.message}`;
    show(city.name, message(text, "error"), retryButton());
  }
}

ROUTES.city = showCity;

window.addEventListener("hashchange", () => {
  const route = parseHash();
  const known = CITIES.some((c) => c.slug === route.param);
  if (route.page === "city" && known) {
    localStorage.setItem("lastCity", route.param);
  }
});

function showLastCity() {
  const slug = localStorage.getItem("lastCity") || "almaty";
  console.log(`главная: ${slug}`);
  showCity(slug);
}

ROUTES.home = showLastCity;

async function showCompare() {
  const myHash = location.hash;
  show("Сравнить города", message("Загружаем 8 городов...", "loading"));

  try {
    const all = await Promise.all(CITIES.map((c) => getWeather(c)));
    if (location.hash !== myHash) {
      return;
    }

    const rows = CITIES.map((c, i) => ({
      city: c,
      now: all[i].current,
      units: all[i].current_units,
    }));

    rows.sort((a, b) => b.now.temperature_2m - a.now.temperature_2m);

    const table = el("table", "compare");
    for (const item of rows) {
      const tr = el("tr");
      const tdCity = el("td", "", item.city.name);
      const tdTemp = el(
        "td",
        "",
        `${Math.round(item.now.temperature_2m)}${item.units.temperature_2m}`,
      );
      const tdDesc = el("td", "", describe(item.now.weather_code));
      tr.append(tdCity, tdTemp, tdDesc);
      table.append(tr);
    }

    if (rows.length > 0) {
      console.log(`теплее всего: ${rows[0].city.name}`);
    }

    show("Сравнить города", table);
  } catch (error) {
    if (location.hash !== myHash) {
      return;
    }
    show(
      "Сравнить города",
      message(`Не удалось загрузить данные: ${error.message}`, "error"),
      retryButton(),
    );
  }
}

ROUTES.compare = showCompare;

function addColdest() {
  const rows = view.querySelectorAll(".compare tr");
  if (rows.length === 0) {
    return;
  }

  const name = rows[rows.length - 1].firstChild.textContent;
  const city = CITIES.find((c) => c.name === name);
  if (!city) {
    return;
  }

  const link = el("a", "city-link", `Холоднее всего: ${name} →`);
  link.href = `#/city/${city.slug}`;
  view.append(link);
}

const baseCompare = ROUTES.compare;
ROUTES.compare = async () => {
  await baseCompare();
  addColdest();
};

function searchForm(value) {
  const form = el("form", "search");

  const input = el("input", "search-input");
  input.name = "q";
  input.placeholder = "Город, например Париж";
  input.autocomplete = "off";
  input.value = value;

  const btn = el("button", "btn", "Найти");
  const list = el("ul", "suggest");

  form.append(input, btn, list);

  let timer = 0;

  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim();

    if (q.length < 2) {
      list.replaceChildren();
      return;
    }

    timer = setTimeout(async () => {
      try {
        const data = await searchPlaces(q);
        if (input.value.trim() !== q) {
          return;
        }
        const places = data.results ?? [];
        list.replaceChildren();

        for (const p of places) {
          const li = el("li");
          const itemBtn = el("button", "suggest-item");
          itemBtn.type = "button";
          const region = p.admin1 ? `, ${p.admin1}` : "";
          const country = p.country ? `, ${p.country}` : "";
          itemBtn.textContent = `${p.name}${region}${country}`;

          itemBtn.addEventListener("mousedown", (event) => {
            event.preventDefault();
            const name = encodeURIComponent(p.name);
            list.replaceChildren();
            location.hash = `#/place/${p.latitude}/${p.longitude}/${name}`;
          });

          li.append(itemBtn);
          list.append(li);
        }
      } catch {
        list.replaceChildren();
      }
    }, 250);
  });

  input.addEventListener("blur", () => {
    setTimeout(() => {
      list.replaceChildren();
    }, 150);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(timer);
    list.replaceChildren();
    const query = input.value.trim();
    console.log(`поиск: ${query}`);
    location.hash = `#/search/${encodeURIComponent(query)}`;
  });

  return form;
}

const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";

async function searchPlaces(name) {
  const params = new URLSearchParams({
    name,
    count: 5,
    language: "ru",
    format: "json",
  });

  let url;
  if (DEMO) {
    url = "demo/search.json"; // запасной режим без интернета
  } else {
    url = `${GEO_API}?${params}`;
  }

  console.log(`запрос: ${url}`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`сервер ответил ${response.status}`);
  }

  const data = await response.json();
  if (DEMO) {
    return data[name.toLowerCase()] || {};
  }
  return data;
}

function showSearch(text) {
  const query = decodeURIComponent(text || "");
  const form = searchForm(query);

  if (!query) {
    show("Поиск места", form, message("Введите название города и нажмите «Найти»."));
    return;
  }

  if (query.length < 2) {
    show("Поиск места", form, message("Нужно хотя бы 2 буквы.", "error"));
    return;
  }

  console.log(`ищем: ${query}`);
  show("Поиск места", form, message(`Ищем «${query}»...`, "loading"));
}

ROUTES.search = showSearch;

function placeLink(p) {
  const text = `${p.name}, ${p.country ?? "страна не указана"}`;
  const link = el("a", "city-link", text);
  const name = encodeURIComponent(p.name);
  link.href = `#/place/${p.latitude}/${p.longitude}/${name}`;
  link.append(el("span", "place-meta", p.admin1 ?? "регион не указан"));
  return link;
}

async function showSearch(text) {
  const query = decodeURIComponent(text || "");
  const form = searchForm(query);

  if (!query) {
    show("Поиск места", form, message("Введите название города и нажмите «Найти»."));
    return;
  }

  if (query.length < 2) {
    show("Поиск места", form, message("Нужно хотя бы 2 буквы.", "error"));
    return;
  }

  console.log(`ищем: ${query}`);
  const myHash = location.hash;
  show("Поиск места", form, message(`Ищем «${query}»...`, "loading"));

  try {
    const data = await searchPlaces(query);
    if (location.hash !== myHash) {
      return;
    }

    const places = data.results ?? [];
    console.log(`найдено: ${places.length}`);

    if (places.length === 0) {
      show("Поиск места", form, message(`По запросу «${query}» ничего не найдено.`));
      return;
    }

    const list = el("ul", "city-list");
    for (const p of places) {
      const li = el("li");
      li.append(placeLink(p));
      list.append(li);
    }

    show("Поиск места", form, list);
  } catch (error) {
    if (location.hash !== myHash) {
      return;
    }
    show(
      "Поиск места",
      form,
      message(`Не удалось найти: ${error.message}`, "error"),
      retryButton(),
    );
  }
}

async function showPlace(lat, lon, name) {
  const place = {
    slug: "place",
    name: decodeURIComponent(name || "Место"),
    lat: Number(lat),
    lon: Number(lon),
  };

  if (Number.isNaN(place.lat) || Number.isNaN(place.lon)) {
    showNotFound();
    return;
  }

  const myHash = location.hash;
  show(place.name, message("Загружаем погоду...", "loading"));

  try {
    const data = await getWeather(place);
    if (location.hash !== myHash) {
      return;
    }
    show(place.name, weatherCard(data));
  } catch (error) {
    if (location.hash !== myHash) {
      return;
    }
    show(
      place.name,
      message(`Не удалось загрузить погоду: ${error.message}`, "error"),
      retryButton(),
    );
  }
}

ROUTES.place = showPlace;

// ===== Запуск =====
router();
