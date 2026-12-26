(function () {
  "use strict";

  var DB_NAME = "happishows-library";
  var DB_VERSION = 1;
  var PROFILE_KEY = "happishows.profiles.v1";
  var AUTOPLAY_KEY = "happishows.autoplay.v1.";
  var LAPTOP_SERIES_KEY = "happishows.laptop-series.v1.";
  var NEXT_EPISODE_DELAY = 5;
  var INTRO_MS = 4200;
  var PARENT_PICKS = [
    { path: "/watch?v=aT87HlqxbhQ", title: "Christmas with Bluey" },
    { path: "/watch?v=PoplOSamHl8", title: "Bluey’s Quest for the Gold Pen" },
    { path: "/watch?v=RHg5rvUxC5I", title: "Little Lunch: The Nightmare Before Graduation" },
    { path: "/watch?v=fOBKgiGEvH8", title: "Little Lunch: The Kiss Chasey Oval" },
    { path: "/watch?v=WauK8vcsPkQ", title: "The Inbestigators Cast Q&A" },
    { path: "/shorts/8duK82xIQnw", title: "How The Inbestigators Was Made" },
    { path: "/watch?v=nJIX1FXCj5I", title: "Maudie’s Funniest Moments in The Inbestigators" },
    { path: "/watch?v=z9Ug-3qhrwY", title: "Studio Ghibli Nature Loop" }
  ];
  var AVATARS = [
    { id: "rocket", emoji: "🚀", label: "Rocket", color: "#304b78" },
    { id: "fox", emoji: "🦊", label: "Fox", color: "#7a3c24" },
    { id: "robot", emoji: "🤖", label: "Robot", color: "#3f5362" },
    { id: "planet", emoji: "🪐", label: "Ringed planet", color: "#4d3f79" },
    { id: "owl", emoji: "🦉", label: "Owl", color: "#705234" },
    { id: "alien", emoji: "👽", label: "Friendly alien", color: "#365f4a" }
  ];
  var SEASON_COLOURS = [
    { id: "lime", label: "Happi green", accent: "#9cf47a", tint: "#253928" },
    { id: "sky", label: "Sky blue", accent: "#89dfff", tint: "#203743" },
    { id: "violet", label: "Violet", accent: "#cfb5ff", tint: "#36304a" },
    { id: "gold", label: "Gold", accent: "#ffe189", tint: "#42361e" },
    { id: "coral", label: "Coral", accent: "#ffb0a8", tint: "#462d2b" },
    { id: "mint", label: "Mint", accent: "#8befcd", tint: "#1e3933" }
  ];
  var SEASON_EMOJIS = [
    { symbol: "🎬", label: "Movie" },
    { symbol: "🚀", label: "Rocket" },
    { symbol: "🪐", label: "Planet" },
    { symbol: "🦊", label: "Fox" },
    { symbol: "🦖", label: "Dinosaur" },
    { symbol: "🌈", label: "Rainbow" },
    { symbol: "🌊", label: "Wave" },
    { symbol: "⚡", label: "Lightning" },
    { symbol: "⭐", label: "Star" }
  ];
  /* The teaser below is a hard-coded "coming soon" card, there so the shelves
     are not bare before anything has been made. Once a real production of the
     same name exists — imported from the laptop, say — the teaser becomes a
     second card with the same title that cannot be played, and it is the
     bigger and more obvious of the two. So it stands down as soon as the real
     one turns up, and each thing appears once. */
  var HOUSE_MOVIE_SRC = "movie.mp4";

  /* The hub used to carry a separate page for the family's own mini movie,
     and its whole trick was that you dropped movie.mp4 in beside it and it
     appeared. The page has gone, but the trick was the useful part of it,
     so HappiShows does it now: a real video file sitting next to these
     pages turns up in Movies, ready to play, with nothing to import.

     A few stray bytes is not a film, so a placeholder file is ignored
     rather than offered as something to watch and then failing. */
  var houseMovieLookup = null;
  function houseMovie() {
    /* Asked once per visit rather than on every screen: the answer cannot
       change while the page is open, and a file that is not there should
       not cost a request each time he taps between Home and Movies. */
    if (!houseMovieLookup) houseMovieLookup = findHouseMovie();
    return houseMovieLookup;
  }
  async function findHouseMovie() {
    try {
      var head = await fetch(HOUSE_MOVIE_SRC, { method: "HEAD", cache: "no-store" });
      if (!head.ok) return null;
      var size = Number(head.headers.get("content-length"));
      if (size > 0 && size < 1024) return null;
      return {
        id: "house-movie",
        type: "movie",
        title: "The Movie",
        story: "A mini movie, made at Pixel Planet.",
        creatorName: "Pixel Planet",
        releaseStatus: "available",
        published: true,
        houseSrc: HOUSE_MOVIE_SRC
      };
    } catch (error) {
      return null;   /* opened straight off the disk with no server: leave it out */
    }
  }

  function normaliseTitle(title) {
    return String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  }
  function realVersionOf(productions) {
    var same = normaliseTitle(FEATURED.title);
    return (productions || []).filter(function (production) {
      return production && !production.placeholder && normaliseTitle(production.title) === same;
    })[0] || null;
  }
  function featuredCard(productions) {
    return realVersionOf(productions) ? [] : [FEATURED];
  }

  var FEATURED = {
    id: "two-explorers-adventures",
    type: "movie",
    title: "Two Explorers' Adventures",
    story: "Two brilliant explorers. One enormous universe. Their first HappiShows adventure is getting ready for its big premiere.",
    creatorName: "Two Explorers",
    releaseStatus: "coming",
    original: true,
    placeholder: true,
    published: true
  };

  var state = {
    db: null,
    dbError: null,
    profiles: [],
    profile: null,
    profileDay: null,
    route: "home",
    routeOptions: {},
    jumpToParentPicks: window.location.hash === "#parent-picks",
    seriesTransfer: cleanSeriesTransferCode(new URLSearchParams(window.location.search).get("series-transfer")),
    seriesWatch: cleanSeriesTransferCode(new URLSearchParams(window.location.search).get("series-watch")),
    importingSeries: false,
    renderToken: 0,
    urls: new Set(),
    introTimer: null,
    toastTimer: null
  };

  var shell = document.getElementById("app-shell");
  var main = document.getElementById("main-view");
  var topbar = document.getElementById("topbar");
  var mobileNav = document.getElementById("mobile-nav");
  var profileChip = document.getElementById("profile-chip");
  var modalLayer = document.getElementById("modal-layer");
  var toastNode = document.getElementById("toast");

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = text;
    return element;
  }

  function action(label, className, handler) {
    var button = make("button", className, label);
    button.type = "button";
    if (handler) button.addEventListener("click", handler);
    return button;
  }

  function id(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return prefix + "-" + window.crypto.randomUUID();
    }
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function readJSON(key, fallback) {
    try {
      var value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      showToast("This browser could not save that change. Check private-browsing or storage settings.");
      return false;
    }
  }

  function avatarFor(avatarId) {
    return AVATARS.find(function (avatar) { return avatar.id === avatarId; }) || AVATARS[0];
  }

  function avatarNode(profile, sizeClass) {
    var avatar = avatarFor(profile && profile.avatar);
    var node = make("span", sizeClass || "avatar-small", avatar.emoji);
    node.style.setProperty("--avatar-bg", avatar.color);
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", avatar.label);
    return node;
  }

  function fictionalAddress(name) {
    var slug = String(name || "filmmaker").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") || "filmmaker";
    return slug + "@happishows.invalid";
  }

  function formatRuntime(seconds) {
    if (!seconds || !isFinite(seconds)) return "";
    var mins = Math.max(1, Math.round(seconds / 60));
    if (mins < 60) return mins + " min";
    return Math.floor(mins / 60) + "h " + (mins % 60) + "m";
  }

  function productionTypeLabel(production) {
    if (production.type === "series") return "Series";
    if (production.type === "slides") return "Slide Movie";
    return "Movie";
  }

  function productionTypeIcon(production) {
    if (production.type === "series") return "▤";
    if (production.type === "slides") return "▧";
    return "☻";
  }

  function releaseUrls() {
    state.urls.forEach(function (url) {
      try { URL.revokeObjectURL(url); } catch (error) { /* no-op */ }
    });
    state.urls.clear();
  }

  function objectUrl(blob) {
    var url = URL.createObjectURL(blob);
    state.urls.add(url);
    return url;
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB is not available in this browser."));
        return;
      }
      var request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains("productions")) {
          var productions = db.createObjectStore("productions", { keyPath: "id" });
          productions.createIndex("creatorId", "creatorId", { unique: false });
          productions.createIndex("type", "type", { unique: false });
        }
        if (!db.objectStoreNames.contains("media")) {
          db.createObjectStore("media", { keyPath: "key" });
        }
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("Could not open the local library.")); };
      request.onblocked = function () { reject(new Error("The local library is open in another tab. Close it and try again.")); };
    });
  }

  function requestPromise(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function transactionDone(transaction) {
    return new Promise(function (resolve, reject) {
      transaction.oncomplete = function () { resolve(); };
      transaction.onerror = function () { reject(transaction.error); };
      transaction.onabort = function () { reject(transaction.error || new Error("The save was cancelled.")); };
    });
  }

  async function allProductions() {
    if (!state.db) return [];
    try {
      var transaction = state.db.transaction("productions", "readonly");
      var result = await requestPromise(transaction.objectStore("productions").getAll());
      return result.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    } catch (error) {
      state.dbError = error;
      return [];
    }
  }

  async function getProduction(productionId) {
    if (!state.db) return null;
    var transaction = state.db.transaction("productions", "readonly");
    return requestPromise(transaction.objectStore("productions").get(productionId));
  }

  async function getMedia(key) {
    if (!state.db || !key) return null;
    try {
      var transaction = state.db.transaction("media", "readonly");
      return await requestPromise(transaction.objectStore("media").get(key));
    } catch (error) {
      return null;
    }
  }

  async function saveProduction(record, mediaUpdates) {
    if (!state.db) throw new Error("The on-device studio is unavailable in this browser.");
    var transaction = state.db.transaction(["productions", "media"], "readwrite");
    transaction.objectStore("productions").put(record);
    (mediaUpdates || []).forEach(function (media) {
      if (media && media.blob) transaction.objectStore("media").put(media);
    });
    await transactionDone(transaction);
  }

  function mediaKeysFor(production) {
    var keys = [];
    if (production.coverKey) keys.push(production.coverKey);
    if (production.videoKey) keys.push(production.videoKey);
    if (production.documentKey) keys.push(production.documentKey);
    (production.episodes || []).forEach(function (episode) {
      if (episode.videoKey) keys.push(episode.videoKey);
    });
    return Array.from(new Set(keys));
  }

  async function removeProduction(production) {
    if (!state.db) return;
    var transaction = state.db.transaction(["productions", "media"], "readwrite");
    transaction.objectStore("productions").delete(production.id);
    mediaKeysFor(production).forEach(function (key) {
      transaction.objectStore("media").delete(key);
    });
    await transactionDone(transaction);
    removeProgress(production.id);
  }

  function friendlyStorageError(error) {
    var name = error && error.name ? error.name : "";
    if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
      return "That file is too large for the space this browser has available. Try smaller local media, or export a backup and remove older productions.";
    }
    return "HappiShows could not save this production on this device. Check browser storage settings and available space, then try again.";
  }

  function progressKey() {
    return "happishows.progress.v1." + (state.profile ? state.profile.id : "none");
  }

  function readProgress() {
    return readJSON(progressKey(), {});
  }

  function saveProgress(productionId, value) {
    var progress = readProgress();
    progress[productionId] = value;
    writeJSON(progressKey(), progress);
  }

  function removeProgress(productionId) {
    var progress = readProgress();
    delete progress[productionId];
    writeJSON(progressKey(), progress);
  }

  function setupIntro() {
    var intro = document.getElementById("brand-intro");
    var skip = document.getElementById("intro-skip");
    function finish(event) {
      if (event) event.stopPropagation();
      clearTimeout(state.introTimer);
      intro.classList.add("is-leaving");
      window.setTimeout(function () {
        intro.hidden = true;
        intro.classList.remove("is-leaving");
      }, 570);
    }
    intro.addEventListener("click", finish);
    skip.addEventListener("click", finish);
    state.finishIntro = finish;
    state.introTimer = window.setTimeout(finish, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 700 : INTRO_MS);
  }

  function replayIntro() {
    var intro = document.getElementById("brand-intro");
    clearTimeout(state.introTimer);
    intro.hidden = false;
    intro.classList.remove("is-leaving");
    void intro.offsetWidth;
    state.introTimer = window.setTimeout(function () { state.finishIntro(); }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 700 : INTRO_MS);
  }

  function showToast(message, duration) {
    clearTimeout(state.toastTimer);
    toastNode.textContent = message;
    toastNode.hidden = false;
    state.toastTimer = window.setTimeout(function () { toastNode.hidden = true; }, duration || 3400);
  }

  function openModal(build, wide) {
    modalLayer.textContent = "";
    var modal = make("section", "modal" + (wide ? " modal-wide" : ""));
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    build(modal);
    modalLayer.appendChild(modal);
    modalLayer.hidden = false;
    var first = $("input, button, textarea, select", modal);
    if (first) window.setTimeout(function () { first.focus(); }, 0);
    function onKey(event) {
      if (event.key === "Escape") closeModal();
    }
    modalLayer._keyHandler = onKey;
    document.addEventListener("keydown", onKey);
  }

  function closeModal() {
    if (modalLayer._keyHandler) document.removeEventListener("keydown", modalLayer._keyHandler);
    modalLayer._keyHandler = null;
    modalLayer.hidden = true;
    modalLayer.textContent = "";
  }

  function confirmAction(title, message, confirmLabel, onConfirm) {
    openModal(function (modal) {
      modal.appendChild(make("h2", "", title));
      modal.appendChild(make("p", "", message));
      var actions = make("div", "modal-actions");
      actions.appendChild(action("Cancel", "ghost-button", closeModal));
      actions.appendChild(action(confirmLabel, "danger-button", async function () {
        closeModal();
        await onConfirm();
      }));
      modal.appendChild(actions);
    });
  }

  /* The laptop prints two links: one to watch a series now, and one to keep it.
     Having to pick the right one is a trap — the watch link plays beautifully
     and then leaves nothing behind, so the next day there is nothing on the
     hub and it looks broken. So watching now keeps it too.

     It is done quietly and in the background, after playback has already
     started, and a failure is never pushed in anybody's face: if there is no
     room, or the Wi-Fi drops, the watching carries on exactly as before and
     the series simply is not kept this time. */
  async function keepLaptopSeries(code) {
    if (!state.db || !state.profile || state.importingSeries) return null;
    var profile = state.profile;
    try {
      var listing = await fetchLaptopPack(code);
      if (!listing || typeof listing.id !== "string" || !Array.isArray(listing.episodes)) return null;
      var productionId = seriesPackProductionId(profile, listing.id);
      if (await getProduction(productionId)) {
        /* already kept: just make sure the link still points at this laptop */
        writeJSON(LAPTOP_SERIES_KEY + productionId, { code: code });
        return null;
      }
      if (!(await roomFor(listing))) return null;
      state.importingSeries = true;
      var response = await fetch("/happishows-transfer/" + code, { cache: "no-store" });
      if (!response.ok) return null;
      var pack = await readSeriesPack(await response.blob());
      var savedId = await saveSeriesPack(pack, profile);
      writeJSON(LAPTOP_SERIES_KEY + savedId, { code: code });
      return pack.title;
    } catch (error) {
      return null;
    } finally {
      state.importingSeries = false;
    }
  }
  /* Don't quietly fill up a child's iPad. Ask the browser how much room is
     left and leave most of it alone; where it won't say, fall back to a cap. */
  async function roomFor(listing) {
    var needed = listing.episodes.reduce(function (total, part) {
      return total + (typeof part.size === "number" && part.size > 0 ? part.size : 0);
    }, 0);
    if (!needed) return false;
    try {
      if (navigator.storage && navigator.storage.estimate) {
        var room = await navigator.storage.estimate();
        if (typeof room.quota === "number" && typeof room.usage === "number") {
          return needed < (room.quota - room.usage) * 0.6;
        }
      }
    } catch (error) { /* fall through to the cap */ }
    return needed < 1200 * 1024 * 1024;
  }

  function setProfiles(profiles) {
    state.profiles = profiles;
    writeJSON(PROFILE_KEY, profiles);
  }

  function activateProfile(profile) {
    state.profile = profile;
    state.profileDay = new Date().toDateString();
    navigate(state.seriesWatch ? "series-watch" : (state.seriesTransfer ? "series-import" : "home"));
    showToast("Welcome to HappiShows, " + profile.displayName + "!");
    /* Watching from the laptop link also keeps it, so it is on the hub
       tomorrow without anybody having to find the other link. */
    if (state.seriesWatch) {
      keepLaptopSeries(state.seriesWatch).then(function (title) {
        if (title) showToast(title + " has been saved — you can watch it any time from HappiShows.", 5200);
      });
    }
  }

  function switchProfiles() {
    state.profile = null;
    clearTimeout(state.toastTimer);
    toastNode.hidden = true;
    navigate("home");
    main.focus({ preventScroll: true });
  }

  function checkForReturningViewer(event) {
    if (!state.profile || document.visibilityState !== "visible") return;
    var returnedFromHistory = event.type === "pageshow" && event.persisted;
    var returnedOnNewDay = event.type === "visibilitychange" && state.profileDay !== new Date().toDateString();
    if (!returnedFromHistory && !returnedOnNewDay) return;
    // Camera and file pickers can background the tab while a production is being edited.
    if (state.route === "studio" || !modalLayer.hidden || $(".video-stage, .slide-stage")) return;
    switchProfiles();
    if (document.getElementById("brand-intro").hidden) replayIntro();
  }

  function requestProfile(profile) {
    if (!profile.pin) {
      activateProfile(profile);
      return;
    }
    openModal(function (modal) {
      modal.appendChild(make("h2", "", "Hi, " + profile.displayName + "!"));
      modal.appendChild(make("p", "", "Enter your pretend PIN. This helps with profile switching, but it is not a real security lock."));
      var form = make("form");
      var field = make("div", "field");
      var label = make("label", "", "Pretend PIN");
      label.htmlFor = "pin-entry";
      var input = document.createElement("input");
      input.id = "pin-entry";
      input.type = "password";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.required = true;
      field.appendChild(label);
      field.appendChild(input);
      form.appendChild(field);
      var error = make("p", "field-help");
      form.appendChild(error);
      var actions = make("div", "modal-actions");
      actions.appendChild(action("Cancel", "ghost-button", closeModal));
      var submit = make("button", "primary-button", "Sign in");
      submit.type = "submit";
      actions.appendChild(submit);
      form.appendChild(actions);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        if (input.value !== profile.pin) {
          error.textContent = "That PIN did not match. Try again.";
          input.select();
          return;
        }
        closeModal();
        activateProfile(profile);
      });
      modal.appendChild(form);
    });
  }

  function showProfileEditor(existing) {
    openModal(function (modal) {
      modal.appendChild(make("h2", "", existing ? "Edit your profile" : "Make a HappiShows account"));
      modal.appendChild(make("p", "", "This profile stays only on this device. No real email, password or personal details are needed."));
      var form = make("form");
      var nameField = make("div", "field");
      var nameLabel = make("label", "", "Display name");
      nameLabel.htmlFor = "profile-name";
      var nameInput = document.createElement("input");
      nameInput.id = "profile-name";
      nameInput.maxLength = 28;
      nameInput.required = true;
      nameInput.placeholder = "Your filmmaker name";
      nameInput.value = existing ? existing.displayName : "";
      nameField.appendChild(nameLabel);
      nameField.appendChild(nameInput);
      form.appendChild(nameField);

      var avatarField = make("div", "field");
      avatarField.style.marginTop = "20px";
      avatarField.appendChild(make("span", "field-label", "Choose a profile avatar"));
      var avatarGrid = make("div", "avatar-grid");
      AVATARS.forEach(function (avatar, index) {
        var option = make("label", "avatar-option");
        var radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "profile-avatar";
        radio.value = avatar.id;
        radio.checked = existing ? existing.avatar === avatar.id : index === 0;
        var art = make("span", "", avatar.emoji);
        art.style.setProperty("--avatar-bg", avatar.color);
        art.title = avatar.label;
        option.appendChild(radio);
        option.appendChild(art);
        avatarGrid.appendChild(option);
      });
      avatarField.appendChild(avatarGrid);
      form.appendChild(avatarField);

      var pinField = make("div", "field");
      pinField.style.marginTop = "20px";
      var pinLabel = make("label", "", "Pretend PIN (optional)");
      pinLabel.htmlFor = "profile-pin";
      var pinInput = document.createElement("input");
      pinInput.id = "profile-pin";
      pinInput.type = "password";
      pinInput.inputMode = "numeric";
      pinInput.pattern = "[0-9]*";
      pinInput.maxLength = 6;
      pinInput.placeholder = "Up to 6 numbers";
      pinInput.value = existing && existing.pin ? existing.pin : "";
      pinField.appendChild(pinLabel);
      pinField.appendChild(pinInput);
      pinField.appendChild(make("p", "field-help", "Just for fun and profile switching — not a real security boundary."));
      form.appendChild(pinField);

      var address = make("p", "field-help");
      address.style.marginTop = "14px";
      address.textContent = "Your pretend studio address will use the safe .invalid domain.";
      form.appendChild(address);

      var actions = make("div", "modal-actions");
      actions.appendChild(action("Cancel", "ghost-button", closeModal));
      var save = make("button", "primary-button", existing ? "Save profile" : "Create profile");
      save.type = "submit";
      actions.appendChild(save);
      form.appendChild(actions);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        var displayName = nameInput.value.trim();
        if (!displayName) return;
        var selected = $("input[name='profile-avatar']:checked", form);
        var profile = existing ? Object.assign({}, existing) : { id: id("profile"), createdAt: Date.now() };
        profile.displayName = displayName;
        profile.avatar = selected ? selected.value : AVATARS[0].id;
        profile.pin = pinInput.value.replace(/\D/g, "").slice(0, 6);
        profile.pretendEmail = fictionalAddress(displayName);
        var profiles = existing ? state.profiles.map(function (item) {
          return item.id === profile.id ? profile : item;
        }) : state.profiles.concat(profile);
        setProfiles(profiles);
        closeModal();
        activateProfile(profile);
      });
      modal.appendChild(form);
    });
  }

  function renderProfileChooser() {
    var page = make("section", "profile-chooser");
    var brand = make("div", "chooser-brand");
    var mark = make("img");
    mark.src = "happishows-icon.svg";
    mark.alt = "";
    brand.appendChild(mark);
    brand.appendChild(make("span", "", "HappiShows"));
    page.appendChild(brand);
    page.appendChild(make("h1", "", "Who's watching?"));

    var list = make("div", "profile-list");
    state.profiles.forEach(function (profile) {
      var choice = action("", "profile-choice", function () { requestProfile(profile); });
      var avatar = avatarNode(profile, "chooser-avatar");
      avatar.setAttribute("aria-hidden", "true");
      choice.appendChild(avatar);
      choice.appendChild(make("strong", "", profile.displayName));
      if (profile.pin) choice.appendChild(make("small", "muted", "Pretend PIN"));
      list.appendChild(choice);
    });
    var add = action("", "profile-choice profile-choice-new", function () { showProfileEditor(null); });
    var plus = make("span", "chooser-avatar", "+");
    plus.setAttribute("aria-hidden", "true");
    add.appendChild(plus);
    add.appendChild(make("strong", "", "New profile"));
    list.appendChild(add);
    page.appendChild(list);

    var hub = make("a", "ghost-button", "← Return to Pixel Planet");
    hub.href = "index.html";
    page.appendChild(hub);
    main.appendChild(page);
  }

  function renderWelcome() {
    state.renderToken += 1;
    releaseUrls();
    topbar.hidden = true;
    mobileNav.hidden = true;
    profileChip.textContent = "";
    main.className = "profile-entry";
    main.textContent = "";
    if (state.profiles.length) {
      renderProfileChooser();
      return;
    }
    var page = make("section", "welcome-page");
    var card = make("div", "welcome-card");
    var brand = make("div", "welcome-brand");
    brand.appendChild(make("div", "welcome-face", "☻"));
    brand.appendChild(make("h1", "", "HappiShows"));
    brand.appendChild(make("p", "", "Big adventures. Little filmmakers."));
    card.appendChild(brand);
    var actions = make("div", "welcome-actions");
    actions.appendChild(make("p", "eyebrow", "Made on Pixel Planet"));
    actions.appendChild(make("h2", "", "Welcome, filmmaker!"));
    actions.appendChild(make("p", "", "Create a private profile and make this streaming studio your own."));
    var buttons = make("div", "welcome-buttons");
    buttons.appendChild(action("Make an account!", "primary-button", function () { showProfileEditor(null); }));
    var hub = make("a", "ghost-button", "← Return to Pixel Planet");
    hub.href = "index.html";
    buttons.appendChild(hub);
    actions.appendChild(buttons);
    card.appendChild(actions);
    page.appendChild(card);
    main.appendChild(page);
  }

  function updateChrome() {
    topbar.hidden = false;
    mobileNav.hidden = false;
    profileChip.textContent = "";
    profileChip.appendChild(avatarNode(state.profile));
    profileChip.title = state.profile.displayName + "'s profile";
    $all("[data-route]").forEach(function (button) {
      var route = button.getAttribute("data-route");
      if (route === state.route) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
  }

  function navigate(route, options) {
    state.route = route;
    state.routeOptions = options || {};
    renderApp();
    window.scrollTo(0, 0);
  }

  async function coverBackground(element, key, token, property) {
    if (!key) return;
    var media = await getMedia(key);
    if (!media || !media.blob) return;
    var url = objectUrl(media.blob);
    if (token !== state.renderToken || !element.isConnected) {
      URL.revokeObjectURL(url);
      state.urls.delete(url);
      return;
    }
    element.style.setProperty(property || "background-image", 'url("' + url + '")');
    return url;
  }

  function displayStatus(production) {
    return production.releaseStatus === "available" ? "Available now" : "Coming soon";
  }

  function createShowCard(production, token, progressValue) {
    var card = make("article", "show-card");
    card.tabIndex = 0;
    card.setAttribute("aria-label", "Open " + production.title);
    var art = make("div", "show-card-art");
    if (production.coverKey) coverBackground(art, production.coverKey, token);
    else art.appendChild(make("span", "card-smile", productionTypeIcon(production)));
    var cornerLabel = production.type === "movie" ? displayStatus(production) : productionTypeLabel(production);
    var corner = make("span", "card-corner mini-pill", cornerLabel);
    art.appendChild(corner);
    var play = action(production.releaseStatus === "available" ? "▶" : "＋", "card-play", function (event) {
      event.stopPropagation();
      openDetails(production.id);
    });
    play.setAttribute("aria-label", production.releaseStatus === "available" ? "Play " + production.title : "View " + production.title);
    art.appendChild(play);
    card.appendChild(art);
    var info = make("div", "card-info");
    info.appendChild(make("h3", "", production.title));
    var subtitle = production.original ? "HappiShows Original" : "By " + (production.creatorName || "a HappiShows filmmaker");
    info.appendChild(make("p", "", subtitle));
    if (progressValue && progressValue.duration) {
      var track = make("div", "progress-track");
      var fill = make("div", "progress-fill");
      fill.style.width = Math.min(100, Math.max(2, progressValue.current / progressValue.duration * 100)) + "%";
      track.appendChild(fill);
      info.appendChild(track);
    }
    card.appendChild(info);
    function activate() { openDetails(production.id); }
    card.addEventListener("click", activate);
    card.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activate();
      }
    });
    return card;
  }

  function createAddCard(label) {
    var card = make("article", "show-card add-card");
    var button = action("", "", function () { navigate("studio"); });
    button.appendChild(make("span", "add-icon", "+"));
    button.appendChild(make("strong", "", label || "Add your first movie"));
    button.appendChild(document.createElement("br"));
    button.appendChild(make("small", "muted", "Open Creator Studio"));
    card.appendChild(button);
    return card;
  }

  function sectionHeading(title, subtitle, route) {
    var row = make("div", "section-title-row");
    var copy = make("div");
    copy.appendChild(make("h2", "", title));
    if (subtitle) copy.appendChild(make("p", "", subtitle));
    row.appendChild(copy);
    if (route) row.appendChild(action("See all →", "text-button", function () { navigate(route); }));
    return row;
  }

  function appendCardSection(parent, title, subtitle, productions, token, route, includeAdd) {
    var section = make("section", "content-section");
    section.appendChild(sectionHeading(title, subtitle, route));
    var row = make("div", "card-row");
    if (productions.length) {
      productions.forEach(function (production) { row.appendChild(createShowCard(production, token)); });
    }
    var emptyAddLabel = title === "Series" ? "Add your first series" : (title === "Slide Movies" ? "Add your first slide movie" : "Add your first movie");
    if (includeAdd || !productions.length) row.appendChild(createAddCard(productions.length ? "Add another production" : emptyAddLabel));
    section.appendChild(row);
    parent.appendChild(section);
  }

  function appendParentPicks(parent) {
    var section = make("section", "content-section");
    section.id = "parent-picks";
    section.appendChild(sectionHeading("Parent Picks", "Handpicked videos that open on YouTube."));
    var list = make("ul", "parent-picks-grid");
    list.setAttribute("role", "list");
    PARENT_PICKS.forEach(function (pick) {
      var item = make("li", "parent-pick-card");
      var link = make("a", "parent-pick-link");
      link.href = "https://www.youtube.com" + pick.path;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      var icon = make("span", "parent-pick-icon", "▶");
      icon.setAttribute("aria-hidden", "true");
      link.appendChild(icon);

      var copy = make("div");
      copy.appendChild(make("h3", "", pick.title));
      copy.appendChild(make("span", "parent-pick-destination", "Open on YouTube"));
      link.appendChild(copy);
      item.appendChild(link);
      list.appendChild(item);
    });
    section.appendChild(list);
    parent.appendChild(section);
  }

  function renderHome(productions, token) {
    var published = productions.filter(function (production) { return production.published; });
    var movies = published.filter(function (production) { return production.type === "movie"; });
    var series = published.filter(function (production) { return production.type === "series"; });
    var slides = published.filter(function (production) { return production.type === "slides"; });
    var progress = readProgress();
    var byId = {};
    published.forEach(function (production) { byId[production.id] = production; });
    var continueWatching = Object.keys(progress).map(function (productionId) {
      return byId[productionId] ? { production: byId[productionId], progress: progress[productionId] } : null;
    }).filter(function (item) {
      return item && item.progress.current > 3 && (!item.progress.duration || item.progress.current < item.progress.duration - 3);
    }).sort(function (a, b) { return b.progress.updatedAt - a.progress.updatedAt; });

    var hero = make("section", "hero");
    hero.appendChild(make("div", "hero-placeholder-art"));
    /* The billboard is the biggest, most obvious thing on the screen, so it
       shows the real production as soon as there is one. Before that it is
       the teaser, which is what it was always for. */
    var heroShow = realVersionOf(productions) || FEATURED;
    var heroIsReal = heroShow !== FEATURED;
    var content = make("div", "hero-content");
    if (heroShow.original !== false) content.appendChild(make("span", "original-badge", "HappiShows Original"));
    content.appendChild(make("h1", "", heroShow.title));
    if (heroShow.story) content.appendChild(make("p", "hero-description", heroShow.story));
    var meta = make("div", "hero-meta");
    meta.appendChild(make("span", "status-pill", heroIsReal ? "Available now" : "Coming soon"));
    meta.appendChild(make("span", "type-pill", "Family adventure"));
    meta.appendChild(make("span", "type-pill", "Made on Pixel Planet"));
    content.appendChild(meta);
    var buttons = make("div", "button-row");
    buttons.appendChild(action(heroIsReal ? "▶  Watch now" : "▶  View premiere page", "primary-button",
      function () { openDetails(heroShow.id); }));
    buttons.appendChild(action(published.length ? "＋  Add a production" : "＋  Add your first movie", "secondary-button", function () { navigate("studio"); }));
    var parentPicksLink = make("a", "ghost-button", "Parent Picks ↓");
    parentPicksLink.href = "#parent-picks";
    buttons.appendChild(parentPicksLink);
    content.appendChild(buttons);
    hero.appendChild(content);
    main.appendChild(hero);

    if (continueWatching.length) {
      var watching = make("section", "content-section");
      watching.appendChild(sectionHeading("Continue Watching", "Pick up right where you left off."));
      var watchingRow = make("div", "card-row");
      continueWatching.forEach(function (item) {
        watchingRow.appendChild(createShowCard(item.production, token, item.progress));
      });
      watching.appendChild(watchingRow);
      main.appendChild(watching);
    }

    appendCardSection(main, "Movies", movies.length ? "Premieres from your HappiShows filmmakers." : "Your movie shelf is ready for its first premiere.", featuredCard(productions).concat(movies), token, "movies", true);
    appendParentPicks(main);
    appendCardSection(main, "Slide Movies", slides.length ? "Stories told one brilliant slide at a time." : "Turn an exported slide deck into a local HappiShows presentation.", slides, token, null, true);
    appendCardSection(main, "Series", series.length ? "Watch every episode in order." : "Create a series and add new episodes whenever you like.", series, token, "series", true);

    var soon = make("section", "soon-panel");
    soon.appendChild(make("div", "soon-face", "☻"));
    var soonCopy = make("div");
    soonCopy.appendChild(make("h2", "", "More coming soon!"));
    soonCopy.appendChild(make("p", "", "Every big HappiShows adventure begins in My Studio."));
    soon.appendChild(soonCopy);
    main.appendChild(soon);

    if (state.jumpToParentPicks) {
      state.jumpToParentPicks = false;
      document.getElementById("parent-picks").scrollIntoView();
    }
  }

  function renderCatalogue(type, productions, token) {
    var page = make("section", "page");
    var heading = make("div", "page-heading");
    var copy = make("div");
    copy.appendChild(make("p", "eyebrow", "HappiShows catalogue"));
    copy.appendChild(make("h1", "", type === "movie" ? "Movies" : "Series"));
    copy.appendChild(make("p", "", type === "movie" ? "Big stories and slide movies made by your local filmmakers." : "Episodes, seasons and adventures to keep watching."));
    heading.appendChild(copy);
    heading.appendChild(action("＋ Create " + (type === "movie" ? "a movie" : "a series"), "primary-button", function () {
      navigate("studio", { type: type });
    }));
    page.appendChild(heading);
    var grid = make("div", "catalogue-grid");
    var items = productions.filter(function (production) {
      return production.published && (production.type === type || (type === "movie" && production.type === "slides"));
    });
    if (type === "movie") items = featuredCard(productions).concat(items);
    items.forEach(function (production) { grid.appendChild(createShowCard(production, token)); });
    grid.appendChild(createAddCard("Add a " + (type === "movie" ? "movie" : "series")));
    page.appendChild(grid);
    main.appendChild(page);
  }

  function openDetails(productionId) {
    navigate("detail", { id: productionId });
  }

  function seasonNumber(value) {
    var number = Number(value);
    return Number.isInteger(number) && number > 0 ? number : 1;
  }

  function seasonColour(season, colourId) {
    return SEASON_COLOURS.find(function (colour) { return colour.id === colourId; }) ||
      SEASON_COLOURS[(season - 1) % SEASON_COLOURS.length];
  }

  function seasonStyle(production, season) {
    var saved = (production.seasonStyles || {})[season] || {};
    var emoji = SEASON_EMOJIS.find(function (option) { return option.symbol === saved.emoji; });
    return {
      colour: seasonColour(season, saved.colour),
      emoji: (emoji || SEASON_EMOJIS[0]).symbol
    };
  }

  function applySeasonStyle(group, style) {
    group.style.setProperty("--season-accent", style.colour.accent);
    group.style.setProperty("--season-tint", style.colour.tint);
    $(".season-emoji", group).textContent = style.emoji;
  }

  function showSeasonStyleEditor(production, season, group) {
    var style = seasonStyle(production, season);
    openModal(function (modal) {
      var title = make("h2", "", "Style Season " + season);
      title.id = "season-style-title";
      modal.setAttribute("aria-labelledby", title.id);
      modal.appendChild(title);

      var form = make("form");
      var fields = make("div", "field-grid season-style-fields");
      var colourField = make("div", "field");
      var colourLabel = make("label", "", "Season colour");
      colourLabel.htmlFor = "season-colour";
      var colourInput = make("select");
      colourInput.id = colourLabel.htmlFor;
      SEASON_COLOURS.forEach(function (colour) {
        var option = make("option", "", colour.label);
        option.value = colour.id;
        colourInput.appendChild(option);
      });
      colourInput.value = style.colour.id;
      colourField.appendChild(colourLabel);
      colourField.appendChild(colourInput);
      fields.appendChild(colourField);

      var emojiField = make("div", "field");
      var emojiLabel = make("label", "", "Season emoji");
      emojiLabel.htmlFor = "season-emoji";
      var emojiInput = make("select");
      emojiInput.id = emojiLabel.htmlFor;
      SEASON_EMOJIS.forEach(function (emoji) {
        var option = make("option", "", emoji.symbol + " " + emoji.label);
        option.value = emoji.symbol;
        emojiInput.appendChild(option);
      });
      emojiInput.value = style.emoji;
      emojiField.appendChild(emojiLabel);
      emojiField.appendChild(emojiInput);
      fields.appendChild(emojiField);
      form.appendChild(fields);

      var actions = make("div", "modal-actions");
      actions.appendChild(action("Cancel", "ghost-button", closeModal));
      var save = make("button", "primary-button", "Save season style");
      save.type = "submit";
      actions.appendChild(save);
      form.appendChild(actions);
      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        save.disabled = true;
        try {
          var latest = await getProduction(production.id);
          if (!latest || latest.type !== "series" || !state.profile || latest.creatorId !== state.profile.id) {
            throw new Error("This series is unavailable.");
          }
          latest.seasonStyles = Object.assign({}, latest.seasonStyles);
          latest.seasonStyles[season] = { colour: colourInput.value, emoji: emojiInput.value };
          await saveProduction(latest);
          production.seasonStyles = latest.seasonStyles;
          applySeasonStyle(group, seasonStyle(production, season));
          if (modal.isConnected) closeModal();
          showToast("Season " + season + " style saved!");
        } catch (error) {
          save.disabled = false;
          showToast("HappiShows could not save this season’s style. Try again.");
        }
      });
      modal.appendChild(form);
    });
  }

  function renderSeasonGroups(production, parent, episodeCovers, canEdit, laptopSource) {
    var seasons = new Map();
    var episodes = orderedEpisodes(production);
    episodes.forEach(function (episode) {
      var season = seasonNumber(episode.season);
      if (!seasons.has(season)) seasons.set(season, []);
      seasons.get(season).push(episode);
    });

    seasons.forEach(function (seasonEpisodes, season) {
      var group = make("section", "season-group");
      var heading = make("div", "season-heading");
      var title = make("h3", "", "Season " + season);
      var emoji = make("span", "season-emoji");
      emoji.setAttribute("aria-hidden", "true");
      title.prepend(emoji);
      heading.appendChild(title);
      if (canEdit) {
        var styleButton = action("Style season", "ghost-button", function () {
          showSeasonStyleEditor(production, season, group);
        });
        styleButton.setAttribute("aria-label", "Style Season " + season);
        heading.appendChild(styleButton);
      }
      group.appendChild(heading);
      applySeasonStyle(group, seasonStyle(production, season));

      var list = make("div", "episode-list");
      seasonEpisodes.forEach(function (episode) {
        var card = make("article", "episode-card");
        var artwork = make("div", "episode-art", String(episode.episode));
        artwork.setAttribute("aria-hidden", "true");
        episodeCovers.push(artwork);
        card.appendChild(artwork);
        var info = make("div");
        var title = episode.title || "Episode " + episode.episode;
        info.appendChild(make("h4", "", title));
        info.appendChild(make("p", "", "Episode " + episode.episode + " · " + (episode.runtime ? formatRuntime(episode.runtime) : displayStatus(episode))));
        card.appendChild(info);
        var canPlay = playableEpisode(episode, laptopSource);
        var play = action(canPlay ? "▶ Play" : "Coming soon", canPlay ? "primary-button" : "secondary-button", function () {
          if (canPlay) playProduction(production, episode, laptopSource);
        });
        if (canPlay) play.setAttribute("aria-label", "Play " + title);
        play.disabled = !canPlay;
        card.appendChild(play);
        list.appendChild(card);
      });
      group.appendChild(list);
      parent.appendChild(group);
    });
  }

  function orderedEpisodes(production) {
    return (production.episodes || []).slice().sort(function (a, b) {
      return (seasonNumber(a.season) - seasonNumber(b.season)) || (a.episode - b.episode);
    });
  }

  function playableEpisode(episode, laptopSource) {
    return episode.releaseStatus === "available" && (episode.videoKey || (laptopSource && laptopSource(episode)));
  }

  function linkedLaptopCode(production) {
    if (production.type !== "series") return null;
    var link = readJSON(LAPTOP_SERIES_KEY + production.id, null);
    return link ? cleanSeriesTransferCode(link.code) : null;
  }

  async function fetchLaptopPack(code) {
    var controller = new AbortController();
    var timeout = window.setTimeout(function () { controller.abort(); }, 3000);
    try {
      var response = await fetch("/happishows-transfer/" + code + "/episodes.json", {
        cache: "no-store", signal: controller.signal
      });
      if (!response.ok) throw new Error("Series link unavailable");
      return await response.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  function laptopEpisodeUrl(code, number) {
    return "/happishows-transfer/" + code + "/episode/" + number + ".mp4";
  }

  async function linkedLaptopSource(production, code) {
    try {
      var pack = await fetchLaptopPack(code);
      if (!Array.isArray(pack.episodes) || production.id !== seriesPackProductionId(state.profile, pack.id)) return null;
      var episodeById = new Map((production.episodes || []).map(function (episode) { return [episode.id, episode]; }));
      var match = await Promise.all(pack.episodes.map(async function (part, index) {
        var number = index + 1;
        var episodeId = production.id + ":" + number;
        var episode = episodeById.get(episodeId);
        var key = episodeId + ":video";
        if (!episode || (episode.videoKey && episode.videoKey !== key)) return null;
        var saved = await getMedia(key);
        var original = !saved || !saved.blob || saved.seriesPackId === pack.id ||
          (saved.name === part.title + ".mp4" && (saved.size === part.size || saved.size === part.previousSize));
        return original ? [episodeId, laptopEpisodeUrl(code, number)] : null;
      }));
      var sources = new Map(match.filter(Boolean));
      return sources.size ? function (episode) { return sources.get(episode.id); } : null;
    } catch (error) {
      return null;
    }
  }

  async function renderDetail(production, token, laptopSource) {
    if (!production) {
      renderEmpty("That production is not here", "It may have been removed from this device.", "Back home", function () { navigate("home"); });
      return;
    }
    var laptopView = Boolean(laptopSource);
    var linkedCode = !laptopView && linkedLaptopCode(production);
    if (linkedCode) {
      var loading = make("p", "page muted", "Getting the series ready…");
      loading.setAttribute("role", "status");
      main.appendChild(loading);
      laptopSource = await linkedLaptopSource(production, linkedCode);
      if (token !== state.renderToken) return;
      loading.remove();
    }
    var detail = make("section", "detail-hero");
    var grid = make("div", "detail-grid");
    var cover = make("div", "detail-cover", productionTypeIcon(production));
    var episodeCovers = [];
    var canEdit = !laptopView && !production.placeholder && production.creatorId === state.profile.id;
    grid.appendChild(cover);
    var copy = make("div", "detail-copy");
    if (production.original) copy.appendChild(make("span", "original-badge", "HappiShows Original"));
    copy.appendChild(make("h1", "", production.title));
    copy.appendChild(make("p", "story", production.story || "This filmmaker is still writing the story."));
    var meta = make("div", "detail-meta");
    meta.appendChild(make("span", "status-pill", displayStatus(production)));
    meta.appendChild(make("span", "type-pill", productionTypeLabel(production)));
    if (laptopSource) meta.appendChild(make("span", "type-pill", "Home Wi-Fi playback"));
    if (production.creatorName) meta.appendChild(make("span", "type-pill", "By " + production.creatorName));
    if (production.runtime) meta.appendChild(make("span", "type-pill", formatRuntime(production.runtime)));
    copy.appendChild(meta);
    var buttons = make("div", "button-row");
    if (production.type === "movie") {
      var canPlay = production.releaseStatus === "available" && (production.videoKey || production.houseSrc);
      var play = action(canPlay ? "▶  Play movie" : "Coming soon", canPlay ? "primary-button" : "secondary-button", function () {
        if (!canPlay) return;
        playProduction(production, null, production.houseSrc ? function () { return production.houseSrc; } : null);
      });
      play.disabled = !canPlay;
      buttons.appendChild(play);
    } else if (production.type === "slides") {
      var canPresent = production.releaseStatus === "available" && production.documentKey;
      var present = action(canPresent ? "▧  Present slides" : "Coming soon", canPresent ? "primary-button" : "secondary-button", function () {
        if (canPresent) presentSlides(production);
      });
      present.disabled = !canPresent;
      buttons.appendChild(present);
    } else if (production.type === "series") {
      var playableEpisodes = orderedEpisodes(production).filter(function (item) {
        return playableEpisode(item, laptopSource);
      });
      var savedProgress = readProgress()[production.id];
      var resumeEpisode = savedProgress && savedProgress.current > 3 && savedProgress.current < savedProgress.duration - 3 &&
        playableEpisodes.find(function (item) { return item.id === savedProgress.episodeId; });
      if (playableEpisodes.length) {
        buttons.appendChild(action(resumeEpisode ? "▶ Resume series" : "▶ Play series", "primary-button", function () {
          playProduction(production, resumeEpisode || playableEpisodes[0], laptopSource);
        }));
      }
    }
    if (canEdit) {
      buttons.appendChild(action(production.type === "series" ? "✎  Edit series" : "✎  Edit", "ghost-button", function () {
        navigate("studio", { editId: production.id });
      }));
      if (production.type === "series") {
        buttons.appendChild(action("＋ Add episode", "ghost-button", function () { navigate("studio", { editId: production.id, appendEpisode: true }); }));
      }
      buttons.appendChild(action("Delete", "danger-button", function () {
        confirmAction("Delete " + production.title + "?", "This removes the production and its saved media from this device. This cannot be undone unless you have a backup.", "Delete production", async function () {
          try {
            await removeProduction(production);
            showToast("Production deleted.");
            navigate("home");
          } catch (error) {
            showToast("HappiShows could not delete that production.");
          }
        });
      }));
    }
    copy.appendChild(buttons);
    grid.appendChild(copy);
    detail.appendChild(grid);
    main.appendChild(detail);

    if (production.type === "series" && !production.placeholder) {
      var episodeSection = make("section", "page page-narrow");
      episodeSection.appendChild(sectionHeading("Episodes"));
      if (!(production.episodes || []).length) {
        var empty = make("div", "empty-state");
        empty.appendChild(make("div", "empty-icon", "🎬"));
        empty.appendChild(make("h3", "", "No episodes yet"));
        empty.appendChild(make("p", "", "The series page is ready. Add its first episode in Creator Studio."));
        if (canEdit) {
          empty.appendChild(action("Add episode", "primary-button", function () {
            navigate("studio", { editId: production.id, appendEpisode: true });
          }));
        }
        episodeSection.appendChild(empty);
      } else {
        renderSeasonGroups(production, episodeSection, episodeCovers, canEdit, laptopSource);
      }
      main.appendChild(episodeSection);
    }
    if (production.coverKey) {
      var coverUrl = await coverBackground(cover, production.coverKey, token);
      if (!coverUrl) return;
      cover.textContent = "";
      episodeCovers.forEach(function (artwork) {
        artwork.style.backgroundImage = 'url("' + coverUrl + '")';
        artwork.textContent = "";
      });
    }
  }

  async function renderLaptopSeries(productions, token) {
    var code = state.routeOptions.code || state.seriesWatch;
    main.appendChild(make("p", "page muted", "Opening the series from the laptop…"));
    try {
      var pack = await fetchLaptopPack(code);
      if (token !== state.renderToken) return;
      var productionId = seriesPackProductionId(state.profile, pack.id);
      var saved = productions.find(function (item) { return item.id === productionId; });
      if (state.seriesWatch === code) {
        writeJSON(LAPTOP_SERIES_KEY + productionId, { code: code });
      }
      var parts = new Map();
      var episodes = pack.episodes.map(function (part, index) {
        var number = index + 1;
        var episodeId = productionId + ":" + number;
        var savedEpisode = (saved?.episodes || []).find(function (item) { return item.id === episodeId; });
        parts.set(episodeId, number);
        return Object.assign({ id: episodeId, title: part.title, runtime: part.duration, season: 1, episode: number }, savedEpisode, {
          releaseStatus: "available"
        });
      });
      var production = Object.assign({ title: pack.title, story: pack.story }, saved, {
        id: productionId, type: "series", episodes: episodes, releaseStatus: "available"
      });
      main.textContent = "";
      renderDetail(production, token, function (episode) {
        var part = parts.get(episode.id);
        return part ? laptopEpisodeUrl(code, part) : null;
      });
    } catch (error) {
      if (token !== state.renderToken) return;
      main.textContent = "";
      renderEmpty("The laptop series is unavailable",
        "Check that Pixel Planet is running on the laptop and both devices are on the same Wi-Fi. " +
        "The private link is temporary — but anything already saved is still here.",
        "Try again", function () { navigate("series-watch", { code: code }); },
        "Go to my shows", function () { navigate("home"); });
    }
  }

  async function readVideoBlob(mediaKey) {
    var media = await getMedia(mediaKey);
    return media && media.blob;
  }

  async function playProduction(production, episode, laptopSource) {
    var renderToken = state.renderToken;
    var source = (laptopSource && laptopSource(episode)) || await readVideoBlob(episode ? episode.videoKey : production.videoKey);
    if (renderToken !== state.renderToken || $(".video-stage")) return;
    if (!source) {
      showToast("The video file is not available on this device.");
      return;
    }
    var url;
    var upcomingTimer;
    var currentEpisode;
    var profileId = state.profile.id;
    var episodes = orderedEpisodes(production);
    var stage = make("div", "video-stage");
    var shellNode = make("div", "video-shell");
    var top = make("div", "player-top");
    var heading = make("h2");
    top.appendChild(heading);
    var close = action("✕ Close", "ghost-button");
    top.appendChild(close);
    shellNode.appendChild(top);
    var video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    shellNode.appendChild(video);
    var playbackHelp = make("div", "up-next");
    playbackHelp.hidden = true;
    var playbackMessage = make("div");
    playbackMessage.setAttribute("role", "status");
    var manualPlay = action("▶ Play video", "primary-button", function () {
      playbackHelp.hidden = true;
      if (video.error) video.load();
      playVideo();
    });
    playbackHelp.append(playbackMessage, manualPlay);
    var linkedCode = !laptopSource && linkedLaptopCode(production);
    var watchLaptop;
    if (linkedCode) {
      watchLaptop = action("Play from laptop", "secondary-button", function () {
        closePlayer();
        navigate("series-watch", { code: linkedCode });
      });
      watchLaptop.hidden = true;
      playbackHelp.appendChild(watchLaptop);
    }
    shellNode.appendChild(playbackHelp);
    var upNext = make("div", "up-next");
    upNext.hidden = true;
    shellNode.appendChild(upNext);
    stage.appendChild(shellNode);
    document.body.appendChild(stage);
    var lastSave = 0;

    function clearUpcoming() {
      clearInterval(upcomingTimer);
      upNext.hidden = true;
      upNext.textContent = "";
    }

    function showPlaybackHelp(message, buttonLabel) {
      playbackMessage.textContent = message;
      manualPlay.textContent = buttonLabel;
      if (watchLaptop) watchLaptop.hidden = true;
      playbackHelp.hidden = false;
    }

    function showPlaybackError() {
      var message = !url?.startsWith("blob:") ? "The video couldn’t load from the laptop. Check the Wi-Fi and try again." : (video.error && video.error.code === 4 ?
        "This browser couldn’t open the saved video." : "This video couldn’t start. Try playing it again.");
      showPlaybackHelp(message, "Try again");
      if (watchLaptop) watchLaptop.hidden = false;
    }

    function playVideo() {
      var playingUrl = url;
      video.play().catch(function (error) {
        if (!stage.isConnected || url !== playingUrl || error.name === "AbortError") return;
        if (error.name === "NotAllowedError") {
          showPlaybackHelp("Tap Play video to start watching.", "▶ Play video");
        } else {
          showPlaybackError();
        }
      });
    }

    function loadVideo(source, nextEpisode) {
      clearUpcoming();
      playbackHelp.hidden = true;
      currentEpisode = nextEpisode;
      lastSave = 0;
      heading.textContent = nextEpisode ? production.title + " — " + nextEpisode.title : production.title;
      var previousUrl = url;
      url = typeof source === "string" ? source : objectUrl(source);
      video.src = url;
      if (state.urls.delete(previousUrl)) URL.revokeObjectURL(previousUrl);
      var loadedUrl = url;
      window.setTimeout(function () {
        if (stage.isConnected && url === loadedUrl && video.paused && !video.played.length && playbackHelp.hidden) {
          showPlaybackHelp("Tap Play video to start watching.", "▶ Play video");
        }
      }, 1200);
      playVideo();
    }

    function persist() {
      if (!stage.isConnected || state.profile?.id !== profileId || video.ended ||
          !video.duration || !isFinite(video.duration)) return;
      saveProgress(production.id, {
        current: video.currentTime,
        duration: video.duration,
        updatedAt: Date.now(),
        episodeId: currentEpisode ? currentEpisode.id : null,
        title: currentEpisode ? currentEpisode.title : production.title
      });
    }
    video.addEventListener("loadedmetadata", async function () {
      var playingEpisode = currentEpisode;
      var duration = video.duration;
      var progress = readProgress()[production.id];
      if (progress && (!playingEpisode || progress.episodeId === playingEpisode.id) && progress.current > 3 && progress.current < duration - 3) {
        video.currentTime = progress.current;
        showToast("Resuming from " + Math.floor(progress.current / 60) + "m " + Math.floor(progress.current % 60) + "s");
      }
      var currentRuntime = playingEpisode ? playingEpisode.runtime : production.runtime;
      if (!currentRuntime && duration && isFinite(duration)) {
        try {
          var latest = await getProduction(production.id);
          if (latest) {
            if (playingEpisode) {
              var match = (latest.episodes || []).find(function (item) { return item.id === playingEpisode.id; });
              if (match) match.runtime = duration;
            } else {
              latest.runtime = duration;
            }
            latest.updatedAt = Date.now();
            await saveProduction(latest, []);
          }
        } catch (error) { /* Runtime is optional metadata. */ }
      }
    });
    video.addEventListener("timeupdate", function () {
      if (Date.now() - lastSave > 4000) {
        lastSave = Date.now();
        persist();
      }
    });
    video.addEventListener("pause", persist);
    video.addEventListener("playing", function () {
      playbackHelp.hidden = true;
      clearUpcoming();
    });
    video.addEventListener("error", function () {
      if (stage.isConnected && video.error) showPlaybackError();
    });
    video.addEventListener("ended", function () {
      if (state.profile?.id !== profileId) return;
      removeProgress(production.id);
      var index = episodes.findIndex(function (item) { return currentEpisode && item.id === currentEpisode.id; });
      var next = index < 0 ? null : episodes.slice(index + 1).find(function (item) {
        return playableEpisode(item, laptopSource);
      });
      if (!next) {
        showPlaybackHelp("Finished! What a premiere.", currentEpisode ? "▶ Replay episode" : "▶ Replay movie");
        return;
      }
      showUpcoming(next);
    });

    function showUpcoming(next) {
      clearUpcoming();
      var copy = make("div");
      copy.appendChild(make("strong", "", "Up next · " + next.title));
      var status = make("p");
      copy.appendChild(status);
      upNext.appendChild(copy);
      var buttons = make("div", "button-row");
      var prepared = laptopSource ? laptopSource(next) : null;
      var mediaRequest = prepared ? null : readVideoBlob(next.videoKey).then(function (result) { prepared = result; return result; });
      var starting = false;
      async function startNext() {
        if (starting) return;
        starting = true;
        stopCountdown();
        var nextSource = prepared || await mediaRequest;
        if (!stage.isConnected || state.profile?.id !== profileId || upNext.hidden || !video.ended) return;
        if (!nextSource) {
          status.textContent = "The next episode is missing from this device.";
          return;
        }
        loadVideo(nextSource, next);
      }
      function stopCountdown() {
        clearInterval(upcomingTimer);
        cancel.hidden = true;
        status.textContent = "";
      }
      var cancel = action("Cancel autoplay", "ghost-button", stopCountdown);
      buttons.appendChild(action("Play next", "primary-button", startNext));
      buttons.appendChild(cancel);
      upNext.appendChild(buttons);
      upNext.hidden = false;
      if (!readJSON(AUTOPLAY_KEY + profileId, true) || document.hidden) {
        cancel.hidden = true;
        return;
      }
      var seconds = NEXT_EPISODE_DELAY;
      status.textContent = "Playing in " + seconds + " seconds";
      upcomingTimer = window.setInterval(function () {
        if (document.hidden || !stage.isConnected || state.profile?.id !== profileId) {
          stopCountdown();
        } else if (--seconds === 0) {
          startNext();
        } else {
          status.textContent = "Playing in " + seconds + (seconds === 1 ? " second" : " seconds");
        }
      }, 1000);
    }

    function closePlayer() {
      persist();
      clearUpcoming();
      stage.remove();
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (state.urls.delete(url)) URL.revokeObjectURL(url);
    }
    close.addEventListener("click", closePlayer);
    stage.addEventListener("click", function (event) {
      if (event.target === stage) closePlayer();
    });
    loadVideo(source, episode);
  }

  async function presentSlides(production) {
    var media = await getMedia(production.documentKey);
    if (!media || !media.blob) {
      showToast("The slide PDF is not available on this device.");
      return;
    }
    var url = objectUrl(media.blob);
    var stage = make("div", "slide-stage");
    var shellNode = make("div", "slide-shell");
    var top = make("div", "player-top");
    top.appendChild(make("h2", "", production.title));
    var controls = make("div", "slide-actions");
    var fullscreen = action("⛶ Fullscreen", "ghost-button", function () {
      var request = stage.requestFullscreen || stage.webkitRequestFullscreen;
      if (!request) {
        showToast("Fullscreen is not available in this browser.");
        return;
      }
      var result = request.call(stage);
      if (result && typeof result.catch === "function") {
        result.catch(function () { showToast("Fullscreen needs another tap in this browser."); });
      }
    });
    var close = action("✕ Close", "ghost-button");
    controls.appendChild(fullscreen);
    controls.appendChild(close);
    top.appendChild(controls);
    shellNode.appendChild(top);
    var frame = document.createElement("iframe");
    frame.className = "slide-frame";
    frame.title = production.title + " slide movie";
    frame.referrerPolicy = "no-referrer";
    frame.src = url + "#toolbar=1&navpanes=0&view=FitH";
    shellNode.appendChild(frame);
    var fallback = make("p", "slide-fallback", "If the slides do not appear, open the local PDF in a new tab.");
    var openLink = make("a", "ghost-button", "Open PDF");
    openLink.href = url;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    fallback.appendChild(openLink);
    shellNode.appendChild(fallback);
    stage.appendChild(shellNode);
    document.body.appendChild(stage);

    function closeSlides() {
      if (document.fullscreenElement === stage && document.exitFullscreen) {
        document.exitFullscreen().catch(function () { /* Closing still continues. */ });
      }
      frame.removeAttribute("src");
      stage.remove();
      URL.revokeObjectURL(url);
      state.urls.delete(url);
    }
    close.addEventListener("click", closeSlides);
    stage.addEventListener("click", function (event) {
      if (event.target === stage) closeSlides();
    });
  }

  function renderEmpty(title, message, buttonLabel, handler, secondLabel, secondHandler) {
    var page = make("section", "page page-narrow");
    var empty = make("div", "empty-state");
    empty.appendChild(make("div", "empty-icon", "☻"));
    empty.appendChild(make("h2", "", title));
    empty.appendChild(make("p", "", message));
    if (buttonLabel) empty.appendChild(action(buttonLabel, "primary-button", handler));
    if (secondLabel) empty.appendChild(action(secondLabel, "secondary-button", secondHandler));
    page.appendChild(empty);
    main.appendChild(page);
  }

  function validateFile(file, kind) {
    if (!file) return "";
    if (kind === "image" && !file.type.startsWith("image/")) return "Please choose an image file for the cover.";
    if (kind === "video" && !file.type.startsWith("video/")) return "Please choose a video file.";
    if (kind === "pdf" && file.type !== "application/pdf" && !/\.pdf$/i.test(file.name || "")) return "Please choose a PDF exported from Google Slides.";
    return "";
  }

  function makeMedia(key, file) {
    return { key: key, blob: file, name: file.name, type: file.type, size: file.size, updatedAt: Date.now() };
  }

  function friendlyFileSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return Math.max(0.1, Math.round(bytes / 1024 / 102.4) / 10) + " MB";
  }

  async function renderStudio(productions, token) {
    var options = state.routeOptions || {};
    var existing = options.editId ? productions.find(function (production) { return production.id === options.editId; }) : null;
    if (options.editId && !existing) {
      renderEmpty("Production not found", "It may have been removed from this device.", "Back home", function () { navigate("home"); });
      return;
    }
    var appendEpisode = Boolean(existing && existing.type === "series" && options.appendEpisode);
    var defaultType = existing ? existing.type : (options.type || "movie");
    var page = make("section", "page");
    var heading = make("div", "page-heading");
    var headingCopy = make("div");
    headingCopy.appendChild(make("p", "eyebrow", "Creator Studio"));
    headingCopy.appendChild(make("h1", "", appendEpisode ? "Add an episode" : (existing ? "Edit your production" : "Make something brilliant")));
    headingCopy.appendChild(make("p", "", appendEpisode ? "Add the next chapter to " + existing.title + "." : "Your movie, series or slide story. Your HappiShows premiere."));
    heading.appendChild(headingCopy);
    if (!existing) {
      heading.appendChild(action("Import series", "secondary-button", function () { navigate("series-import"); }));
    }
    page.appendChild(heading);

    if (state.dbError || !state.db) {
      var warning = make("div", "notice", "Creator Studio storage is unavailable in this browser. Profiles can still work, but productions and videos cannot be saved here.");
      warning.style.marginBottom = "18px";
      page.appendChild(warning);
    }

    var layout = make("div", "studio-layout");
    var formPanel = make("div", "panel form-panel");
    var form = document.createElement("form");
    form.noValidate = true;
    form.innerHTML = [
      '<section class="form-section">',
      '<h2>1. Production</h2>',
      '<div class="field"><label for="creator-name">Creator name</label><input id="creator-name" readonly></div>',
      '<div class="field"><span class="field-label">Type</span><div class="segmented production-types">',
      '<label><input type="radio" name="production-type" value="movie"><span>Movie</span></label>',
      '<label><input type="radio" name="production-type" value="series"><span>Series</span></label>',
      '<label><input type="radio" name="production-type" value="slides"><span>Slide Movie</span></label>',
      '</div></div>',
      '<div class="field"><label for="production-title" id="title-label">Name</label><input id="production-title" maxlength="90" required placeholder="The name on the poster"></div>',
      '<div class="field"><label for="production-story">Story</label><textarea id="production-story" maxlength="1200" required placeholder="What happens in your production?"></textarea><p class="field-help">Write a short synopsis for viewers.</p></div>',
      '</section>',
      '<section class="form-section" id="series-fields" hidden>',
      '<h2>2. Episode details</h2>',
      '<div class="field-grid">',
      '<div class="field"><label for="season-number">Season number</label><input id="season-number" type="number" min="1" max="99" value="1"></div>',
      '<div class="field"><label for="episode-number">Episode number</label><input id="episode-number" type="number" min="1" max="999" value="1"></div>',
      '</div>',
      '<div class="field"><label for="episode-title">Episode title</label><input id="episode-title" maxlength="90" placeholder="The adventure begins"></div>',
      '<p class="field-help" id="season-help">You can add more episodes later from the series page.</p>',
      '</section>',
      '<section class="form-section">',
      '<h2 id="media-heading">2. Poster and video</h2>',
      '<div class="field"><span class="field-label" id="shared-cover-label" hidden>Shared series cover</span><label for="cover-file" id="cover-label">Cover image (optional)</label><input id="cover-file" type="file" accept="image/*"><p class="file-status" id="cover-status">Choose artwork from this device.</p></div>',
      '<div class="field" id="video-field">',
      '<span class="field-label">Video</span>',
      '<div class="video-source-actions">',
      '<label class="record-video-button" for="record-video-file"><span aria-hidden="true">●</span> Record a video<input class="capture-input" id="record-video-file" type="file" accept="video/*" capture="environment"></label>',
      '<label class="choose-video-button" for="video-file">Choose an existing video<input class="capture-input" id="video-file" type="file" accept="video/*"></label>',
      '</div>',
      '<p class="field-help">HappiShows has no recording timer. The iPad records until you stop, or until the device runs out of storage or battery.</p>',
      '<p class="file-status" id="video-status">Nothing is uploaded. Your video stays inside this browser.</p>',
      '</div>',
      '<div class="field" id="pdf-field" hidden><label for="pdf-file">Slide PDF</label><input id="pdf-file" type="file" accept=".pdf,application/pdf"><p class="file-status" id="pdf-status">Choose a PDF exported from Google Slides. It stays on this device.</p></div>',
      '</section>',
      '<section class="form-section">',
      '<h2 id="release-heading">3. Release</h2>',
      '<div class="field"><span class="field-label">Release status</span><div class="segmented">',
      '<label><input type="radio" name="release-status" value="coming"><span>Coming Soon</span></label>',
      '<label><input type="radio" name="release-status" value="available"><span>Available Now</span></label>',
      '</div><p class="field-help" id="release-help">Available Now needs a playable video. Coming Soon can be published without one.</p></div>',
      '</section>',
      '<div class="studio-actions">',
      '<button type="button" class="ghost-button" id="save-draft">Save Draft</button>',
      '<button type="button" class="secondary-button" id="preview-production">Preview</button>',
      '<button type="submit" class="primary-button">Publish to HappiShows</button>',
      '</div>'
    ].join("");
    formPanel.appendChild(form);
    layout.appendChild(formPanel);

    var previewPanel = make("aside", "panel preview-panel");
    previewPanel.appendChild(make("p", "eyebrow", "Live card preview"));
    previewPanel.appendChild(make("h2", "", "Your shelf artwork"));
    var previewHost = make("div", "studio-preview-card");
    previewPanel.appendChild(previewHost);
    previewPanel.appendChild(make("p", "preview-copy", "This is how your production will appear in the HappiShows catalogue. You can change it before publishing."));
    layout.appendChild(previewPanel);
    page.appendChild(layout);
    main.appendChild(page);

    var creatorInput = $("#creator-name", form);
    var titleInput = $("#production-title", form);
    var storyInput = $("#production-story", form);
    var coverInput = $("#cover-file", form);
    var videoInput = $("#video-file", form);
    var recordVideoInput = $("#record-video-file", form);
    var pdfInput = $("#pdf-file", form);
    var coverStatus = $("#cover-status", form);
    var videoStatus = $("#video-status", form);
    var pdfStatus = $("#pdf-status", form);
    var videoField = $("#video-field", form);
    var pdfField = $("#pdf-field", form);
    var seriesFields = $("#series-fields", form);
    var seasonInput = $("#season-number", form);
    var episodeInput = $("#episode-number", form);
    var episodeTitleInput = $("#episode-title", form);
    var coverLabel = $("#cover-label", form);
    var tempCoverUrl = null;
    var selectedVideoFile = null;
    var firstEpisode = existing && existing.episodes && existing.episodes[0] ? existing.episodes[0] : null;
    var editingPublished = Boolean(existing && existing.published && !appendEpisode);
    if (editingPublished) {
      $("#save-draft", form).hidden = true;
      $("button[type='submit']", form).textContent = "Save changes";
    }

    creatorInput.value = state.profile.displayName;
    titleInput.value = existing ? existing.title : "";
    storyInput.value = existing ? existing.story : "";
    if (existing && !appendEpisode && firstEpisode) {
      seasonInput.value = firstEpisode.season || 1;
      episodeInput.value = firstEpisode.episode || 1;
      episodeTitleInput.value = firstEpisode.title || "";
    } else if (appendEpisode) {
      var episodes = existing.episodes || [];
      seasonInput.value = episodes.reduce(function (latest, episode) {
        return Math.max(latest, seasonNumber(episode.season));
      }, 1);
      function suggestEpisodeNumber() {
        var season = seasonNumber(seasonInput.value);
        var lastNumber = episodes.reduce(function (latest, episode) {
          return seasonNumber(episode.season) === season ? Math.max(latest, Number(episode.episode) || 0) : latest;
        }, 0);
        episodeInput.value = lastNumber + 1;
      }
      suggestEpisodeNumber();
      seasonInput.addEventListener("input", suggestEpisodeNumber);
      $("#season-help", form).textContent = "Change the season number to add an episode to a different season.";
      titleInput.readOnly = true;
      storyInput.readOnly = true;
      coverLabel.hidden = true;
      coverInput.hidden = true;
      $("#shared-cover-label", form).hidden = false;
    }
    var typeRadio = $("input[name='production-type'][value='" + defaultType + "']", form);
    if (typeRadio) typeRadio.checked = true;
    if (existing) {
      $all("input[name='production-type']", form).forEach(function (radio) { radio.disabled = true; });
    }
    var release = appendEpisode || !existing ? "coming" : (firstEpisode || existing).releaseStatus;
    var releaseRadio = $("input[name='release-status'][value='" + release + "']", form);
    if (releaseRadio) releaseRadio.checked = true;

    var currentVideo = defaultType === "series" ? (appendEpisode ? null : firstEpisode) : (defaultType === "movie" ? existing : null);
    var currentCoverMedia = existing && existing.coverKey ? await getMedia(existing.coverKey) : null;
    var currentVideoMedia = currentVideo && currentVideo.videoKey ? await getMedia(currentVideo.videoKey) : null;
    var currentDocumentMedia = existing && existing.documentKey ? await getMedia(existing.documentKey) : null;
    if (token !== state.renderToken) return;
    if (currentVideoMedia && currentVideoMedia.blob) videoStatus.textContent = "Current video will be kept unless you choose a new one.";
    if (currentDocumentMedia && currentDocumentMedia.blob) pdfStatus.textContent = "Current slide PDF will be kept unless you choose a new one.";

    function setExistingCover() {
      if (!currentCoverMedia || !currentCoverMedia.blob || token !== state.renderToken) return;
      tempCoverUrl = objectUrl(currentCoverMedia.blob);
      updatePreview();
    }

    function currentType() {
      var radio = $("input[name='production-type']:checked", form);
      return radio ? radio.value : "movie";
    }

    function coverHelp() {
      if (appendEpisode) {
        return currentCoverMedia && currentCoverMedia.blob ? "This episode uses the series cover automatically." :
          "This episode uses the series placeholder. Use Edit series to add a cover for every episode.";
      }
      if (currentType() === "series") return "Choose once. This cover appears on every episode and the series page.";
      return currentCoverMedia && currentCoverMedia.blob ? "Current cover will be kept unless you choose a new one." :
        "Choose artwork from this device.";
    }

    function updateType() {
      var isSeries = currentType() === "series";
      var isSlides = currentType() === "slides";
      seriesFields.hidden = !isSeries;
      videoField.hidden = isSlides;
      pdfField.hidden = !isSlides;
      coverLabel.textContent = isSeries ? "Series cover (optional)" : "Cover image (optional)";
      if (!coverInput.files.length) coverStatus.textContent = coverHelp();
      $("#title-label", form).textContent = isSeries ? "Series title" : (isSlides ? "Slide movie title" : "Name");
      $("#media-heading", form).textContent = isSeries ? "3. Poster and episode video" : (isSlides ? "2. Poster and slide PDF" : "2. Poster and video");
      $("#release-heading", form).textContent = isSeries ? "4. Release" : "3. Release";
      $("#release-help", form).textContent = isSlides ? "Available Now needs a local PDF. Coming Soon can be published without one." : "Available Now needs a playable video. Coming Soon can be published without one.";
      updatePreview();
    }

    function updatePreview() {
      previewHost.textContent = "";
      var preview = {
        id: "preview",
        type: currentType(),
        title: titleInput.value.trim() || (currentType() === "series" ? "Your New Series" : (currentType() === "slides" ? "Your New Slide Movie" : "Your New Movie")),
        creatorName: state.profile.displayName,
        releaseStatus: ($("input[name='release-status']:checked", form) || {}).value || "coming"
      };
      var card = createShowCard(preview, token);
      card.tabIndex = -1;
      card.style.cursor = "default";
      var art = $(".show-card-art", card);
      if (tempCoverUrl) {
        art.style.backgroundImage = 'url("' + tempCoverUrl + '")';
        var smile = $(".card-smile", art);
        if (smile) smile.remove();
      }
      var play = $(".card-play", card);
      if (play) play.disabled = true;
      previewHost.appendChild(card);
    }

    previewHost.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    previewHost.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);

    function fileChanged(input, kind, status) {
      var file = input.files && input.files[0];
      var error = validateFile(file, kind);
      status.className = "file-status" + (error ? " error" : (file ? " ok" : ""));
      var emptyMessage = kind === "image" ? coverHelp() : (kind === "pdf" ? "Choose a PDF exported from Google Slides. It stays on this device." : "Your file stays inside this browser.");
      status.textContent = error || (file ? file.name + " · " + friendlyFileSize(file.size) : emptyMessage);
      if (kind === "image") {
        if (tempCoverUrl) {
          URL.revokeObjectURL(tempCoverUrl);
          state.urls.delete(tempCoverUrl);
          tempCoverUrl = null;
        }
        if (file && !error) tempCoverUrl = objectUrl(file);
        updatePreview();
      }
      return !error;
    }

    $all("input[name='production-type']", form).forEach(function (radio) { radio.addEventListener("change", updateType); });
    $all("input[name='release-status']", form).forEach(function (radio) { radio.addEventListener("change", updatePreview); });
    titleInput.addEventListener("input", updatePreview);
    coverInput.addEventListener("change", function () { fileChanged(coverInput, "image", coverStatus); });
    function selectVideo(input, recorded) {
      var accepted = fileChanged(input, "video", videoStatus);
      var file = input.files && input.files[0];
      selectedVideoFile = accepted && file ? file : null;
      if (selectedVideoFile && recorded) {
        videoStatus.textContent = "Recorded video ready · " + friendlyFileSize(selectedVideoFile.size);
      }
    }

    videoInput.addEventListener("change", function () { selectVideo(videoInput, false); });
    recordVideoInput.addEventListener("change", function () { selectVideo(recordVideoInput, true); });
    pdfInput.addEventListener("change", function () { fileChanged(pdfInput, "pdf", pdfStatus); });
    updateType();
    setExistingCover();

    function valuesForSave(publish) {
      var type = currentType();
      var title = titleInput.value.trim();
      var story = storyInput.value.trim();
      var coverFile = appendEpisode ? null : coverInput.files[0];
      var videoFile = selectedVideoFile;
      var documentFile = pdfInput.files && pdfInput.files[0];
      var releaseStatus = ($("input[name='release-status']:checked", form) || {}).value || "coming";
      var errors = [];
      if (!title && publish) errors.push("Give your production a title.");
      if (!story && publish) errors.push("Write a short story for viewers.");
      var coverError = validateFile(coverFile, "image");
      var videoError = validateFile(videoFile, "video");
      var documentError = validateFile(documentFile, "pdf");
      if (coverError) errors.push(coverError);
      if (type !== "slides" && videoError) errors.push(videoError);
      if (type === "slides" && documentError) errors.push(documentError);
      var hasExistingVideo = Boolean(currentVideoMedia && currentVideoMedia.blob);
      var hasExistingDocument = Boolean(currentDocumentMedia && currentDocumentMedia.blob);
      if (type !== "slides" && publish && releaseStatus === "available" && !videoFile && !hasExistingVideo) {
        errors.push("Choose a video before publishing as Available Now.");
      }
      if (type === "slides" && publish && releaseStatus === "available" && !documentFile && !hasExistingDocument) {
        errors.push("Choose a PDF before publishing this slide movie as Available Now.");
      }
      if (type === "series" && publish && !episodeTitleInput.value.trim()) errors.push("Give this episode a title.");
      return {
        type: type,
        title: title || "Untitled production",
        story: story,
        coverFile: coverFile,
        videoFile: videoFile,
        documentFile: documentFile,
        releaseStatus: releaseStatus,
        season: seasonNumber(seasonInput.value),
        episode: Math.max(1, Number(episodeInput.value) || 1),
        episodeTitle: episodeTitleInput.value.trim() || "Episode " + (Number(episodeInput.value) || 1),
        errors: errors
      };
    }

    async function commit(publish) {
      var values = valuesForSave(publish);
      if (values.errors.length) {
        showToast(values.errors[0], 4800);
        return;
      }
      var now = Date.now();
      var production = existing ? JSON.parse(JSON.stringify(existing)) : {
        id: id("production"),
        createdAt: now,
        creatorId: state.profile.id,
        creatorName: state.profile.displayName,
        original: false,
        episodes: []
      };
      production.type = values.type;
      production.title = values.title;
      production.story = values.story;
      production.creatorName = state.profile.displayName;
      production.updatedAt = now;
      production.published = publish;
      production.releaseStatus = values.releaseStatus;
      var updates = [];
      if (values.coverFile) {
        production.coverKey = production.coverKey || production.id + ":cover";
        updates.push(makeMedia(production.coverKey, values.coverFile));
      }
      if (values.type === "movie") {
        if (values.videoFile) {
          production.videoKey = production.videoKey || production.id + ":video";
          updates.push(makeMedia(production.videoKey, values.videoFile));
        }
      } else if (values.type === "slides") {
        if (values.documentFile) {
          production.documentKey = production.documentKey || production.id + ":document";
          updates.push(makeMedia(production.documentKey, values.documentFile));
        }
      } else {
        production.season = values.season;
        production.episodes = production.episodes || [];
        var episodeRecord;
        if (appendEpisode) {
          episodeRecord = {
            id: id("episode"),
            season: values.season,
            episode: values.episode,
            title: values.episodeTitle,
            releaseStatus: values.releaseStatus
          };
          production.episodes.push(episodeRecord);
        } else if (production.episodes.length) {
          episodeRecord = production.episodes[0];
          episodeRecord.season = values.season;
          episodeRecord.episode = values.episode;
          episodeRecord.title = values.episodeTitle;
          episodeRecord.releaseStatus = values.releaseStatus;
        } else {
          episodeRecord = {
            id: id("episode"),
            season: values.season,
            episode: values.episode,
            title: values.episodeTitle,
            releaseStatus: values.releaseStatus
          };
          production.episodes.push(episodeRecord);
        }
        if (values.videoFile) {
          episodeRecord.videoKey = episodeRecord.videoKey || episodeRecord.id + ":video";
          updates.push(makeMedia(episodeRecord.videoKey, values.videoFile));
        }
        production.releaseStatus = production.episodes.some(function (episodeItem) {
          return episodeItem.releaseStatus === "available" && episodeItem.videoKey;
        }) ? "available" : values.releaseStatus;
      }
      try {
        await saveProduction(production, updates);
        if (editingPublished) {
          showToast("Changes saved!");
          navigate("detail", { id: production.id });
        } else if (publish) {
          celebrate();
          window.setTimeout(function () { navigate("detail", { id: production.id }); }, 900);
        } else {
          showToast("Draft saved on this device.");
          navigate("profile");
        }
      } catch (error) {
        showToast(friendlyStorageError(error), 7000);
      }
    }

    $("#save-draft", form).addEventListener("click", function () { commit(false); });
    $("#preview-production", form).addEventListener("click", function () {
      var values = valuesForSave(false);
      openModal(function (modal) {
        modal.appendChild(make("p", "eyebrow", "Preview"));
        modal.appendChild(make("h2", "", values.title));
        var preview = createShowCard({
          id: "modal-preview",
          type: values.type,
          title: values.title,
          creatorName: state.profile.displayName,
          releaseStatus: values.releaseStatus
        }, token);
        preview.tabIndex = -1;
        var art = $(".show-card-art", preview);
        if (tempCoverUrl) art.style.backgroundImage = 'url("' + tempCoverUrl + '")';
        var cardPlay = $(".card-play", preview);
        if (cardPlay) cardPlay.disabled = true;
        preview.addEventListener("click", function (event) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }, true);
        modal.appendChild(preview);
        modal.appendChild(make("p", "preview-copy", values.story || "Your story description will appear here."));
        var actions = make("div", "modal-actions");
        actions.appendChild(action("Keep editing", "primary-button", closeModal));
        modal.appendChild(actions);
      }, true);
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      commit(true);
    });
  }

  function celebrate() {
    var layer = make("div", "celebration");
    for (var i = 0; i < 34; i += 1) {
      var piece = make("i", "confetti");
      piece.style.setProperty("--x", Math.round(Math.random() * 100) + "vw");
      piece.style.setProperty("--rot", Math.round(Math.random() * 360) + "deg");
      piece.style.setProperty("--delay", (Math.random() * .8) + "s");
      piece.style.setProperty("--confetti", ["#65f25b", "#ffe36e", "#ff7ba5", "#7ad9ff", "#ffffff"][i % 5]);
      layer.appendChild(piece);
    }
    var card = make("div", "celebration-card");
    card.appendChild(make("div", "big-face", "☻"));
    card.appendChild(make("h2", "", "Congratulations! Your production is now showing on HappiShows!"));
    layer.appendChild(card);
    document.body.appendChild(layer);
    window.setTimeout(function () { layer.remove(); }, 3700);
  }

  function achievementsFor(productions) {
    var mine = productions.filter(function (production) { return production.creatorId === state.profile.id && production.published; });
    var movies = mine.filter(function (production) { return production.type === "movie"; });
    var series = mine.filter(function (production) { return production.type === "series"; });
    var slides = mine.filter(function (production) { return production.type === "slides"; });
    return [
      { icon: "🎬", title: "First Movie", description: "Publish your first movie.", earned: movies.length >= 1 },
      { icon: "🎥", title: "Director", description: "Premiere a movie as Available Now.", earned: movies.some(function (movie) { return movie.releaseStatus === "available"; }) },
      { icon: "⭐", title: "Producer", description: "Publish three productions.", earned: mine.length >= 3 },
      { icon: "📺", title: "Series Creator", description: "Create your first series.", earned: series.length >= 1 },
      { icon: "▧", title: "Slide Storyteller", description: "Publish your first slide movie.", earned: slides.length >= 1 },
      { icon: "🍿", title: "Premiere Night", description: "Publish any playable production.", earned: mine.some(function (production) { return production.releaseStatus === "available"; }) }
    ];
  }

  function renderProfile(productions, token) {
    var mine = productions.filter(function (production) { return production.creatorId === state.profile.id; });
    var published = mine.filter(function (production) { return production.published; });
    var movies = published.filter(function (production) { return production.type === "movie"; });
    var series = published.filter(function (production) { return production.type === "series"; });
    var slides = published.filter(function (production) { return production.type === "slides"; });
    var page = make("section", "page page-narrow");
    var hero = make("div", "profile-hero");
    hero.appendChild(avatarNode(state.profile, "avatar-large"));
    var copy = make("div", "profile-hero-copy");
    copy.appendChild(make("p", "eyebrow", "HappiShows filmmaker"));
    copy.appendChild(make("h1", "", state.profile.displayName));
    copy.appendChild(make("p", "", state.profile.pretendEmail || fictionalAddress(state.profile.displayName)));
    hero.appendChild(copy);
    hero.appendChild(action("Switch profile", "ghost-button", switchProfiles));
    page.appendChild(hero);
    var stats = make("div", "stats-grid");
    [[published.length, "Productions"], [movies.length, "Movies"], [series.length, "Series"], [slides.length, "Slide Movies"]].forEach(function (item) {
      var stat = make("div", "stat-card");
      stat.appendChild(make("strong", "", String(item[0])));
      stat.appendChild(make("span", "", item[1]));
      stats.appendChild(stat);
    });
    page.appendChild(stats);

    page.appendChild(sectionHeading("Achievements", "Earned by making and publishing on HappiShows."));
    var badges = make("div", "badge-grid");
    achievementsFor(productions).forEach(function (achievement) {
      var badge = make("article", "achievement" + (achievement.earned ? "" : " locked"));
      badge.appendChild(make("div", "achievement-icon", achievement.earned ? achievement.icon : "🔒"));
      badge.appendChild(make("h3", "", achievement.title));
      badge.appendChild(make("p", "", achievement.description));
      badges.appendChild(badge);
    });
    page.appendChild(badges);

    var productionsHeading = sectionHeading("My Productions", mine.length ? "Published premieres and saved drafts." : "Your studio shelf is waiting.");
    productionsHeading.style.marginTop = "38px";
    page.appendChild(productionsHeading);
    if (mine.length) {
      var productionGrid = make("div", "catalogue-grid");
      mine.forEach(function (production) {
        var card = createShowCard(production, token);
        if (!production.published) {
          $(".card-corner", card).textContent = "Draft";
          card.addEventListener("click", function (event) {
            event.stopImmediatePropagation();
            navigate("studio", { editId: production.id });
          }, true);
        }
        productionGrid.appendChild(card);
      });
      page.appendChild(productionGrid);
    } else {
      var empty = make("div", "empty-state");
      empty.appendChild(make("div", "empty-icon", "🎬"));
      empty.appendChild(make("h3", "", "Your first premiere starts here"));
      empty.appendChild(make("p", "", "Add a title, a story and your own local video or slide PDF in Creator Studio."));
      empty.appendChild(action("Open Creator Studio", "primary-button", function () { navigate("studio"); }));
      page.appendChild(empty);
    }

    var progress = readProgress();
    var continueWatching = productions.map(function (production) {
      return progress[production.id] && production.published ? { production: production, progress: progress[production.id] } : null;
    }).filter(function (item) {
      return item && item.progress.current > 3 && (!item.progress.duration || item.progress.current < item.progress.duration - 3);
    }).sort(function (a, b) {
      return b.progress.updatedAt - a.progress.updatedAt;
    });
    var continueHeading = sectionHeading("Continue Watching", continueWatching.length ? "Resume your latest HappiShows adventures." : "Your in-progress movies and episodes will appear here.");
    continueHeading.style.marginTop = "42px";
    page.appendChild(continueHeading);
    if (continueWatching.length) {
      var continueGrid = make("div", "catalogue-grid");
      continueWatching.forEach(function (item) {
        continueGrid.appendChild(createShowCard(item.production, token, item.progress));
      });
      page.appendChild(continueGrid);
    } else {
      var continueEmpty = make("div", "empty-state");
      continueEmpty.appendChild(make("div", "empty-icon", "▶"));
      continueEmpty.appendChild(make("h3", "", "Nothing paused right now"));
      continueEmpty.appendChild(make("p", "", "Start an available video production and HappiShows will remember where you stopped."));
      page.appendChild(continueEmpty);
    }

    var settingsHeading = sectionHeading("Profile & device settings", "Private tools for this local HappiShows library.");
    settingsHeading.style.marginTop = "42px";
    page.appendChild(settingsHeading);
    var notice = make("div", "notice", "Productions are saved on this device and may be lost if browser data is cleared. Export a backup after an important premiere.");
    notice.style.marginBottom = "14px";
    page.appendChild(notice);
    var settings = make("div", "settings-list");
    var autoplayKey = AUTOPLAY_KEY + state.profile.id;
    var autoplayEnabled = readJSON(autoplayKey, true);
    var autoplayRow = settingRow("Autoplay next episode", "Starts the next available episode in a series after five seconds.", autoplayEnabled ? "On" : "Off", function () {
      if (!writeJSON(autoplayKey, !autoplayEnabled)) return;
      autoplayEnabled = !autoplayEnabled;
      autoplaySwitch.textContent = autoplayEnabled ? "On" : "Off";
      autoplaySwitch.setAttribute("aria-checked", String(autoplayEnabled));
    });
    var autoplaySwitch = $("button", autoplayRow);
    autoplaySwitch.setAttribute("role", "switch");
    autoplaySwitch.setAttribute("aria-label", "Autoplay next episode");
    autoplaySwitch.setAttribute("aria-checked", String(autoplayEnabled));
    settings.appendChild(autoplayRow);
    settings.appendChild(settingRow("Edit profile", "Change your display name, avatar or pretend PIN.", "Edit", function () { showProfileEditor(state.profile); }));
    settings.appendChild(settingRow("Replay opening", "Show the full HappiShows brand introduction.", "Replay intro", replayIntro));
    settings.appendChild(settingRow("Backup library", "Download profiles, production details, videos and slide PDFs in one private backup file.", "Export backup", exportBackup));
    settings.appendChild(restoreSetting());
    settings.appendChild(settingRow("Series pack", "Add episodes from a HappiShows series pack saved in Files.", "Import series", function () {
      navigate("series-import");
    }));
    page.appendChild(settings);
    main.appendChild(page);
  }

  function settingRow(title, description, buttonLabel, handler) {
    var row = make("div", "setting-row");
    var copy = make("div");
    copy.appendChild(make("h3", "", title));
    copy.appendChild(make("p", "", description));
    row.appendChild(copy);
    row.appendChild(action(buttonLabel, "ghost-button", handler));
    return row;
  }

  function restoreSetting() {
    var row = make("div", "setting-row");
    var copy = make("div");
    copy.appendChild(make("h3", "", "Restore library"));
    copy.appendChild(make("p", "", "Import a HappiShows backup made on this or another device."));
    row.appendChild(copy);
    var label = make("label", "ghost-button", "Choose backup");
    var input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.hidden = true;
    input.addEventListener("change", function () {
      if (input.files && input.files[0]) restoreBackup(input.files[0]);
    });
    label.appendChild(input);
    row.appendChild(label);
    return row;
  }

  async function readSeriesPack(file) {
    var header = new DataView(await file.slice(0, 8).arrayBuffer());
    if (header.byteLength !== 8 || header.getUint32(0) !== 0x48533031) throw new Error("That file is not a HappiShows series pack.");
    var manifestSize = header.getUint32(4, true);
    if (manifestSize < 1 || manifestSize > 65536 || 8 + manifestSize >= file.size) throw new Error("This series pack is incomplete.");
    var manifest;
    try {
      manifest = JSON.parse(await file.slice(8, 8 + manifestSize).text());
    } catch (error) {
      throw new Error("This series pack has an unreadable episode list.");
    }
    if (!manifest || typeof manifest.id !== "string" || !/^[a-z0-9-]{1,80}$/.test(manifest.id) || typeof manifest.title !== "string" ||
        !manifest.title.trim() || !Array.isArray(manifest.episodes) || !manifest.episodes.length || manifest.episodes.length > 99) {
      throw new Error("This series pack has an invalid episode list.");
    }
    var revision = manifest.revision === undefined ? 1 : manifest.revision;
    if (!Number.isSafeInteger(revision) || revision < 1) throw new Error("This series pack has an invalid version.");
    var offset = 8 + manifestSize;
    var parts = [];
    for (var entry of manifest.episodes) {
      if (!entry || typeof entry.title !== "string" || !entry.title.trim() ||
          !Number.isSafeInteger(entry.size) || entry.size < 12 || entry.size > file.size - offset) {
        throw new Error("This series pack has an incomplete episode.");
      }
      var blob = file.slice(offset, offset + entry.size, "video/mp4");
      if (await blob.slice(4, 8).text() !== "ftyp") throw new Error("Each episode in a series pack needs to be an MP4.");
      parts.push({
        title: entry.title.trim().slice(0, 90),
        duration: Number.isFinite(entry.duration) && entry.duration > 0 ? entry.duration : undefined,
        previousSize: Number.isSafeInteger(entry.previousSize) ? entry.previousSize : undefined,
        blob: revision > 1 ? new Blob([await blob.arrayBuffer()], { type: "video/mp4" }) : blob
      });
      offset += entry.size;
    }
    if (offset !== file.size) throw new Error("This series pack has extra or incomplete data.");
    return {
      id: manifest.id,
      revision: revision,
      title: manifest.title.trim().slice(0, 90),
      story: typeof manifest.story === "string" ? manifest.story.trim().slice(0, 1200) : "",
      parts: parts
    };
  }

  function seriesPackProductionId(profile, packId) {
    return "series-pack:" + profile.id + ":" + packId;
  }

  async function saveSeriesPack(pack, profile) {
    var productionId = seriesPackProductionId(profile, pack.id);
    var now = Date.now();
    var packagedEpisodes = new Map();
    var episodes = pack.parts.map(function (part, index) {
      var episodeId = productionId + ":" + (index + 1);
      var videoKey = episodeId + ":video";
      packagedEpisodes.set(episodeId, {
        previousSize: part.previousSize,
        media: { key: videoKey, blob: part.blob, name: part.title + ".mp4", type: part.blob.type,
          size: part.blob.size, updatedAt: now, seriesPackId: pack.id }
      });
      return { id: episodeId, season: 1, episode: index + 1, title: part.title, videoKey: videoKey, runtime: part.duration, releaseStatus: "available" };
    });
    var transaction = state.db.transaction(["productions", "media"], "readwrite");
    var productions = transaction.objectStore("productions");
    var media = transaction.objectStore("media");
    var existingRequest = productions.get(productionId);
    existingRequest.onsuccess = function () {
      var existing = existingRequest.result;
      if (!existing) {
        productions.add({
          id: productionId, type: "series", title: pack.title, story: pack.story, creatorId: profile.id,
          creatorName: profile.displayName, published: true, releaseStatus: "available", createdAt: now, updatedAt: now,
          episodes: episodes, seriesPackRevision: pack.revision
        });
        packagedEpisodes.forEach(function (entry) { media.put(entry.media); });
        return;
      }

      if (pack.revision <= (existing.seriesPackRevision || 1)) return;
      // Upgrade the bundled videos in place, leaving the series and its custom artwork intact.
      (existing.episodes || []).forEach(function (episode) {
        var entry = packagedEpisodes.get(episode.id);
        if (!entry || (episode.videoKey && episode.videoKey !== entry.media.key)) return;
        var videoRequest = media.get(entry.media.key);
        videoRequest.onsuccess = function () {
          var saved = videoRequest.result;
          var previouslyBundled = saved && (saved.seriesPackId === pack.id ||
            (saved.name === entry.media.name && saved.size === entry.previousSize));
          if (!saved || !saved.blob || previouslyBundled) media.put(entry.media);
        };
        episode.videoKey = entry.media.key;
      });
      existing.seriesPackRevision = pack.revision;
      productions.put(existing);
    };
    await transactionDone(transaction);
    return productionId;
  }

  function cleanSeriesTransferCode(value) {
    var code = (value || "").trim();
    if (/^[A-Za-z0-9_-]{24}$/.test(code)) return code;
    code = code.replace(/[\s-]/g, "").toUpperCase();
    return /^[A-HJ-NP-Z2-9]{10}$/.test(code) ? code : null;
  }

  function renderSeriesImport() {
    var page = make("section", "page page-narrow");
    var panel = make("div", "panel form-panel");
    panel.appendChild(make("h1", "", "Import a series"));
    panel.appendChild(make("p", "muted", "Save the episodes to " + state.profile.displayName + "’s HappiShows library on this device."));
    var status = make("p", "file-status");
    status.setAttribute("role", "status");
    var linkToken = state.seriesTransfer;
    if (linkToken) {
      var actions = make("div", "button-row");
      actions.appendChild(action("Add series to HappiShows", "primary-button", function () {
        importFromLaptop(linkToken);
      }));
      panel.appendChild(actions);
    }
    var form = make("form", "series-import-form");
    var codeField = make("div", "field");
    var codeLabel = make("label", "", "Transfer code");
    codeLabel.htmlFor = "series-transfer-code";
    var codeInput = make("input");
    codeInput.id = codeLabel.htmlFor;
    codeInput.type = "text";
    codeInput.maxLength = 24;
    codeInput.autocomplete = "off";
    codeInput.setAttribute("autocapitalize", "characters");
    codeInput.spellcheck = false;
    codeInput.required = true;
    codeField.appendChild(codeLabel);
    codeField.appendChild(codeInput);
    form.appendChild(codeField);
    var submit = make("button", linkToken ? "ghost-button" : "primary-button", "Import from laptop");
    submit.type = "submit";
    form.appendChild(submit);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var code = cleanSeriesTransferCode(codeInput.value);
      if (!code) {
        status.textContent = "Enter the transfer code from the laptop.";
        codeInput.focus();
        return;
      }
      importFromLaptop(code);
    });
    panel.appendChild(form);
    panel.appendChild(status);
    var field = make("div", "field");
    var label = make("label", "", "Series pack from Files");
    label.htmlFor = "series-pack-file";
    var input = make("input");
    input.id = label.htmlFor;
    input.type = "file";
    input.accept = ".happishows-series,application/octet-stream";
    input.addEventListener("change", function () {
      var file = input.files[0];
      input.value = "";
      if (file) importSeries(function () { return file; });
    });
    field.appendChild(label);
    field.appendChild(input);
    panel.appendChild(field);
    page.appendChild(panel);
    main.appendChild(page);

    function importFromLaptop(code) {
      return importSeries(async function () {
        var response = await fetch("/happishows-transfer/" + code, { cache: "no-store" });
        if (!response.ok) throw new Error("Check the transfer code and make sure Pixel Planet is running on the laptop.");
        return response.blob();
      }, code);
    }

    async function importSeries(readFile, laptopCode) {
      if (state.importingSeries) return;
      if (!state.db) {
        status.textContent = "HappiShows storage is unavailable on this device.";
        return;
      }
      var profile = state.profile;
      var token = state.renderToken;
      state.importingSeries = true;
      status.textContent = "Copying the episodes to this device…";
      try {
        var pack = await readSeriesPack(await readFile());
        var productionId = await saveSeriesPack(pack, profile);
        if (laptopCode) writeJSON(LAPTOP_SERIES_KEY + productionId, { code: laptopCode });
        state.seriesTransfer = null;
        var cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("series-transfer");
        window.history.replaceState(null, "", cleanUrl);
        if (state.renderToken === token) {
          navigate("detail", { id: productionId });
          showToast(pack.title + " is ready to watch!");
        }
      } catch (error) {
        status.textContent = error.name === "QuotaExceededError" ? friendlyStorageError(error) :
          (error instanceof TypeError ? "The transfer was interrupted. Check the Wi-Fi connection and try again." :
            (error.message || "HappiShows could not save this series."));
      } finally {
        state.importingSeries = false;
      }
    }
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(",");
    var mimeMatch = parts[0].match(/data:([^;]+)/);
    var binary = atob(parts[1]);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mimeMatch ? mimeMatch[1] : "application/octet-stream" });
  }

  async function exportBackup() {
    if (!state.db) {
      showToast("The local production library is unavailable.");
      return;
    }
    showToast("Preparing your private backup…", 8000);
    try {
      var productions = await allProductions();
      var keys = Array.from(new Set(productions.reduce(function (all, production) {
        return all.concat(mediaKeysFor(production));
      }, [])));
      var media = [];
      for (var i = 0; i < keys.length; i += 1) {
        var item = await getMedia(keys[i]);
        if (item && item.blob) {
          media.push({
            key: item.key,
            name: item.name,
            type: item.type,
            size: item.size,
            data: await blobToDataUrl(item.blob)
          });
        }
      }
      var backup = {
        app: "HappiShows",
        version: 1,
        exportedAt: new Date().toISOString(),
        profiles: state.profiles,
        activeProfileId: state.profile ? state.profile.id : null,
        productions: productions,
        media: media
      };
      var blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "happishows-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Backup downloaded. Keep it somewhere safe.");
    } catch (error) {
      showToast("HappiShows could not create that backup. Very large media files may need to be backed up separately.", 6500);
    }
  }

  async function restoreBackup(file) {
    try {
      var data = JSON.parse(await file.text());
      if (!data || data.app !== "HappiShows" || data.version !== 1 || !Array.isArray(data.productions)) {
        throw new Error("Not a HappiShows backup.");
      }
      confirmAction("Restore this HappiShows backup?", "Productions with the same IDs will be replaced. Other productions on this device will stay.", "Restore backup", async function () {
        try {
          for (var i = 0; i < data.productions.length; i += 1) {
            await saveProduction(data.productions[i], []);
          }
          for (var j = 0; j < (data.media || []).length; j += 1) {
            var item = data.media[j];
            var blob = dataUrlToBlob(item.data);
            var transaction = state.db.transaction("media", "readwrite");
            transaction.objectStore("media").put({ key: item.key, blob: blob, name: item.name, type: item.type, size: item.size, updatedAt: Date.now() });
            await transactionDone(transaction);
          }
          if (Array.isArray(data.profiles) && data.profiles.length) {
            var merged = state.profiles.slice();
            data.profiles.forEach(function (profile) {
              merged = merged.filter(function (item) { return item.id !== profile.id; });
              merged.push(profile);
            });
            setProfiles(merged);
          }
          showToast("HappiShows library restored!");
          renderApp();
        } catch (error) {
          showToast(friendlyStorageError(error), 7000);
        }
      });
    } catch (error) {
      showToast("That file is not a valid HappiShows backup.");
    }
  }

  function renderApp() {
    if (!state.profile) {
      renderWelcome();
      return;
    }
    updateChrome();
    releaseUrls();
    var token = ++state.renderToken;
    main.className = "";
    main.textContent = "";
    var loading = make("section", "page");
    loading.appendChild(make("p", "muted", "Opening your HappiShows library…"));
    main.appendChild(loading);
    Promise.all([allProductions(), houseMovie()]).then(function (results) {
      if (token !== state.renderToken) return;
      var productions = results[0];
      /* Shown alongside his own productions, but kept out of the Studio and
         the profile: it is a file in a folder, not something to edit here. */
      var shelves = results[1] ? productions.concat(results[1]) : productions;
      main.textContent = "";
      if (state.route === "home") renderHome(shelves, token);
      else if (state.route === "movies") renderCatalogue("movie", shelves, token);
      else if (state.route === "series") renderCatalogue("series", productions, token);
      else if (state.route === "studio") renderStudio(productions, token);
      else if (state.route === "profile") renderProfile(productions, token);
      else if (state.route === "series-import") renderSeriesImport();
      else if (state.route === "series-watch") renderLaptopSeries(productions, token);
      else if (state.route === "detail") {
        var production = state.routeOptions.id === FEATURED.id ? FEATURED : shelves.find(function (item) { return item.id === state.routeOptions.id; });
        renderDetail(production, token);
      }
      else navigate("home");
    });
  }

  async function init() {
    shell.hidden = false;
    setupIntro();
    state.profiles = readJSON(PROFILE_KEY, []);
    try {
      state.db = await openDatabase();
    } catch (error) {
      state.dbError = error;
    }
    $all("[data-route]").forEach(function (button) {
      button.addEventListener("click", function () { navigate(button.getAttribute("data-route")); });
    });
    window.addEventListener("pageshow", checkForReturningViewer);
    document.addEventListener("visibilitychange", checkForReturningViewer);
    window.addEventListener("beforeunload", releaseUrls);
    renderApp();
  }

  init();
})();
