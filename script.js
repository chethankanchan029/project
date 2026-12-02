const list = document.getElementById("locationList");
const markers = document.getElementById("markers");
const heroSearch = document.getElementById("searchInput");
const mapSearch = document.getElementById("mapSearchInput");
const searchResult = document.getElementById("searchResult");
const voiceSearchButton = document.getElementById("voiceSearch");
const voiceStatus = document.getElementById("voiceStatus");
const clearSearch = document.getElementById("clearSearch");
const resultTitle = document.getElementById("resultTitle");
const resultCount = document.getElementById("resultCount");
const detailCard = document.getElementById("detailCard");
const routeInfoCard = document.getElementById("routeInfoCard");
const map = document.getElementById("map");
const mapContent = document.getElementById("mapContent");
const routeOverlay = document.getElementById("routeOverlay");
const routeOutline = document.getElementById("routeOutline");
const routePath = document.getElementById("routePath");
const routeHighlightOutline = document.getElementById("routeHighlightOutline");
const routeHighlightPath = document.getElementById("routeHighlightPath");
const routeStart = document.getElementById("routeStart");
const routeDestinationMarker = document.getElementById("routeDestinationPin");
const clearRouteButton = document.getElementById("clearRoute");
const routeSource = document.getElementById("routeSource");
const routeDestinationSelect = document.getElementById("routeDestination");
const routeResult = document.getElementById("routeResult");
const themeToggle = document.getElementById("themeToggle");
const SCALE_METERS_PER_PIXEL = 0.1;
const WALKING_SPEED_METERS_PER_SECOND = 1.4;
let activeCategory = "All";
let activeLocationId = null;
let zoom = 1;
let routeToFit = null;
let panX = 0;
let panY = 0;
let graphNodesById = new Map();
const routingModulePromise = import("./routing.js");
const locationGraphNodeMap = {
  "west entrance": "w_end",
  "main gate": "w_end",
  "east entrance": "e_end",
  "north entrance": "n_end",
  "south entrance": "s_end",
  "library": "library",
  "science": "science",
  "engineering": "engineering",
  "admin": "admin",
  "administration block": "admin",
  "student hub": "studenthub",
  "arts": "arts",
  "auditorium": "auditorium",
  "sports": "sports"
};

function getGraphNodeId(location) {
  if (!location) return null;
  if (typeof location.graphNodeId === "string") return location.graphNodeId;

  const normalizedName = location.name.trim().toLocaleLowerCase();
  return locationGraphNodeMap[normalizedName] || null;
}

routingModulePromise.then(({ graphNodes, graphLocations }) => {
  graphNodesById = new Map(graphNodes.map(node => [node.id, node]));
  populateRouteSelect(routeSource, "Select a starting point", graphLocations);
  populateRouteSelect(routeDestinationSelect, "Select a destination", graphLocations);
  routeSource.value = "w_end";
  renderLocations();
}).catch(error => {
  console.error("Campus routing could not be initialized.", error);
  routeResult.textContent = `Routing unavailable: ${error.message}`;
});

const iconSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V8l9-5 9 5v13M7 21v-8h10v8M10 13h4M10 17h4"/></svg>`;
const themeIcons = {
  light: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"></path></svg>',
  dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>'
};

function readSavedTheme() {
  try {
    return localStorage.getItem("campus-navigator-theme");
  } catch (error) {
    if (error.name !== "SecurityError") throw error;
    return null;
  }
}

function applyTheme(theme, savePreference = false) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  themeToggle.innerHTML = themeIcons[theme];
  const nextTheme = theme === "dark" ? "light" : "dark";
  themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} mode`);
  themeToggle.title = `Switch to ${nextTheme} mode`;
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#101927" : "#f5f8fc";

  if (savePreference) {
    try {
      localStorage.setItem("campus-navigator-theme", theme);
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      console.warn("Theme changed, but this browser did not allow saving the preference.");
    }
  }
}

const savedTheme = readSavedTheme();
const initialTheme = savedTheme === "light" || savedTheme === "dark"
  ? savedTheme
  : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
applyTheme(initialTheme);
themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme, true);
});

function graphLocationLabel(id) {
  const node = graphNodesById.get(id);
  return node ? (node.name || id) : id;
}

function noRouteMessage(source, destination) {
  const sourceOption = Array.from(routeSource.options).find(option => option.value === source);
  const destinationOption = Array.from(routeDestinationSelect.options).find(option => option.value === destination);
  const sourceLabel = sourceOption ? sourceOption.textContent : graphLocationLabel(source);
  const destinationLabel = destinationOption ? destinationOption.textContent : graphLocationLabel(destination);
  return `We couldn't find a route from ${sourceLabel} to ${destinationLabel}. Try a different start or destination.`;
}

function routeSummary(route, source, destination) {
  const meters = route.totalPixels * SCALE_METERS_PER_PIXEL;
  return `Shortest route: ${graphLocationLabel(source)} to ${graphLocationLabel(destination)} (${formatWalkingDistance(meters)}, about ${formatWalkingTime(meters)}).`;
}

async function renderRoute() {
  const source = routeSource.value;
  const destination = routeDestinationSelect.value;
  if (!source || !destination) {
    routeResult.textContent = "Choose a starting point and destination to get a route.";
    routeResult.classList.remove("has-route");
    clearRoute();
    return;
  }

  try {
    const { findRoute } = await routingModulePromise;
    const route = findRoute(source, destination);
    if (!route) {
      routeResult.textContent = noRouteMessage(source, destination);
      routeResult.classList.remove("has-route");
      clearRoute();
      return;
    }

    drawRoute(route);
    routeResult.textContent = source === destination
      ? `You are already at ${graphLocationLabel(source)}.`
      : routeSummary(route, source, destination);
    routeResult.classList.add("has-route");
  } catch (error) {
    console.error("Could not calculate the selected route.", error);
    routeResult.textContent = `Routing unavailable: ${error.message}`;
    routeResult.classList.remove("has-route");
    clearRoute();
  }
}

function renderEmergencyContacts() {
  const container = document.getElementById("emergencyContacts");
  container.replaceChildren();

  emergencyContacts.forEach(contact => {
    const card = document.createElement("article");
    card.className = `emergency-card emergency-card-${contact.id}`;

    const headingRow = document.createElement("div");
    headingRow.className = "emergency-card-heading";
    const icon = document.createElement("span");
    icon.className = "emergency-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = contact.id === "anti-ragging" ? "AR" : contact.name.slice(0, 3).toUpperCase();
    const badge = document.createElement("span");
    badge.className = "emergency-badge";
    badge.textContent = "Campus support";
    headingRow.append(icon, badge);

    const title = document.createElement("h3");
    title.textContent = contact.name;

    const phoneRow = document.createElement("div");
    phoneRow.className = "emergency-detail";
    const phoneLabel = document.createElement("strong");
    phoneLabel.textContent = "Phone";
    phoneRow.append(phoneLabel);

    const phoneDigits = typeof contact.phone === "string" ? contact.phone.replace(/\D/g, "") : "";
    if (/^\+?[\d ()-]{7,20}$/.test(contact.phone || "") && phoneDigits.length >= 7 && phoneDigits.length <= 15) {
      const phoneLink = document.createElement("a");
      phoneLink.href = `tel:${phoneDigits}`;
      phoneLink.textContent = contact.phone;
      phoneRow.append(phoneLink);
    } else {
      const phonePlaceholder = document.createElement("span");
      phonePlaceholder.className = "phone-pending";
      phonePlaceholder.textContent = "Number to be confirmed";
      phoneRow.append(phonePlaceholder);
    }

    const locationRow = document.createElement("div");
    locationRow.className = "emergency-detail emergency-location";
    const locationLabel = document.createElement("strong");
    locationLabel.textContent = "Location";
    const locationText = document.createElement("p");
    locationText.textContent = contact.location;
    locationRow.append(locationLabel, locationText);

    card.append(headingRow, title, phoneRow, locationRow);
    container.append(card);
  });
}

function populateRouteSelect(select, placeholder, locations) {
  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = placeholder;
  select.append(placeholderOption);

  locations.forEach(location => {
    const option = document.createElement("option");
    option.value = location.id;
    option.textContent = location.name;
    select.append(option);
  });
}

function addDetailField(container, label, value) {
  const field = document.createElement("p");
  field.className = "detail-field";
  const fieldLabel = document.createElement("strong");
  fieldLabel.textContent = `${label}: `;
  const fieldValue = document.createElement("span");
  fieldValue.textContent = value;
  field.append(fieldLabel, fieldValue);
  container.append(field);
}

function showSearchResult(location) {
  searchResult.replaceChildren();
  const card = document.createElement("article");
  card.className = "search-result-card";

  if (!location) {
    const message = document.createElement("p");
    message.className = "not-found";
    message.textContent = "Location not found";
    card.append(message);
  } else {
    const heading = document.createElement("h2");
    heading.textContent = location.name;
    card.append(heading);
    addDetailField(card, "Building", location.building);
    addDetailField(card, "Floor", location.floor);
    addDetailField(card, "Description", location.description);
    addDetailField(card, "Directions", location.directions);
  }

  searchResult.append(card);
  searchResult.hidden = false;
}

function searchForLocation(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase().replace(/[.,!?]+$/, "");
  setSearch(query);
  const matches = normalizedQuery
    ? campusLocations.filter(location => location.name.toLocaleLowerCase().includes(normalizedQuery))
    : [];
  const location = matches.find(item => item.name.toLocaleLowerCase() === normalizedQuery)
    || (matches.length === 1 ? matches[0] : null);
  showSearchResult(location);
  if (location) selectLocation(location.id);
  return location;
}

function setVoiceStatus(message, isError = false) {
  voiceStatus.textContent = message;
  voiceStatus.hidden = !message;
  voiceStatus.classList.toggle("error", isError);
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.addEventListener("start", () => {
    voiceSearchButton.classList.add("listening");
    voiceSearchButton.setAttribute("aria-pressed", "true");
    setVoiceStatus("Listening… Say a campus location.");
  });

  recognition.addEventListener("result", event => {
    const transcript = event.results[0][0].transcript.trim();
    if (!transcript) {
      setVoiceStatus("No location was recognized. Please try again.", true);
      return;
    }

    heroSearch.value = transcript;
    const location = searchForLocation(transcript);
    setVoiceStatus(location ? `Showing results for “${transcript}”.` : `No matching location for “${transcript}”.`, !location);
  });

  recognition.addEventListener("error", event => {
    const messages = {
      "no-speech": "No speech detected. Try again.",
      "not-allowed": "Microphone access was denied. Allow access and try again.",
      "service-not-allowed": "Speech recognition is not allowed in this browser.",
      "audio-capture": "No microphone was found. Connect a microphone and try again.",
      "network": "Speech recognition is unavailable right now. Try text search."
    };
    setVoiceStatus(messages[event.error] || `Voice search failed (${event.error}). Try text search.`, true);
  });

  recognition.addEventListener("end", () => {
    voiceSearchButton.classList.remove("listening");
    voiceSearchButton.setAttribute("aria-pressed", "false");
  });

  voiceSearchButton.addEventListener("click", () => {
    if (voiceSearchButton.getAttribute("aria-pressed") === "true") {
      recognition.stop();
      return;
    }

    try {
      recognition.start();
    } catch (error) {
      const message = error.name === "InvalidStateError"
        ? "Voice search is already starting. Please wait a moment."
        : "Could not start voice search. Check microphone access and try again.";
      setVoiceStatus(message, true);
    }
  });
} else {
  voiceSearchButton.addEventListener("click", () => {
    setVoiceStatus("Voice search is not supported in this browser. Use the text search instead.", true);
  });
}

function renderLocations() {
  const query = mapSearch.value.trim().toLowerCase();
  const filtered = campusLocations.filter(location => {
    const categoryMatches = activeCategory === "All" || location.category === activeCategory;
    const textMatches = !query || `${location.name} ${location.building} ${location.category}`.toLowerCase().includes(query);
    return categoryMatches && textMatches;
  });

  list.innerHTML = filtered.map((location, index) => `
    <button class="location-card" data-id="${location.id}" type="button" aria-pressed="false" style="--card-index:${index}">
      <span class="location-icon">${iconSvg}</span>
      <span class="location-info">
        <strong>${location.name}</strong>
        <span>${location.building} · ${location.floor}</span>
      </span>
      <span class="location-time">${location.category}</span>
    </button>
  `).join("") || `<div class="location-card"><span class="location-info"><strong>Location not found</strong><span>Try another search</span></span></div>`;

  const visibleMarkers = filtered.filter(location => location.mapMarker);
  const mainGate = campusLocations.find(location => location.routeNode === "Main Gate");
  if (mainGate && !visibleMarkers.some(location => location.id === mainGate.id)) visibleMarkers.unshift(mainGate);
  const activeLocation = filtered.find(location => location.id === activeLocationId);
  if (activeLocation && !visibleMarkers.some(location => location.id === activeLocation.id)) visibleMarkers.push(activeLocation);

  markers.innerHTML = visibleMarkers.map(location => {
    const markerLabel = location.mapLabel || location.name;
    const startClass = location.routeNode === "Main Gate" ? " route-start" : "";
    const graphNode = graphNodesById.get(getGraphNodeId(location));
    const markerX = graphNode ? graphNode.x : location.x * 16;
    const markerY = graphNode ? graphNode.y : location.y * 10;
    return `<button class="marker${startClass}" data-id="${location.id}" data-label="${markerLabel}" style="left:${markerX}px;top:${markerY}px" type="button" aria-label="Show details for ${markerLabel}"><span class="marker-label">${markerLabel}</span></button>`;
  }).join("");

  resultTitle.textContent = query ? "Search results" : (activeCategory === "All" ? "Popular places" : activeCategory);
  resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "location" : "locations"}`;
  clearSearch.style.display = query ? "block" : "none";
}

function drawRoute(route) {
  const points = route.coordinates.map(({ x, y }) => `${x},${y}`).join(" ");
  const start = route.coordinates[0];
  const destination = route.coordinates[route.coordinates.length - 1];
  routeToFit = route;

  for (const path of [routeOutline, routePath]) {
    path.classList.remove("animate");
    path.setAttribute("points", points);
  }
  routeOverlay.classList.remove("has-highlight");
  routeHighlightOutline.setAttribute("points", "");
  routeHighlightPath.setAttribute("points", "");
  routeStart.setAttribute("cx", start.x);
  routeStart.setAttribute("cy", start.y);
  routeDestinationMarker.setAttribute("transform", `translate(${destination.x} ${destination.y})`);
  routeOverlay.classList.add("has-route");
  clearRouteButton.hidden = false;
  fitRoute(route);
  renderRouteInfo(route);

  routePath.getBoundingClientRect();
  requestAnimationFrame(() => {
    routeOutline.classList.add("animate");
    routePath.classList.add("animate");
  });
}

function getBearing(from, to) {
  const degrees = Math.atan2(to.x - from.x, from.y - to.y) * 180 / Math.PI;
  return (degrees + 360) % 360;
}

function getTurnAngle(from, to) {
  return ((to - from + 540) % 360) - 180;
}

function getCompassDirection(bearing) {
  const directions = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
  return directions[Math.round(bearing / 45) % directions.length];
}

function getTurnText(angle) {
  if (Math.abs(angle) >= 150) return "Turn around";
  return angle < 0 ? "Turn left" : "Turn right";
}

function buildTurnByTurnSteps(route) {
  const edgeCount = route.coordinates.length - 1;
  const sourceId = route.path[0];
  const destinationId = route.path[route.path.length - 1];
  const sourceName = graphLocationLabel(sourceId);
  const destinationName = graphLocationLabel(destinationId);
  if (edgeCount <= 0) {
    return [{ text: `You are already at ${destinationName}.`, startIndex: 0, endIndex: 0 }];
  }

  const bearings = [];
  for (let index = 0; index < edgeCount; index += 1) {
    bearings.push(getBearing(route.coordinates[index], route.coordinates[index + 1]));
  }

  const runs = [];
  let runStartEdge = 0;
  for (let edgeIndex = 1; edgeIndex < edgeCount; edgeIndex += 1) {
    const change = getTurnAngle(bearings[runStartEdge], bearings[edgeIndex]);
    if (Math.abs(change) < 20) continue;

    runs.push({ startEdge: runStartEdge, endEdge: edgeIndex - 1 });
    runStartEdge = edgeIndex;
  }
  runs.push({ startEdge: runStartEdge, endEdge: edgeCount - 1 });

  const steps = runs.map((run, index) => {
    const startIndex = run.startEdge;
    const endIndex = run.endEdge + 1;
    if (index === 0) {
      return {
        text: `Exit ${sourceName} and head ${getCompassDirection(bearings[run.startEdge])}.`,
        startIndex,
        endIndex
      };
    }

    const previousRun = runs[index - 1];
    const turn = getTurnText(getTurnAngle(bearings[previousRun.startEdge], bearings[run.startEdge]));
    const turnNode = graphNodesById.get(route.path[run.startEdge]);
    const isDestinationTurn = run.startEdge === edgeCount - 1;
    const instruction = isDestinationTurn
      ? `${turn} at ${destinationName}.`
      : (turnNode && turnNode.name ? `${turn} at ${turnNode.name}.` : `${turn} onto the main road.`);
    return { text: instruction, startIndex, endIndex };
  });

  steps.push({
    text: `Arrive at ${destinationName}.`,
    startIndex: edgeCount - 1,
    endIndex: edgeCount
  });
  return steps;
}

function formatWalkingDistance(meters) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

function formatWalkingTime(meters) {
  const seconds = Math.round(meters / WALKING_SPEED_METERS_PER_SECOND);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (!minutes) return `${seconds} sec`;
  return remainingSeconds ? `${minutes} min ${remainingSeconds} sec` : `${minutes} min`;
}

function highlightRouteSegment(route, step, button) {
  const points = route.coordinates
    .slice(step.startIndex, step.endIndex + 1)
    .map(({ x, y }) => `${x},${y}`)
    .join(" ");
  routeHighlightOutline.setAttribute("points", points);
  routeHighlightPath.setAttribute("points", points);
  routeOverlay.classList.toggle("has-highlight", step.endIndex > step.startIndex);
  routeInfoCard.querySelectorAll(".route-step-button").forEach(stepButton => {
    stepButton.setAttribute("aria-pressed", String(stepButton === button));
  });
}

function renderRouteInfo(route) {
  const sourceId = route.path[0];
  const destinationId = route.path[route.path.length - 1];
  const meters = route.totalPixels * SCALE_METERS_PER_PIXEL;
  const heading = document.createElement("h3");
  heading.textContent = "Route information";
  const endpoints = document.createElement("p");
  endpoints.className = "route-info-endpoints";
  endpoints.textContent = `${graphLocationLabel(sourceId)} → ${graphLocationLabel(destinationId)}`;

  const metrics = document.createElement("div");
  metrics.className = "route-metrics";
  for (const [label, value] of [
    ["Walking distance", formatWalkingDistance(meters)],
    ["Walking time", formatWalkingTime(meters)]
  ]) {
    const metric = document.createElement("div");
    metric.className = "route-metric";
    const metricLabel = document.createElement("span");
    metricLabel.textContent = label;
    const metricValue = document.createElement("strong");
    metricValue.textContent = value;
    metric.append(metricLabel, metricValue);
    metrics.append(metric);
  }

  const stepsList = document.createElement("ol");
  stepsList.className = "route-steps";
  buildTurnByTurnSteps(route).forEach((step, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = "route-step-button";
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    const number = document.createElement("span");
    number.className = "route-step-number";
    number.textContent = String(index + 1);
    const text = document.createElement("span");
    text.textContent = step.text;
    button.append(number, text);
    button.addEventListener("click", () => highlightRouteSegment(route, step, button));
    item.append(button);
    stepsList.append(item);
  });

  routeInfoCard.replaceChildren(heading, endpoints, metrics, stepsList);
  routeInfoCard.hidden = false;
}

function clearRoute() {
  routeToFit = null;
  routeOverlay.classList.remove("has-route");
  routeOverlay.classList.remove("has-highlight");
  routeOutline.setAttribute("points", "");
  routePath.setAttribute("points", "");
  routeHighlightOutline.setAttribute("points", "");
  routeHighlightPath.setAttribute("points", "");
  routeStart.removeAttribute("cx");
  routeStart.removeAttribute("cy");
  routeDestinationMarker.removeAttribute("transform");
  routeOutline.classList.remove("animate");
  routePath.classList.remove("animate");
  clearRouteButton.hidden = true;
  routeInfoCard.replaceChildren();
  routeInfoCard.hidden = true;
  zoom = 1;
  panX = 0;
  panY = 0;
  applyMapTransform();
}

function applyMapTransform() {
  const width = map.clientWidth;
  const height = map.clientHeight;
  if (!width || !height) return;

  const baseScale = Math.max(width / 1600, height / 1000);
  mapContent.style.transform = `translate(${panX}px, ${panY}px) scale(${baseScale * zoom})`;
}

function fitRoute(route) {
  const width = map.clientWidth;
  const height = map.clientHeight;
  if (!width || !height || !route.coordinates.length) return;

  const baseScale = Math.max(width / 1600, height / 1000);
  const xs = route.coordinates.map(point => point.x);
  const ys = route.coordinates.map(point => point.y);
  const destination = route.coordinates[route.coordinates.length - 1];
  const minX = Math.min(...xs) - 16;
  const maxX = Math.max(...xs) + 16;
  const minY = Math.min(...ys, destination.y - 24) - 16;
  const maxY = Math.max(...ys) + 16;
  const routeWidth = Math.max(1, maxX - minX) * baseScale;
  const routeHeight = Math.max(1, maxY - minY) * baseScale;
  const padding = 48;

  zoom = Math.max(.15, Math.min(
    3,
    (width - padding * 2) / routeWidth,
    (height - padding * 2) / routeHeight
  ));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  panX = -(centerX - 800) * baseScale * zoom;
  panY = -(centerY - 500) * baseScale * zoom;
  applyMapTransform();
}

function setSearch(value) {
  heroSearch.value = value;
  mapSearch.value = value;
  activeCategory = "All";
  document.querySelectorAll(".category-card").forEach(card => card.classList.remove("active"));
  renderLocations();
}

async function selectLocation(id, label = null) {
  const location = campusLocations.find(item => item.id === Number(id));
  if (!location) return;

  activeLocationId = location.id;
  renderLocations();
  document.querySelectorAll(".location-card").forEach(card => {
    const selected = card.dataset.id === id;
    card.classList.toggle("selected", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll(".marker").forEach(marker => marker.classList.toggle("selected", marker.dataset.id === id));
  detailCard.classList.remove("visible");
  detailCard.replaceChildren();
  const closeButton = document.createElement("button");
  closeButton.className = "detail-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close");
  closeButton.textContent = "×";
  const thumbnail = document.createElement("div");
  thumbnail.className = "detail-thumb";
  thumbnail.setAttribute("aria-hidden", "true");
  const content = document.createElement("div");
  content.className = "detail-copy";
  const heading = document.createElement("h3");
  heading.textContent = label || location.name;
  content.append(heading);
  addDetailField(content, "Building", location.building);
  addDetailField(content, "Floor", location.floor);
  addDetailField(content, "Description", location.description);
  addDetailField(content, "Directions", location.directions);

  try {
    const graphDestinationId = getGraphNodeId(location);
    const destinationId = graphDestinationId || `location-${location.id}`;
    const sourceId = routeSource.value;
    const { findRoute } = await routingModulePromise;
    if (!Array.from(routeDestinationSelect.options).some(option => option.value === destinationId)) {
      const option = document.createElement("option");
      option.value = destinationId;
      option.textContent = location.name;
      routeDestinationSelect.append(option);
    }
    routeDestinationSelect.value = destinationId;
    const route = graphDestinationId && sourceId ? findRoute(sourceId, graphDestinationId) : null;
    if (route) {
      drawRoute(route);
      routeResult.textContent = routeSummary(route, sourceId, graphDestinationId);
      routeResult.classList.add("has-route");
    } else {
      clearRoute();
      routeResult.textContent = !sourceId
        ? "Choose a starting point to find a route."
        : (graphDestinationId
          ? noRouteMessage(sourceId, destinationId)
          : `We couldn't find a route to ${location.name} yet. Please choose another destination.`);
      routeResult.classList.remove("has-route");
    }
  } catch (error) {
    console.error("Could not calculate a route to the selected location.", error);
    routeResult.textContent = `Routing unavailable: ${error.message}`;
    clearRoute();
  }

  detailCard.append(closeButton, thumbnail, content);
  closeButton.addEventListener("click", () => detailCard.classList.remove("visible"));
  requestAnimationFrame(() => detailCard.classList.add("visible"));
}

list.addEventListener("click", event => {
  const card = event.target.closest(".location-card[data-id]");
  if (card) selectLocation(card.dataset.id);
});

markers.addEventListener("click", event => {
  const marker = event.target.closest(".marker");
  if (marker) selectLocation(marker.dataset.id, marker.dataset.label);
});

routeSource.addEventListener("change", renderRoute);
routeDestinationSelect.addEventListener("change", renderRoute);
document.getElementById("swapRoute").addEventListener("click", () => {
  const source = routeSource.value;
  routeSource.value = routeDestinationSelect.value;
  routeDestinationSelect.value = source;
  renderRoute();
});
document.getElementById("routeForm").addEventListener("submit", event => {
  event.preventDefault();
  renderRoute();
});
clearRouteButton.addEventListener("click", () => {
  clearRoute();
  routeResult.textContent = "Route cleared.";
  routeResult.classList.remove("has-route");
});

heroSearch.addEventListener("input", () => {
  searchResult.hidden = true;
  voiceStatus.hidden = true;
  setSearch(heroSearch.value);
});
mapSearch.addEventListener("input", () => {
  searchResult.hidden = true;
  heroSearch.value = mapSearch.value;
  activeCategory = "All";
  document.querySelectorAll(".category-card").forEach(card => card.classList.remove("active"));
  renderLocations();
});

document.getElementById("searchForm").addEventListener("submit", event => {
  event.preventDefault();
  searchForLocation(heroSearch.value);
});

clearSearch.addEventListener("click", () => {
  searchResult.hidden = true;
  voiceStatus.hidden = true;
  setSearch("");
  mapSearch.focus();
});

document.querySelectorAll(".category-card").forEach(card => {
  card.addEventListener("click", () => {
    activeCategory = activeCategory === card.dataset.category ? "All" : card.dataset.category;
    mapSearch.value = "";
    heroSearch.value = "";
    document.querySelectorAll(".category-card").forEach(item => item.classList.toggle("active", item === card && activeCategory !== "All"));
    renderLocations();
    document.getElementById("campus-map").scrollIntoView({ behavior: "smooth" });
  });
});

function changeZoom(delta) {
  const previousZoom = zoom;
  zoom = Math.max(.15, Math.min(3, zoom + delta));
  const factor = zoom / previousZoom;
  panX *= factor;
  panY *= factor;
  applyMapTransform();
}

document.getElementById("zoomIn").addEventListener("click", () => changeZoom(.1));
document.getElementById("zoomOut").addEventListener("click", () => changeZoom(-.1));

const mapPointers = new Map();
let mapGesture = null;

function getPointerPair() {
  return Array.from(mapPointers.values()).slice(0, 2);
}

function startMapGesture() {
  if (mapPointers.size >= 2) {
    const [first, second] = getPointerPair();
    const rect = map.getBoundingClientRect();
    const midpointX = (first.x + second.x) / 2 - rect.left - rect.width / 2;
    const midpointY = (first.y + second.y) / 2 - rect.top - rect.height / 2;
    mapGesture = {
      type: "pinch",
      distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
      zoom,
      anchorX: (midpointX - panX) / zoom,
      anchorY: (midpointY - panY) / zoom
    };
    return;
  }

  const [pointer] = mapPointers.values();
  if (pointer) {
    mapGesture = { type: "pan", x: pointer.x, y: pointer.y, panX, panY };
  }
}

map.addEventListener("pointerdown", event => {
  if (event.target.closest(".map-controls, .route-info-card, .detail-card, button, a, input, select")) return;
  map.setPointerCapture(event.pointerId);
  mapPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  map.classList.add("dragging");
  startMapGesture();
});

map.addEventListener("pointermove", event => {
  if (!mapPointers.has(event.pointerId)) return;
  mapPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (mapPointers.size >= 2 && mapGesture && mapGesture.type === "pinch") {
    const [first, second] = getPointerPair();
    const rect = map.getBoundingClientRect();
    const distance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
    zoom = Math.max(.15, Math.min(3, mapGesture.zoom * distance / mapGesture.distance));
    panX = (first.x + second.x) / 2 - rect.left - rect.width / 2 - mapGesture.anchorX * zoom;
    panY = (first.y + second.y) / 2 - rect.top - rect.height / 2 - mapGesture.anchorY * zoom;
  } else if (mapGesture && mapGesture.type === "pan") {
    const pointer = mapPointers.get(event.pointerId);
    panX = mapGesture.panX + pointer.x - mapGesture.x;
    panY = mapGesture.panY + pointer.y - mapGesture.y;
  }

  applyMapTransform();
});

function finishMapGesture(event) {
  mapPointers.delete(event.pointerId);
  if (mapPointers.size) {
    startMapGesture();
  } else {
    mapGesture = null;
    map.classList.remove("dragging");
  }
}

map.addEventListener("pointerup", finishMapGesture);
map.addEventListener("pointercancel", finishMapGesture);

document.getElementById("locate").addEventListener("click", () => {
  clearRoute();
  routeResult.textContent = "Choose a starting point and destination to get a route.";
  routeResult.classList.remove("has-route");
  activeLocationId = null;
  renderLocations();
  detailCard.classList.remove("visible");
});

window.addEventListener("resize", () => {
  if (routeToFit) fitRoute(routeToFit);
  else applyMapTransform();
});

renderEmergencyContacts();
renderLocations();
applyMapTransform();
