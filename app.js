(function () {
  "use strict";

  var SESSION_KEY = "motion.sessions";
  var SETTINGS_KEY = "motion.settings";
  var state = {
    running: false,
    paused: false,
    distance: 0,
    elapsedBeforePause: 0,
    startedAt: 0,
    pausedAt: 0,
    speedMps: 0,
    maxSpeedMps: 0,
    lastPosition: null,
    watchId: null,
    timerId: null,
    accelSamples: [],
    settings: loadSettings()
  };

  var elements = {};
  [
    "status-pill", "sensor-status", "speed-value", "speed-unit", "distance-value",
    "distance-unit", "time-value", "average-value", "average-unit", "start-button",
    "reset-button", "history-list", "clear-history", "settings-button",
    "settings-dialog", "speed-unit-select", "history-toggle"
  ].forEach(function (id) {
    elements[id] = document.getElementById(id);
  });

  function loadSettings() {
    try {
      return Object.assign({ unit: "kmh", history: true }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"));
    } catch (_) {
      return { unit: "kmh", history: true };
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  }

  function loadSessions() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveSession(session) {
    if (!state.settings.history) return;
    var sessions = loadSessions();
    sessions.unshift(session);
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessions.slice(0, 50)));
  }

  function formatTime(milliseconds) {
    var totalSeconds = Math.floor(milliseconds / 1000);
    var hours = Math.floor(totalSeconds / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map(function (value) {
      return String(value).padStart(2, "0");
    }).join(":");
  }

  function elapsedMilliseconds() {
    if (!state.running) return state.elapsedBeforePause;
    if (state.paused) return state.elapsedBeforePause;
    return state.elapsedBeforePause + (Date.now() - state.startedAt);
  }

  function haversineMeters(a, b) {
    var earthRadius = 6371000;
    var lat1 = a.latitude * Math.PI / 180;
    var lat2 = b.latitude * Math.PI / 180;
    var deltaLat = (b.latitude - a.latitude) * Math.PI / 180;
    var deltaLon = (b.longitude - a.longitude) * Math.PI / 180;
    var h = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2)
      + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);
    return 2 * earthRadius * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function setStatus(label, type) {
    elements["status-pill"].className = "status-pill " + (type || "");
    elements["status-pill"].innerHTML = "<i></i> " + label;
  }

  function displaySpeed(mps) {
    if (state.settings.unit === "ms") {
      elements["speed-value"].textContent = String(Math.round(mps));
      elements["speed-unit"].textContent = "m/s";
      elements["average-unit"].textContent = "m/s";
      var average = elapsedMilliseconds() > 0 ? state.distance / (elapsedMilliseconds() / 1000) : 0;
      elements["average-value"].textContent = String(Math.round(average));
    } else {
      var kmh = mps * 3.6;
      elements["speed-value"].textContent = String(Math.round(kmh));
      elements["speed-unit"].textContent = "km/h";
      elements["average-unit"].textContent = "km/h";
      var averageKmh = elapsedMilliseconds() > 0 ? (state.distance / 1000) / (elapsedMilliseconds() / 3600000) : 0;
      elements["average-value"].textContent = String(Math.round(averageKmh));
    }
  }

  function updateDisplay() {
    var elapsed = elapsedMilliseconds();
    displaySpeed(state.speedMps);
    elements["distance-value"].textContent = state.distance >= 1000
      ? (state.distance / 1000).toFixed(2)
      : String(Math.round(state.distance));
    elements["distance-unit"].textContent = state.distance >= 1000 ? "km" : "m";
    elements["time-value"].textContent = formatTime(elapsed);
  }

  function updateRing() {
    var maxMps = state.settings.unit === "ms" ? 20 : 180 / 3.6;
    var percent = Math.max(0, Math.min(1, state.speedMps / maxMps));
    elements["speed-value"].parentElement.parentElement.style.background =
      "radial-gradient(circle, #fff 58%, transparent 59%), conic-gradient(#20c7a2 " +
      (percent * 360).toFixed(0) + "deg, #edf2f5 0deg)";
  }

  function requestMotionPermission() {
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      DeviceMotionEvent.requestPermission().catch(function () {});
    }
  }

  function startMotion() {
    if (!("DeviceMotionEvent" in window)) {
      elements["sensor-status"].textContent = "GPS seul";
      return;
    }
    requestMotionPermission();
    window.addEventListener("devicemotion", handleMotion, true);
  }

  function handleMotion(event) {
    if (!state.running || state.paused) return;
    var acceleration = event.accelerationIncludingGravity;
    if (!acceleration) return;
    var magnitude = Math.sqrt(
      (acceleration.x || 0) * (acceleration.x || 0) +
      (acceleration.y || 0) * (acceleration.y || 0) +
      (acceleration.z || 0) * (acceleration.z || 0)
    );
    state.accelSamples.push(magnitude);
    if (state.accelSamples.length > 20) state.accelSamples.shift();
  }

  function startGeolocation() {
    if (!navigator.geolocation) {
      elements["sensor-status"].textContent = "GPS indisponible";
      return;
    }
    state.watchId = navigator.geolocation.watchPosition(handlePosition, handleLocationError, {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 10000
    });
  }

  function handlePosition(position) {
    if (!state.running || state.paused) return;
    var coords = position.coords;
    if (coords.accuracy > 35) {
      elements["sensor-status"].textContent = "Signal GPS faible";
      return;
    }

    var point = { latitude: coords.latitude, longitude: coords.longitude };
    if (state.lastPosition) {
      var step = haversineMeters(state.lastPosition, point);
      var elapsed = Math.max(1, (position.timestamp - state.lastPosition.timestamp) / 1000);
      if (step > 1.5 && elapsed > 0) {
        state.distance += step;
        var gpsSpeed = typeof coords.speed === "number" && coords.speed >= 0
          ? coords.speed
          : step / elapsed;

        // Use accelerometer variation only to stabilize abrupt GPS readings.
        var accelVariance = state.accelSamples.length
          ? state.accelSamples.reduce(function (sum, value, index, array) {
              var mean = array.reduce(function (a, b) { return a + b; }, 0) / array.length;
              return sum + Math.abs(value - mean);
            }, 0) / state.accelSamples.length
          : 0;
        var stability = Math.max(0, Math.min(1, accelVariance / 2));
        state.speedMps = gpsSpeed * (0.9 + stability * 0.1);
        state.maxSpeedMps = Math.max(state.maxSpeedMps, state.speedMps);
        elements["sensor-status"].textContent = "GPS + mouvement";
        updateRing();
      }
    }
    state.lastPosition = {
      latitude: point.latitude,
      longitude: point.longitude,
      timestamp: position.timestamp
    };
    updateDisplay();
  }

  function handleLocationError(error) {
    var messages = {
      1: "Autorisation GPS refusée",
      2: "Position indisponible",
      3: "Recherche GPS"
    };
    elements["sensor-status"].textContent = messages[error.code] || "GPS indisponible";
  }

  function pauseSession() {
    state.elapsedBeforePause = elapsedMilliseconds();
    state.paused = true;
    state.pausedAt = Date.now();
    state.lastPosition = null;
    setStatus("En pause", "paused");
    elements["start-button"].classList.remove("running");
    elements["start-button"].innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg> Reprendre';
  }

  function resumeSession() {
    state.paused = false;
    state.startedAt = Date.now();
    state.lastPosition = null;
    setStatus("En mouvement", "running");
    elements["start-button"].classList.add("running");
    elements["start-button"].innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7V5Zm6 0h4v14h-4V5Z"/></svg> Pause';
  }

  function startSession() {
    if (!state.running) {
      state.running = true;
      state.paused = false;
      state.startedAt = Date.now();
      state.elapsedBeforePause = 0;
      state.lastPosition = null;
      state.accelSamples = [];
      setStatus("En mouvement", "running");
      elements["start-button"].classList.add("running");
      elements["start-button"].innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7V5Zm6 0h4v14h-4V5Z"/></svg> Pause';
      elements["reset-button"].disabled = false;
      startGeolocation();
      startMotion();
    } else if (state.paused) {
      resumeSession();
    } else {
      pauseSession();
    }
  }

  function stopAndSave() {
    var elapsed = elapsedMilliseconds();
    if (elapsed >= 1000) {
      saveSession({
        date: new Date().toISOString(),
        distance: state.distance,
        elapsed: elapsed,
        maxSpeedMps: state.maxSpeedMps
      });
    }
  }

  function resetSession() {
    if (state.running) stopAndSave();
    if (state.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(state.watchId);
    }
    window.removeEventListener("devicemotion", handleMotion, true);
    state.running = false;
    state.paused = false;
    state.distance = 0;
    state.elapsedBeforePause = 0;
    state.startedAt = 0;
    state.speedMps = 0;
    state.maxSpeedMps = 0;
    state.lastPosition = null;
    setStatus("Prêt", "");
    elements["sensor-status"].textContent = "GPS en attente";
    elements["start-button"].classList.remove("running");
    elements["start-button"].innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z"/></svg> Démarrer';
    elements["reset-button"].disabled = true;
    updateRing();
    updateDisplay();
    renderHistory();
  }

  function renderHistory() {
    var sessions = loadSessions();
    if (!sessions.length) {
      elements["history-list"].innerHTML = '<p class="empty-state">Aucune session enregistrée</p>';
      return;
    }
    elements["history-list"].innerHTML = sessions.map(function (session) {
      var date = new Date(session.date);
      var distanceText = session.distance >= 1000
        ? (session.distance / 1000).toFixed(2) + " km"
        : Math.round(session.distance) + " m";
      return '<article class="history-card">' +
        '<div><strong>' + distanceText + '</strong><small>' +
        date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) +
        '</small></div><div class="history-metrics">' + formatTime(session.elapsed) + '</div></article>';
    }).join("");
  }

  elements["start-button"].addEventListener("click", startSession);
  elements["reset-button"].addEventListener("click", resetSession);
  elements["clear-history"].addEventListener("click", function () {
    localStorage.removeItem(SESSION_KEY);
    renderHistory();
  });
  elements["settings-button"].addEventListener("click", function () {
    elements["speed-unit-select"].value = state.settings.unit;
    elements["history-toggle"].checked = state.settings.history;
    elements["settings-dialog"].showModal();
  });
  elements["speed-unit-select"].addEventListener("change", function () {
    state.settings.unit = this.value;
    saveSettings();
    updateDisplay();
  });
  elements["history-toggle"].addEventListener("change", function () {
    state.settings.history = this.checked;
    saveSettings();
  });

  state.timerId = window.setInterval(function () {
    if (state.running) {
      updateDisplay();
      if (!state.paused && Date.now() - state.startedAt >= 600000) {
        // The long-running session is kept in memory and remains available offline.
      }
    }
  }, 250);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }

  renderHistory();
  updateDisplay();
})();
