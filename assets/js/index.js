// ============================================================
// COSMOS Space Dashboard — JavaScript
// 1) Navigation (sections + sidebar)
// 2) Today in Space — NASA APOD API
// 3) Launches — SpaceDevs Launch Library 2
// 4) Planets — Solar System OpenData (proxy)
// ============================================================

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- Config ----------
const NASA_API_KEY = "DEMO_KEY"; // Get a free key: https://api.nasa.gov/
const APOD_URL = "https://api.nasa.gov/planetary/apod";
const LAUNCHES_URL = "https://ll.thespacedevs.com/2.2.0/launch/upcoming/";
const PLANETS_URL = "https://solar-system-opendata-proxy.vercel.app/api/planets";

const PLANET_IMAGES = {
  mercury: "assets/images/mercury.png",
  venus: "assets/images/venus.png",
  earth: "assets/images/earth.png",
  mars: "assets/images/mars.png",
  jupiter: "assets/images/jupiter.png",
  saturn: "assets/images/saturn.png",
  uranus: "assets/images/uranus.png",
  neptune: "assets/images/neptune.png",
};

const PLANET_COLORS = {
  mercury: "#eab308",
  venus: "#f97316",
  earth: "#3b82f6",
  mars: "#ef4444",
  jupiter: "#fb923c",
  saturn: "#facc15",
  uranus: "#22d3ee",
  neptune: "#2563eb",
};

let planetsCache = null;

// ============================================================
// 1) Navigation
// ============================================================
const sidebar = $("#sidebar");
const sidebarToggle = $("#sidebar-toggle");
const navLinks = $$(".nav-link");
const sections = $$(".app-section");

function showSection(id) {
  sections.forEach((sec) => {
    const match = sec.id === id || sec.dataset.section === id;
    sec.classList.toggle("hidden", !match);
  });

  navLinks.forEach((link) => {
    const active = link.dataset.section === id;
    link.classList.toggle("bg-blue-500/10", active);
    link.classList.toggle("text-blue-400", active);
    if (!active) {
      link.classList.add("text-slate-300");
    } else {
      link.classList.remove("text-slate-300");
    }
  });

  if (window.innerWidth < 1024) {
    sidebar?.classList.add("-translate-x-full");
  }
}

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const id = link.dataset.section;
    if (id) showSection(id);
  });
});

sidebarToggle?.addEventListener("click", () => {
  sidebar?.classList.toggle("-translate-x-full");
});

// ============================================================
// 2) Today in Space — NASA APOD
// ============================================================
const apodDateLabel = $("#apod-date");
const apodDateInput = $("#apod-date-input");
const loadDateBtn = $("#load-date-btn");
const todayApodBtn = $("#today-apod-btn");
const apodLoading = $("#apod-loading");
const apodImage = $("#apod-image");
const apodTitle = $("#apod-title");
const apodDateDetail = $("#apod-date-detail");
const apodExplanation = $("#apod-explanation");
const apodCopyright = $("#apod-copyright");
const apodDateInfo = $("#apod-date-info");
const apodMediaType = $("#apod-media-type");

function formatDateLabel(dateStr) {
  try {
    const d = new Date(dateStr + "T12:00:00");
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function setApodLoading(on) {
  if (apodLoading) apodLoading.classList.toggle("hidden", !on);
}

async function fetchAPOD(date) {
  setApodLoading(true);
  try {
    const url = new URL(APOD_URL);
    url.searchParams.set("api_key", NASA_API_KEY);
    if (date) url.searchParams.set("date", date);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `HTTP ${res.status}`);
    }
    const data = await res.json();
    renderAPOD(data);
  } catch (err) {
    console.error("APOD error:", err);
    if (apodTitle) apodTitle.textContent = "Could not load image";
    if (apodExplanation)
      apodExplanation.textContent =
        err.message ||
        "Failed to fetch from NASA API. DEMO_KEY is rate-limited — get a free key at api.nasa.gov";
    if (apodImage) {
      apodImage.src = "assets/images/placeholder.webp";
      apodImage.alt = "Placeholder";
    }
  } finally {
    setApodLoading(false);
  }
}

function renderAPOD(data) {
  const dateStr = data.date || "";
  const label = formatDateLabel(dateStr);

  if (apodDateLabel)
    apodDateLabel.textContent = `Astronomy Picture of the Day - ${label}`;
  if (apodDateInput && dateStr) apodDateInput.value = dateStr;

  if (apodTitle) apodTitle.textContent = data.title || "Untitled";
  if (apodDateDetail)
    apodDateDetail.innerHTML = `<i class="far fa-calendar mr-2"></i>${dateStr}`;
  if (apodExplanation) apodExplanation.textContent = data.explanation || "";
  if (apodCopyright) {
    apodCopyright.innerHTML = data.copyright
      ? `&copy; ${data.copyright}`
      : "&copy; NASA";
  }
  if (apodDateInfo) apodDateInfo.textContent = dateStr;
  if (apodMediaType)
    apodMediaType.textContent =
      data.media_type === "video" ? "Video" : "Image";

  if (apodImage) {
    if (data.media_type === "video") {
      apodImage.src = data.thumbnail_url || "assets/images/placeholder.webp";
      apodImage.alt = data.title || "APOD Video";
    } else {
      apodImage.src = data.hdurl || data.url || "assets/images/placeholder.webp";
      apodImage.alt = data.title || "APOD";
    }
  }
}

loadDateBtn?.addEventListener("click", () => {
  const date = apodDateInput?.value;
  if (date) fetchAPOD(date);
});

todayApodBtn?.addEventListener("click", () => {
  const today = todayISO();
  if (apodDateInput) apodDateInput.value = today;
  fetchAPOD(today);
});

if (apodDateInput) {
  apodDateInput.max = todayISO();
}

// ============================================================
// 3) Launches — SpaceDevs
// ============================================================
const featuredLaunch = $("#featured-launch");
const launchesGrid = $("#launches-grid");
const launchesCount = $("#launches-count");
const launchesCountMobile = $("#launches-count-mobile");

function statusBadge(status) {
  const name = status?.abbrev || status?.name || "TBD";
  const map = {
    Go: "bg-green-500/20 text-green-400",
    TBC: "bg-yellow-500/20 text-yellow-400",
    TBD: "bg-slate-500/20 text-slate-400",
    Hold: "bg-orange-500/20 text-orange-400",
    Success: "bg-green-500/20 text-green-400",
    Failure: "bg-red-500/20 text-red-400",
  };
  const cls = map[name] || "bg-blue-500/20 text-blue-400";
  return `<span class="px-3 py-1 ${cls} rounded-full text-xs font-semibold">${name}</span>`;
}

function formatNet(net) {
  if (!net) return "TBD";
  try {
    return new Date(net).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return net;
  }
}

function launchImage(launch) {
  return (
    launch.image ||
    launch.rocket?.configuration?.image_url ||
    "assets/images/launch-placeholder.png"
  );
}

function renderFeatured(launch) {
  if (!featuredLaunch || !launch) return;

  const agency = launch.launch_service_provider?.name || "Unknown";
  const rocket =
    launch.rocket?.configuration?.full_name ||
    launch.rocket?.configuration?.name ||
    "Rocket";
  const mission =
    launch.mission?.description ||
    launch.mission?.name ||
    "No mission description available.";
  const pad = launch.pad?.name || "";
  const loc =
    launch.pad?.location?.name || launch.pad?.location?.country_code || "";
  const img = launchImage(launch);

  featuredLaunch.innerHTML = `
    <div class="relative bg-slate-800/30 border border-slate-700 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all">
      <div class="absolute inset-0 bg-linear-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 md:p-8">
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-3 mb-4">
              <span class="px-4 py-1.5 bg-blue-500/20 text-blue-400 rounded-full text-sm font-semibold flex items-center gap-2">
                <i class="fas fa-star"></i> Featured Launch
              </span>
              ${statusBadge(launch.status)}
            </div>
            <h3 class="text-2xl md:text-3xl font-bold mb-3 leading-tight">${launch.name || "Upcoming Launch"}</h3>
            <div class="flex flex-col xl:flex-row xl:items-center gap-3 mb-4 text-slate-400 text-sm">
              <div class="flex items-center gap-2"><i class="fas fa-building"></i><span>${agency}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-rocket"></i><span>${rocket}</span></div>
              <div class="flex items-center gap-2"><i class="fas fa-clock"></i><span>${formatNet(launch.net)}</span></div>
            </div>
            <div class="flex flex-wrap gap-3 mb-4 text-slate-400 text-sm">
              ${pad ? `<div class="flex items-center gap-2"><i class="fas fa-map-marker-alt"></i><span>${pad}</span></div>` : ""}
              ${loc ? `<div class="flex items-center gap-2"><i class="fas fa-globe"></i><span>${loc}</span></div>` : ""}
            </div>
            <p class="text-slate-300 leading-relaxed mb-6 line-clamp-4">${mission}</p>
          </div>
          <div class="flex flex-wrap gap-3">
            ${
              launch.url
                ? `<a href="${launch.url}" target="_blank" rel="noopener" class="px-6 py-3 bg-blue-500 rounded-xl hover:bg-blue-600 transition-colors font-semibold flex items-center gap-2 text-sm">
                    <i class="fas fa-info-circle"></i> View Details
                  </a>`
                : ""
            }
          </div>
        </div>
        <div class="relative">
          <div class="relative h-full min-h-[240px] md:min-h-[320px] rounded-2xl overflow-hidden bg-slate-900/50">
            <img src="${img}" alt="${launch.name || "Launch"}" class="w-full h-full object-cover" onerror="this.src='assets/images/launch-placeholder.png'" />
            <div class="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderLaunchCard(launch) {
  const agency = launch.launch_service_provider?.name || "Unknown";
  const rocket = launch.rocket?.configuration?.name || "Rocket";
  const img = launchImage(launch);

  return `
    <article class="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden hover:border-blue-500/40 transition-all group">
      <div class="h-40 bg-slate-900 relative overflow-hidden">
        <img src="${img}" alt="" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onerror="this.src='assets/images/launch-placeholder.png'" />
        <div class="absolute top-3 left-3">${statusBadge(launch.status)}</div>
      </div>
      <div class="p-4">
        <h4 class="font-semibold mb-2 line-clamp-2 leading-snug">${launch.name || "Launch"}</h4>
        <div class="space-y-1.5 text-sm text-slate-400 mb-3">
          <div class="flex items-center gap-2"><i class="fas fa-building w-4 text-xs"></i><span class="truncate">${agency}</span></div>
          <div class="flex items-center gap-2"><i class="fas fa-rocket w-4 text-xs"></i><span class="truncate">${rocket}</span></div>
          <div class="flex items-center gap-2"><i class="fas fa-clock w-4 text-xs"></i><span>${formatNet(launch.net)}</span></div>
        </div>
        ${
          launch.url
            ? `<a href="${launch.url}" target="_blank" rel="noopener" class="text-blue-400 text-sm font-medium hover:underline">Details →</a>`
            : ""
        }
      </div>
    </article>
  `;
}

async function fetchLaunches() {
  if (launchesGrid) {
    launchesGrid.innerHTML = `
      <div class="col-span-full text-center py-12 text-slate-400">
        <i class="fas fa-spinner fa-spin text-3xl mb-3"></i>
        <p>Loading launches...</p>
      </div>`;
  }

  try {
    const url = new URL(LAUNCHES_URL);
    url.searchParams.set("limit", "12");
    url.searchParams.set("mode", "detailed");

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const results = data.results || [];

    if (launchesCount) launchesCount.textContent = String(results.length);
    if (launchesCountMobile)
      launchesCountMobile.textContent = String(results.length);

    if (results.length > 0) {
      renderFeatured(results[0]);
      if (launchesGrid) {
        launchesGrid.innerHTML = results.slice(1).map(renderLaunchCard).join("");
      }
    } else if (launchesGrid) {
      launchesGrid.innerHTML = `<p class="col-span-full text-center text-slate-400 py-8">No upcoming launches found.</p>`;
    }
  } catch (err) {
    console.error("Launches error:", err);
    if (launchesGrid) {
      launchesGrid.innerHTML = `
        <div class="col-span-full text-center py-12 text-red-400">
          <i class="fas fa-exclamation-triangle text-3xl mb-3"></i>
          <p>Failed to load launches. ${err.message}</p>
        </div>`;
    }
  }
}

// ============================================================
// 4) Planets — Solar System OpenData
// ============================================================
function toSuperscript(n) {
  const map = {
    "-": "⁻",
    0: "⁰",
    1: "¹",
    2: "²",
    3: "³",
    4: "⁴",
    5: "⁵",
    6: "⁶",
    7: "⁷",
    8: "⁸",
    9: "⁹",
  };
  return String(n)
    .split("")
    .map((c) => map[c] || c)
    .join("");
}

function formatMass(mass) {
  if (!mass || mass.massValue == null) return "N/A";
  return `${mass.massValue} × 10${toSuperscript(mass.massExponent)} kg`;
}

function formatNum(n, unit = "") {
  if (n == null || n === "") return "N/A";
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(2)}M ${unit}`.trim();
  if (Math.abs(num) >= 1e3) return `${(num / 1e3).toFixed(1)}k ${unit}`.trim();
  return `${num.toLocaleString()} ${unit}`.trim();
}

function findPlanet(bodies, id) {
  const key = id.toLowerCase();
  return bodies.find(
    (b) =>
      (b.id && b.id.toLowerCase() === key) ||
      (b.englishName && b.englishName.toLowerCase() === key) ||
      (b.name && b.name.toLowerCase() === key)
  );
}

function renderPlanetDetail(planet) {
  if (!planet) return;

  const id = (planet.id || planet.englishName || "").toLowerCase();
  const name = planet.englishName || planet.name || id;
  const img = PLANET_IMAGES[id] || "assets/images/placeholder.webp";

  const set = (sel, val) => {
    const el = $(sel);
    if (el) el.textContent = val ?? "N/A";
  };

  const imgEl = $("#planet-detail-image");
  if (imgEl) {
    imgEl.src = img;
    imgEl.alt = name;
  }

  set("#planet-detail-name", name);
  set(
    "#planet-detail-description",
    planet.bodyType
      ? `${name} is a ${planet.bodyType.toLowerCase()} in our Solar System.`
      : `${name} is a celestial body in our Solar System.`
  );

  const sma = planet.semimajorAxis;
  set("#planet-distance", sma != null ? formatNum(sma, "km") : "N/A");
  set(
    "#planet-radius",
    planet.meanRadius != null
      ? `${Number(planet.meanRadius).toLocaleString()} km`
      : "N/A"
  );
  set("#planet-mass", formatMass(planet.mass));
  set(
    "#planet-density",
    planet.density != null ? `${Number(planet.density).toFixed(2)} g/cm³` : "N/A"
  );
  set(
    "#planet-orbital-period",
    planet.sideralOrbit != null
      ? `${Number(planet.sideralOrbit).toFixed(1)} days`
      : "N/A"
  );
  set(
    "#planet-rotation",
    planet.sideralRotation != null
      ? `${Number(planet.sideralRotation).toFixed(2)} h`
      : "N/A"
  );
  set("#planet-moons", planet.moons ? String(planet.moons.length) : "0");
  set(
    "#planet-gravity",
    planet.gravity != null ? `${Number(planet.gravity).toFixed(2)} m/s²` : "N/A"
  );
  set("#planet-discoverer", planet.discoveredBy || "—");
  set("#planet-discovery-date", planet.discoveryDate || "—");
  set("#planet-body-type", planet.bodyType || "Planet");
  set(
    "#planet-volume",
    planet.vol?.volValue != null
      ? `${planet.vol.volValue} × 10${toSuperscript(planet.vol.volExponent)} km³`
      : "N/A"
  );
  set(
    "#planet-perihelion",
    planet.perihelion != null ? formatNum(planet.perihelion, "km") : "N/A"
  );
  set(
    "#planet-aphelion",
    planet.aphelion != null ? formatNum(planet.aphelion, "km") : "N/A"
  );
  set(
    "#planet-eccentricity",
    planet.eccentricity != null ? Number(planet.eccentricity).toFixed(4) : "N/A"
  );
  set(
    "#planet-inclination",
    planet.inclination != null ? `${Number(planet.inclination).toFixed(2)}°` : "N/A"
  );
  set(
    "#planet-axial-tilt",
    planet.axialTilt != null ? `${Number(planet.axialTilt).toFixed(2)}°` : "N/A"
  );
  set(
    "#planet-temp",
    planet.avgTemp != null ? `${Number(planet.avgTemp)} K` : "N/A"
  );
  set(
    "#planet-escape",
    planet.escape != null ? `${Number(planet.escape).toFixed(2)} m/s` : "N/A"
  );

  $$(".planet-card").forEach((card) => {
    const active = card.dataset.planetId === id;
    card.style.borderColor = active ? PLANET_COLORS[id] || "#3b82f6" : "";
    card.classList.toggle("ring-2", active);
  });
}

async function fetchPlanets() {
  try {
    const res = await fetch(PLANETS_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const bodies = data.bodies || data || [];
    planetsCache = Array.isArray(bodies) ? bodies : [];

    $$(".planet-card").forEach((card) => {
      card.addEventListener("click", () => {
        const pid = card.dataset.planetId;
        const planet = findPlanet(planetsCache, pid);
        if (planet) renderPlanetDetail(planet);
      });
    });

    const earth = findPlanet(planetsCache, "earth");
    if (earth) renderPlanetDetail(earth);

    $$(".planet-card").forEach((card) => {
      const pid = card.dataset.planetId;
      const p = findPlanet(planetsCache, pid);
      if (p?.semimajorAxis != null) {
        const au = (Number(p.semimajorAxis) / 149597870.7).toFixed(2);
        const label = card.querySelector("p.text-xs");
        if (label) label.textContent = `${au} AU`;
      }
    });
  } catch (err) {
    console.error("Planets error:", err);
  }
}

// ============================================================
// Init
// ============================================================
function init() {
  showSection("today-in-space");

  const today = todayISO();
  if (apodDateInput) apodDateInput.value = today;
  fetchAPOD(today);

  fetchLaunches();
  fetchPlanets();
}

document.addEventListener("DOMContentLoaded", init);
