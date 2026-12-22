/* Iru — irulansb.github.io
 * Optional live data and an anonymous daily visit counter, powered by the
 * separate iru-api Worker. Empty apiBaseUrl in api-config.json disables both
 * and leaves the static page untouched. No cookies, no personal data.
 */
(function () {
  "use strict";

  var CONFIG_URL = "api-config.json";
  var TIMEOUT_MS = 3000;
  var HIT_KEY_PREFIX = "iru.site.hit.";
  var ATLAS_SITE_URL = "https://irulansb.github.io/siralim-atlas/";

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function localDateKey(date) {
    return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
  }

  function textValue(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function numberValue(value) {
    if (typeof value === "number" && isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "" && isFinite(Number(value))) return Number(value);
    return null;
  }

  function countValue(value) {
    var n = numberValue(value);
    if (n === null || n < 0) return null;
    return Math.floor(n);
  }

  function httpUrl(value, base) {
    var raw = textValue(value);
    if (!raw) return null;
    try {
      var url = new URL(raw, base || window.location.href);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      return url.href;
    } catch (_) {
      return null;
    }
  }

  function readStorage(key) {
    try {
      return { ok: true, value: window.localStorage.getItem(key) };
    } catch (_) {
      return { ok: false, value: null };
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  async function fetchJson(url, options) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = null;
    var opts = Object.assign({
      cache: "no-store",
      credentials: "omit",
      headers: { Accept: "application/json" }
    }, options || {});
    if (controller) {
      opts.signal = controller.signal;
      timer = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);
    }
    try {
      var response = await fetch(url, opts);
      if (!response.ok) return null;
      return await response.json();
    } catch (_) {
      return null;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  async function readConfig() {
    var config = await fetchJson(CONFIG_URL);
    var raw = config && textValue(config.apiBaseUrl);
    if (!raw) return null;
    var base = raw.replace(/\/+$/, "");
    try {
      var parsed = new URL(base);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    } catch (_) {
      return null;
    }
    return base;
  }

  function formatDate(value) {
    var raw = textValue(value);
    if (!raw) return null;
    var date = new Date(raw);
    if (isNaN(date.getTime())) return null;
    try {
      return {
        text: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC"
        }).format(date),
        iso: date.toISOString()
      };
    } catch (_) {
      return { text: date.toISOString().slice(0, 10), iso: date.toISOString() };
    }
  }

  function findProject(projects, id) {
    if (!projects) return null;
    if (Array.isArray(projects)) {
      for (var i = 0; i < projects.length; i += 1) {
        var item = projects[i];
        if (item && (item.id === id || item.slug === id || item.key === id)) return item;
      }
      return null;
    }
    if (typeof projects === "object") {
      if (projects[id]) return projects[id];
      var keys = Object.keys(projects);
      for (var j = 0; j < keys.length; j += 1) {
        var candidate = projects[keys[j]];
        if (candidate && candidate.id === id) return candidate;
      }
    }
    return null;
  }

  function atlasShareUrl(project, build) {
    var provided = httpUrl(build.url, ATLAS_SITE_URL);
    if (provided) return provided;
    var slug = textValue(build.slug);
    if (!slug) return null;
    var base = httpUrl(project.homepageUrl, ATLAS_SITE_URL) || ATLAS_SITE_URL;
    try {
      var url = new URL(base);
      url.hash = "";
      url.search = "";
      if (url.pathname.slice(-1) !== "/") url.pathname += "/";
      return url.href + "#/?shared=" + encodeURIComponent(slug);
    } catch (_) {
      return null;
    }
  }

  function makeLiveBadge() {
    var badge = document.createElement("span");
    badge.className = "live-badge";
    var dot = document.createElement("span");
    dot.className = "live-dot";
    dot.setAttribute("aria-hidden", "true");
    badge.appendChild(dot);
    badge.appendChild(document.createTextNode("Live"));
    return badge;
  }

  function hydrateCard(card, project) {
    var live = card.querySelector("[data-card-live]");
    if (!live) return;
    while (live.firstChild) live.removeChild(live.firstChild);
    live.hidden = true;

    var release = project.latestRelease && typeof project.latestRelease === "object" ? project.latestRelease : null;
    var tag = release ? textValue(release.tag) : "";
    var releaseUrl = release ? httpUrl(release.url) : null;
    var releaseName = release ? textValue(release.name) : "";
    var updated = formatDate(project.updatedAt) || (release ? formatDate(release.publishedAt) : null);

    if (tag || updated) {
      var row = document.createElement("div");
      row.className = "live-row";
      row.appendChild(makeLiveBadge());

      if (tag) {
        var chip = releaseUrl ? document.createElement("a") : document.createElement("span");
        chip.className = "version-chip";
        chip.textContent = tag;
        chip.title = releaseName ? releaseName + " — latest release" : "Latest release";
        if (releaseUrl) {
          chip.href = releaseUrl;
          chip.rel = "noopener";
          chip.setAttribute("aria-label", "Latest release: " + tag + (releaseName ? " — " + releaseName : ""));
        }
        row.appendChild(chip);
      }

      if (updated) {
        var updatedEl = document.createElement("span");
        updatedEl.className = "updated";
        updatedEl.appendChild(document.createTextNode("Updated "));
        var time = document.createElement("time");
        time.dateTime = updated.iso;
        time.textContent = updated.text;
        updatedEl.appendChild(time);
        row.appendChild(updatedEl);
      }

      live.appendChild(row);
    }

    var build = project.topVotedBuild && typeof project.topVotedBuild === "object" ? project.topVotedBuild : null;
    if (build && card.getAttribute("data-project-id") === "atlas") {
      var name = textValue(build.name);
      var up = numberValue(build.up);
      var down = numberValue(build.down);
      var net = numberValue(build.net);
      if (net === null && up !== null && down !== null) net = up - down;
      if (name && net !== null) {
        var shareUrl = atlasShareUrl(project, build);
        var voted = shareUrl ? document.createElement("a") : document.createElement("span");
        voted.className = "top-voted";
        voted.textContent = "Top voted: " + name + " · " + Math.trunc(net) + " votes";
        if (shareUrl) {
          voted.href = shareUrl;
          voted.rel = "noopener";
        }
        var specName = textValue(build.specName);
        var titleBits = [];
        if (specName) titleBits.push(specName);
        if (up !== null && down !== null) titleBits.push(Math.trunc(up) + " up, " + Math.trunc(down) + " down");
        if (titleBits.length) voted.title = titleBits.join(" · ");
        live.appendChild(voted);
      }
    }

    if (live.childNodes.length > 0) live.hidden = false;
  }

  async function loadSummary(base) {
    var data = await fetchJson(base + "/v1/site/summary?");
    if (!data || data.ok !== true) return;
    var cards = document.querySelectorAll("[data-project-id]");
    for (var i = 0; i < cards.length; i += 1) {
      var card = cards[i];
      var project = findProject(data.projects, card.getAttribute("data-project-id"));
      if (project) hydrateCard(card, project);
    }
  }

  function renderCount(today, total) {
    var countEl = document.querySelector("[data-visit-count]");
    if (!countEl) return;
    countEl.textContent = today + " visits today · " + total + " total";
    countEl.hidden = false;
    var note = document.querySelector("[data-privacy-note]");
    if (note) {
      note.textContent = "© 2026 Iru · Static site, no trackers, no cookies; anonymous daily visit counts.";
    }
  }

  function renderStoredCount(raw) {
    if (!raw) return;
    try {
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return;
      var today = countValue(saved.today);
      var total = countValue(saved.total);
      if (today !== null && total !== null) renderCount(today, total);
    } catch (_) {}
  }

  async function loadCounter(base) {
    var key = HIT_KEY_PREFIX + localDateKey(new Date());
    var stored = readStorage(key);
    if (!stored.ok) return;
    if (stored.value !== null) {
      renderStoredCount(stored.value);
      return;
    }
    // Claim today's single attempt before the request so reloads and parallel
    // tabs cannot send a second hit on the same local calendar day.
    if (!writeStorage(key, JSON.stringify({ pending: true }))) return;

    var data = await fetchJson(base + "/v1/site/hit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ path: "/" })
    });
    if (!data || data.ok !== true) return;
    var today = countValue(data.today);
    var total = countValue(data.total);
    if (today === null || total === null) return;
    writeStorage(key, JSON.stringify({ today: today, total: total }));
    renderCount(today, total);
  }

  async function init() {
    var base = await readConfig();
    if (!base) return;
    loadSummary(base).catch(function () {});
    loadCounter(base).catch(function () {});
  }

  init().catch(function () {});
})();
