(function () {
  "use strict";
  var EVENTS = window.EVENTS, SPOTS = window.SPOTS;
  var KEY = "scavenger-hunt-v1", MIN = 1, MAX = 30;
  var app = document.getElementById("app");
  var openStops = {};     // which stops are expanded in setup
  var view = "play";      // play | gate | setup | bring (import clues) | import (a shared link)
  var incoming = null;
  var bring = { text: "", result: null, error: "" };

  /* ---------- data ---------- */

  function str(v, max) { return typeof v === "string" ? v.slice(0, max) : ""; }
  function own(o, k) { return typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); }

  // The event's own stop for this position if its spot is free, else any unused spot, else a blank to fill in.
  function defaultStop(eventId, i, stops) {
    var base = EVENTS[eventId].stops[i];
    var free = function (k) {
      return (!SPOTS[k].only || SPOTS[k].only === eventId) && !(stops || []).some(function (s) { return s.spot === k; });
    };
    var spot = base && free(base.spot) ? base.spot : Object.keys(SPOTS).filter(free)[0] || "custom";
    return { spot: spot, place: "", riddle: "", hint: "", code: "" };
  }
  function stopLabel(i) { return "Clue " + (i + 1); }
  function clues(n) { return n + (n === 1 ? " clue" : " clues"); }

  function defaultHunt(eventId) {
    return { event: eventId, title: "", kids: "", level: "easy", codes: false, tag: window.TagArt.clean(), days: [],
      stops: EVENTS[eventId].stops.map(function (_, i) { return defaultStop(eventId, i); }) };
  }

  // The name of a photo saved on this device.
  function photoName(v) { return typeof v === "string" && /^p[a-z0-9]{1,20}$/.test(v) ? v : ""; }
  // Does this clue show a built-in line that counts, like "On the third day..."? Its photo then belongs to that
  // day (h.days), not to the clue, so it stays put when clues move. Every other photo is the clue's own (stop.photo).
  function daily(h, i) { var e = EVENTS[h.event]; return !!e.numbered && !!e.stops[i] && typeof h.stops[i].subtitle !== "string"; }
  function photoId(h, i) { return (daily(h, i) && h.days[i]) || h.stops[i].photo || ""; }
  function setPhoto(h, i, name) { h.stops[i].photo = ""; if (daily(h, i)) h.days[i] = name; else h.stops[i].photo = name; }
  // Changing whether a clue uses its day's line keeps the photo on that clue.
  function setSubtitle(h, i, v) {
    var s = h.stops[i], was = daily(h, i), name = photoId(h, i);
    s.subtitle = v;
    if (daily(h, i) === was) return;
    if (was) { h.days[i] = ""; s.photo = name; }
    else if (!h.days[i]) { h.days[i] = s.photo; s.photo = ""; }
  }

  // Everything loaded from storage or a link passes through here.
  function cleanHunt(raw) {
    if (!raw || typeof raw !== "object" || !own(EVENTS, raw.event) || !Array.isArray(raw.stops)) return null;
    var stops = raw.stops.slice(0, MAX).map(function (s) {
      s = s || {};
      return { spot: own(SPOTS, s.spot) ? s.spot : "custom", place: str(s.place, 120), riddle: str(s.riddle, 1500), hint: str(s.hint, 500), code: str(s.code, 30),
        subtitle: typeof s.subtitle === "string" ? s.subtitle.slice(0, 200) : null, // null: use the built-in line. "": cleared on purpose.
        photo: photoName(s.photo) };
    });
    while (stops.length < MIN) stops.push(defaultStop(raw.event, stops.length, stops));
    var numbered = EVENTS[raw.event].numbered, days = numbered && Array.isArray(raw.days) ? EVENTS[raw.event].stops.map(function (_, i) { return photoName(raw.days[i]); }) : [];
    var out = { event: raw.event, title: str(raw.title, 80), kids: str(raw.kids, 80),
      level: ["easy", "medium", "hard"].indexOf(raw.level) >= 0 ? raw.level : "easy", codes: raw.codes === true, tag: window.TagArt.clean(raw.tag), days: days, stops: stops };
    // Hunts saved before days had their own photos kept them on the clues.
    if (numbered && !Array.isArray(raw.days)) stops.forEach(function (s, i) { if (daily(out, i)) { days[i] = s.photo; s.photo = ""; } });
    return out;
  }

  function freshProgress() { return { at: 0, phase: "cover", hints: 0 }; }

  // Photos for the tags. Kept apart from the hunt so they never go into a share link.
  // photos[event] is the list shared by all its tags. photos.clues holds single clues' own photos, by the name in stop.photo.
  var PHOTOS = "scavenger-hunt-photos-v2", OLD_PHOTOS = "scavenger-hunt-photos-v1", MAX_PHOTOS = 6, photoMsg = "", photoAt = "", photosStored = null;
  var NO_ROOM = "There isn't room on this device to save that photo. Remove one you don't need, then try again.";
  var photos = loadPhotos();
  function isPhoto(v) { return typeof v === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(v); }
  // The first version with photos deletes any it doesn't recognize, and may still be open in another tab.
  // So this version keeps them under a new name, and moves over whatever it finds under the old one.
  function movePhotos() {
    var old = localStorage.getItem(OLD_PHOTOS);
    if (old === null) return;
    var from = {}, to = {};
    try { from = JSON.parse(old) || {}; } catch (e) { /* damaged */ }
    try { to = JSON.parse(localStorage.getItem(PHOTOS)) || {}; } catch (e) { /* damaged */ }
    Object.keys(EVENTS).forEach(function (id) {
      var have = Array.isArray(to[id]) ? to[id] : [], more = Array.isArray(from[id]) ? from[id] : [];
      to[id] = have.concat(more.filter(function (p) { return have.indexOf(p) < 0; })).slice(0, MAX_PHOTOS);
    });
    to.clues = Object.assign({}, from.clues, to.clues);
    localStorage.removeItem(OLD_PHOTOS); // first, to make room
    try { localStorage.setItem(PHOTOS, JSON.stringify(to)); } catch (e) { localStorage.setItem(OLD_PHOTOS, old); }
  }
  function loadPhotos() {
    var out = {}, raw = null;
    try { movePhotos(); photosStored = localStorage.getItem(PHOTOS); raw = JSON.parse(photosStored); } catch (e) { /* storage off or damaged */ }
    Object.keys(EVENTS).forEach(function (id) { out[id] = raw && Array.isArray(raw[id]) ? raw[id].filter(isPhoto).slice(0, MAX_PHOTOS) : []; });
    out.clues = {};
    var one = raw && raw.clues && typeof raw.clues === "object" ? raw.clues : {};
    Object.keys(one).forEach(function (k) { if (isPhoto(one[k])) out.clues[k] = one[k]; });
    return out;
  }
  // Returns false, and puts everything back, if it doesn't fit. Adding a photo must leave spare room, so the hunt itself can always be saved.
  function savePhotos() {
    var old = photosStored, text = JSON.stringify(photos), spare = PHOTOS + "-spare";
    try {
      localStorage.setItem(PHOTOS, text);
      if (text.length > (old || "").length) {
        localStorage.setItem(spare, new Array(300001).join("x"));
        localStorage.removeItem(spare);
      }
      photosStored = text;
      return true;
    } catch (e) {
      try { localStorage.removeItem(spare); if (old === null) localStorage.removeItem(PHOTOS); else localStorage.setItem(PHOTOS, old); } catch (x) { /* storage off */ }
      photos = loadPhotos();
      return false;
    }
  }
  function photoNamed(name) { return name && own(photos.clues, name) ? photos.clues[name] : ""; }
  function photoOf(h, i) { return photoNamed(photoId(h, i)); }
  function photoNames(h) { return h.days.concat(h.stops.map(function (s) { return s.photo; })).filter(Boolean); }
  // Forget photos whose clue is gone.
  function tidyPhotos() {
    var used = {};
    Object.keys(state.hunts).forEach(function (id) { photoNames(state.hunts[id]).forEach(function (n) { used[n] = true; }); });
    var extra = function (k) { return !own(used, k); };
    if (!Object.keys(photos.clues).some(extra)) return;
    photos = loadPhotos();
    Object.keys(photos.clues).filter(extra).forEach(function (k) { delete photos.clues[k]; });
    savePhotos();
  }
  // Crop to a square and shrink, so a phone photo takes very little room.
  function shrink(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var side = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas");
        c.width = c.height = 400;
        var g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, 400, 400);
        g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 400, 400);
        URL.revokeObjectURL(url);
        ok(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); fail(); };
      img.src = url;
    });
  }

  // A tab still running an older version of this app saves hunts without their tag style or photo names.
  // This copy puts them back, so the photos aren't mistaken for unused ones and deleted.
  var LOOKS = "scavenger-hunt-looks-v1";
  function clueText(s) { return [s.spot, s.place, s.riddle].join("\n"); }
  function saveLooks() {
    var out = {};
    Object.keys(state.hunts).forEach(function (id) {
      var h = state.hunts[id];
      out[id] = { tag: h.tag, days: h.days, clues: h.stops.filter(function (s) { return s.photo; }).map(function (s) { return [clueText(s), s.photo]; }) };
    });
    localStorage.setItem(LOOKS, JSON.stringify(out));
  }
  function restoreLook(raw, look) {
    if (!raw || typeof raw !== "object" || !look || !Array.isArray(raw.stops)) return raw;
    var out = Object.assign({}, raw);
    if (!Array.isArray(raw.days) && Array.isArray(look.days)) out.days = look.days;
    if (raw.tag) return out;
    out.tag = look.tag;
    var left = Array.isArray(look.clues) ? look.clues.slice() : [];
    out.stops = raw.stops.map(function (s) {
      var k = s ? left.findIndex(function (c) { return Array.isArray(c) && c[0] === clueText(s); }) : -1;
      return k < 0 ? s : Object.assign({}, s, { photo: left.splice(k, 1)[0][1] });
    });
    return out;
  }

  var stored = null; // what this tab last read from or wrote to storage
  function load() {
    var s = { active: "christmas", hunts: {}, progress: {} }, raw = null, looks = null;
    try { looks = JSON.parse(localStorage.getItem(LOOKS)); } catch (e) { /* storage off or damaged */ }
    try { stored = localStorage.getItem(KEY); raw = JSON.parse(stored); } catch (e) { /* storage off or damaged: use defaults */ }
    if (raw && typeof raw === "object") {
      if (own(EVENTS, raw.active)) s.active = raw.active;
      Object.keys(EVENTS).forEach(function (id) {
        var h = cleanHunt(restoreLook(raw.hunts && raw.hunts[id], looks && looks[id]));
        if (!h) return;
        s.hunts[id] = h;
        var p = raw.progress && raw.progress[id];
        if (p && Number.isInteger(p.at) && p.at >= 0 && p.at < h.stops.length && ["cover", "clue", "found", "done"].indexOf(p.phase) >= 0)
          s.progress[id] = { at: p.at, phase: p.phase, hints: p.hints === 1 || p.hints === 2 ? p.hints : 0 };
      });
    }
    return s;
  }
  function save() { try { var text = JSON.stringify(state); localStorage.setItem(KEY, text); stored = text; saveLooks(); } catch (e) { /* still playable without saving */ } tidyPhotos(); }

  var state = load();
  function hunt() { return state.hunts[state.active] || (state.hunts[state.active] = defaultHunt(state.active)); }
  function prog() { return state.progress[state.active] || (state.progress[state.active] = freshProgress()); }
  function ev() { return EVENTS[state.active]; }

  // Compare secret words by letters and numbers only, so spaces, case and accents don't matter.
  function letters(v) { return v.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toUpperCase(); }

  // A clue's own word, or the built-in one for this position. One clue's word never changes another's: problems() reports a clash.
  function codeFor(h, i) {
    var s = h.stops[i], base = EVENTS[h.event].stops[i];
    return letters(s.code) ? s.code.trim() : base ? base.code : "STAR" + (i + 1);
  }
  // Once any clue has a saved word, save one for each new clue too, so it can't match a word already in use.
  function giveWord(h, i) {
    if (letters(h.stops[i].code) || !h.stops.some(function (s) { return letters(s.code); })) return;
    var used = h.stops.map(function (_, k) { return k === i ? "" : letters(codeFor(h, k)); }), word = codeFor(h, i), n = i + 1;
    while (used.indexOf(letters(word)) >= 0) word = "STAR" + n++;
    h.stops[i].code = word;
  }

  function stopInfo(h, i) {
    var s = h.stops[i], e = EVENTS[h.event], base = e.stops[i] || {}, spot = SPOTS[s.spot];
    var stock = !s.riddle.trim() && e.stops.filter(function (b) { return b.spot === s.spot; })[0];
    var line = (e.numbered ? base.verse : stock && stock.verse) || "", mine = typeof s.subtitle === "string";
    return {
      place: spot ? spot.name : s.place,
      riddle: s.riddle.trim() || (spot ? spot[h.level] : ""),
      hint: s.hint.trim() || (spot ? spot.hint : ""),
      tip: spot ? spot.tip : "",
      line: line,
      verse: mine ? s.subtitle.trim() : line,
      twist: !mine && s.spot === base.spot && !s.riddle.trim() ? base.twist || "" : "",
      code: codeFor(h, i)
    };
  }

  function unfinished(h) {
    return h.stops.map(function (_, i) {
      var s = stopInfo(h, i), gaps = [!s.place.trim() && "a hiding place", !s.riddle && "a riddle"].filter(Boolean);
      return gaps.length ? stopLabel(i) + " needs " + gaps.join(" and ") + "." : "";
    }).filter(Boolean);
  }

  function problems(h) {
    var out = [], seen = {}, words = {};
    h.stops.forEach(function (s, i) {
      var n = stopLabel(i), info = stopInfo(h, i);
      if (!info.place.trim()) out.push(n + " needs a hiding place.");
      if (!info.riddle) out.push(n + " needs a riddle.");
      var k = info.place.trim().toLowerCase();
      if (k && seen[k]) out.push(n + " and " + seen[k] + " both use " + info.place + ".");
      else if (k) seen[k] = n;
      if (!h.codes) return;
      var w = letters(info.code);
      if (own(words, w)) out.push(n + " and " + words[w] + " have the same secret word, " + info.code + ". Change one of them.");
      else words[w] = n;
    });
    return out;
  }

  /* ---------- share links: the hunt lives in the #fragment, which browsers never send to a server ---------- */

  function encode(h) {
    var bytes = new TextEncoder().encode(JSON.stringify(h)), bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decode(t) {
    try {
      var bin = atob(t.replace(/-/g, "+").replace(/_/g, "/"));
      return cleanHunt(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, function (c) { return c.charCodeAt(0); }))));
    } catch (e) { return null; }
  }
  function readHash() {
    var m = /^#hunt=([\w-]+)$/.exec(location.hash);
    if (!m) return;
    incoming = decode(m[1]);
    view = "import";
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* some file:// contexts */ }
  }

  /* ---------- tiny DOM helper: text is always set as text, never as HTML ---------- */

  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function add(c) {
      if (Array.isArray(c)) c.forEach(add);
      else if (c != null && c !== false) el.append(c);
    });
    return el;
  }
  function btn(cls, text, fn, extra) { return h("button", Object.assign({ type: "button", class: cls, onclick: fn }, extra), text); }

  /* ---------- ornaments ---------- */

  var SHAPES = {
    pear: "M0 6C6 6 7 13 8 18C9 24 16 27 16 36C16 45 9 50 0 50S-16 45-16 36C-16 27-9 24-8 18C-7 13-6 6 0 6Z",
    balloon: "M0 6C11 6 17 14 17 24C17 34 8 43 3 46L6 51H-6L-3 46C-8 43-17 34-17 24C-17 14-11 6 0 6Z",
    egg: "M0 6C9 6 16 21 16 32C16 43 9 50 0 50S-16 43-16 32C-16 21-9 6 0 6Z",
    coin: "M0 8A20 20 0 1 1 0 48A20 20 0 1 1 0 8Z"
  };
  var NUM_Y = { pear: 41, balloon: 29, egg: 36, coin: 33 };
  function ornSvg(token, n) {
    return '<path class="stem" d="M0 -4V8"/><path class="orn" d="' + SHAPES[token] + '"/><text class="num" y="' + NUM_Y[token] + '">' + n + "</text>";
  }
  // open: called with a clue's index when it's tapped. Solved clues can be opened, and so can the current one while looking back.
  function garland(total, lit, now, fresh, shown, open) {
    var rows = total <= 6 ? 1 : total <= 14 ? 2 : 3, per = Math.ceil(total / rows), W = 380, out = "", H, spots = [];
    var scale = Math.min(1, W / per / 46), gap = 24 + 56 * scale;
    H = Math.round(rows * gap + 8);
    for (var r = 0; r < rows; r++) {
      var y0 = 8 + r * gap, n = Math.min(per, total - r * per);
      out += '<path class="string" d="M0 ' + y0 + "Q" + W / 2 + " " + (y0 + 44) + " " + W + " " + y0 + '"/>';
      for (var i = 0; i < n; i++) {
        var idx = r * per + i, t = (i + 0.5) / n, y = y0 + 88 * t * (1 - t);
        var cls = (idx < lit ? "lit" : idx === now ? "now" : "") + (idx === fresh ? " fresh" : "") + (idx === shown ? " shown" : "");
        if (idx < lit || (shown >= 0 && idx === now)) spots.push({ idx: idx, x: W * t, y: y - 4 * scale, w: Math.min(W / n, 64), h: 56 * scale });
        out += '<g transform="translate(' + (W * t).toFixed(1) + " " + y.toFixed(1) + ") scale(" + scale.toFixed(2) + ')"><g class="' + cls + '">' + ornSvg(ev().token, idx + 1) + "</g></g>";
      }
    }
    var box = h("div", { class: "garlandbox" });
    box.innerHTML = '<svg class="garland" role="img" aria-label="' + lit + " of " + clues(total) + ' solved" viewBox="0 0 ' + W + " " + H + '">' + out + "</svg>";
    spots.forEach(function (s) {
      var b = h("button", { type: "button", class: "peek", "aria-label": s.idx < lit ? "Look back at " + stopLabel(s.idx) : "Back to " + stopLabel(s.idx), "aria-current": s.idx === shown && "true", onclick: function () { open(s.idx); } });
      b.style.left = (s.x - s.w / 2) / W * 100 + "%"; b.style.width = s.w / W * 100 + "%";
      b.style.top = s.y / H * 100 + "%"; b.style.height = s.h / H * 100 + "%";
      box.append(b);
    });
    return box;
  }

  /* ---------- play screens ---------- */

  var peek = -1; // the solved clue being looked back at. Never saved, so the kids' place is safe.
  function look(i) { peek = i; hush(); render(); }

  function go(changes) { peek = -1; Object.assign(prog(), changes); save(); hush(); render(); }
  function hush() { if (window.speechSynthesis) speechSynthesis.cancel(); }
  function speak(text) {
    hush();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  function play() {
    var hu = hunt(), p = prog(), total = hu.stops.length;
    p.at = Math.min(p.at, total - 1);
    var foundCount = p.phase === "done" ? total : p.phase === "found" ? p.at + 1 : p.at;
    if (peek >= foundCount) peek = -1;
    var now = p.phase === "clue" ? p.at : -1;
    var top = garland(total, foundCount, now, p.phase === "found" && peek < 0 ? p.at : -1, peek, function (i) { look(i === now ? -1 : i); });
    return [top, peek >= 0 ? lookBack(hu, now) : ({ cover: cover, clue: clue, found: found, done: done })[p.phase](hu, p, total),
      h("div", { class: "foot" },
        foundCount > 0 && peek < 0 && h("p", {}, "Tap a glowing " + ev().token + " to look back at that clue."),
        btn("link", "Grown-ups", function () { peek = -1; view = "gate"; hush(); render(); }))];
  }

  function cover(hu) {
    // The stock welcomes can name a number of clues, so only use them at the stock length.
    var e = ev(), stock = hu.stops.length === e.stops.length, msg = h("p", { role: "alert", class: "msg" });
    return h("main", { class: "stage cover" },
      hu.kids.trim() && h("p", { class: "names" }, "For " + hu.kids.trim()),
      h("h1", { tabindex: "-1" }, hu.title.trim() || e.title),
      h("p", {}, stock ? e.welcome : hu.stops.length === 1 ? "One clue to solve. Can you find the secret spot?" : clues(hu.stops.length) + " to solve. Each one leads to a secret spot."),
      btn("primary", "Start the hunt", function () {
        if (unfinished(hu).length) msg.textContent = "This hunt isn't ready yet. Ask a grown-up to finish setting it up.";
        else go({ at: 0, phase: "clue", hints: 0 });
      }), msg);
  }

  function clue(hu, p) {
    var s = stopInfo(hu, p.at), hints = h("div", { class: "hints", "aria-live": "polite" });
    var helpBtn = btn("quiet", "", function () { p.hints++; save(); showHints(); });
    // Skip straight to the answer when a custom stop has no hint.
    function showHints() {
      hints.replaceChildren();
      if (p.hints >= 1 && s.hint) hints.append(h("p", { class: "hint" }, s.hint));
      if (p.hints >= 2 || (p.hints >= 1 && !s.hint)) { hints.append(h("p", { class: "hint" }, s.place.trim() ? "Look here: " + s.place + "." : "Ask a grown-up where to look.")); helpBtn.hidden = true; }
      helpBtn.textContent = p.hints === 0 && s.hint ? "Give us a hint" : "Tell us the answer";
    }
    showHints();
    var next = function () { go({ phase: "found" }); }, check;
    if (hu.codes) {
      var input = h("input", { id: "code", autocomplete: "off", autocapitalize: "characters", spellcheck: "false" });
      var msg = h("p", { class: "msg", role: "alert" });
      check = h("form", { class: "codeform", onsubmit: function (x) {
        x.preventDefault();
        if (letters(input.value) === letters(s.code)) next();
        else { msg.textContent = "Not that word. Check the tag at the hiding place."; input.select(); }
      } }, h("label", { for: "code" }, "Secret word from the tag"), input, msg, h("button", { class: "primary", type: "submit" }, "We found it!"));
    } else check = btn("primary", "We found it!", next);
    return h("main", { class: "stage" },
      h("div", { class: "tag" },
        h("p", { class: "verse" }, s.verse || stopLabel(p.at), s.twist && h("strong", {}, s.twist)),
        h("h1", { class: "riddle", tabindex: "-1" }, s.riddle || "This clue isn't ready yet. Ask a grown-up!"), hints),
      h("div", { class: "row" }, helpBtn,
        window.speechSynthesis && btn("quiet", "Read it aloud", function () { speak([s.verse, s.twist, s.riddle].join(" ")); })),
      check);
  }

  function lookBack(hu, now) {
    var s = stopInfo(hu, peek);
    return h("main", { class: "stage" },
      h("div", { class: "tag" },
        h("p", { class: "verse" }, s.verse || stopLabel(peek), s.twist && h("strong", {}, s.twist)),
        h("h1", { class: "riddle", tabindex: "-1" }, s.riddle),
        h("div", { class: "hints" }, h("p", { class: "hint" }, stopLabel(peek) + " is solved!" + (s.place.trim() ? " The answer was " + s.place.trim() + "." : "")))),
      window.speechSynthesis && h("div", { class: "row" }, btn("quiet", "Read it aloud", function () { speak([s.verse, s.twist, s.riddle].join(" ")); })),
      btn("primary", now >= 0 ? "Back to " + stopLabel(now).toLowerCase() : "Back to the hunt", function () { look(-1); }));
  }

  function bigOrnament(n) {
    var box = h("div", { "aria-hidden": "true" });
    box.innerHTML = '<svg class="bigorn" viewBox="-24 -6 48 60">' + ornSvg(ev().token, n) + "</svg>";
    return box;
  }

  function found(hu, p, total) {
    var last = p.at === total - 1, left = total - p.at - 1;
    return h("main", { class: "stage found" }, bigOrnament(p.at + 1),
      h("h1", { tabindex: "-1" }, "You found it!"),
      h("p", {}, total === 1 ? "You solved it." : last ? "That was the very last clue." : left === 1 ? "Just one more clue." : left + " clues to go."),
      btn("primary", last ? "See your finished hunt" : "Next clue", function () { go(last ? { phase: "done" } : { at: p.at + 1, phase: "clue", hints: 0 }); }));
  }

  function done(hu, p, total) {
    var e = ev();
    return h("main", { class: "stage found" }, bigOrnament(total),
      h("h1", { tabindex: "-1" }, hu.kids.trim() ? "Hooray, " + hu.kids.trim() + "!" : "Hooray!"),
      h("p", {}, total === e.stops.length ? e.finale : "You solved " + (total === 1 ? "the clue!" : "all " + clues(total) + "!")));
  }

  /* ---------- grown-ups ---------- */

  function gate() {
    var a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    var input = h("input", { id: "gate", inputmode: "numeric", autocomplete: "off" }), msg = h("p", { class: "msg", role: "alert" });
    return h("form", { class: "gate", onsubmit: function (x) {
      x.preventDefault();
      if (Number(input.value) === a * b) { view = "setup"; render(); }
      else { msg.textContent = "That's not it. Try again."; input.select(); }
    } }, h("h1", { tabindex: "-1" }, "Grown-ups only"), h("p", {}, "The answers are in here."),
      h("label", { for: "gate" }, "What is " + a + " × " + b + "?"), input, msg,
      h("button", { class: "primary", type: "submit" }, "Open setup"),
      btn("link", "Back to the hunt", function () { view = "play"; render(); }));
  }

  function field(label, control) { return h("label", {}, label, control); }
  function select(id, options, value, onchange) {
    return h("select", { id: id, onchange: function (x) { onchange(x.target.value); } }, options.map(function (o) {
      var el = h("option", { value: o[0] }, o[1]); el.selected = String(o[0]) === String(value); return el;
    }));
  }

  function written(list) { return list.some(function (s) { return s.riddle.trim() || s.hint.trim() || s.place.trim() || (s.subtitle || "").trim() || (s.code.trim() && !builtInWord(s.code)); }); }
  function added(list) { return written(list) || list.some(function (s) { return photoNamed(s.photo); }); }
  function builtInWord(c) { return /^STAR\d+$/.test(c) || Object.keys(EVENTS).some(function (k) { return EVENTS[k].stops.some(function (b) { return b.code === c; }); }); }

  function setup() {
    var hu = hunt(), p = prog(), e = ev(), warnBox = h("div", { "aria-live": "polite" });
    function touch() { save(); warn(); tagsLater(); showSample(); }
    var sample = h("div", { class: "sample" });
    // The sample is a clue with its own photo, if there is one.
    function showSample() { sample.replaceChildren(tagFor(hu, Math.max(0, hu.stops.findIndex(function (_, i) { return photoOf(hu, i); })))); }
    function style(key, label, choices) {
      return field(label, select("tag-" + key, Object.keys(choices).map(function (k) { return [k, choices[k]]; }), hu.tag[key], function (v) { hu.tag[key] = v; redraw(); }));
    }
    function warn() {
      var list = problems(hu);
      warnBox.replaceChildren();
      if (list.length) warnBox.append(h("p", { class: "warn" }, list.join(" ")));
    }
    function redraw() { save(); render(); }
    function text(tag, obj, key, props) {
      return h(tag, Object.assign({ value: obj[key], oninput: function (x) { obj[key] = x.target.value; touch(); } }, props));
    }

    function setCount(v) {
      var had = hu.stops.length;
      v = Math.max(MIN, Math.min(MAX, Math.round(Number(v)) || had));
      if (v < had && added(hu.stops.slice(v))) {
        if (!window.confirm("This removes clues with your own words or photos. Remove them?")) v = had;
        pressing = false; // the question swallows the end of the press that opened it
      }
      while (hu.stops.length < v) { hu.stops.push(defaultStop(hu.event, hu.stops.length, hu.stops)); giveWord(hu, hu.stops.length - 1); }
      hu.stops.length = v;
      if (v > had) grew(had);
      if (p.at >= v) Object.assign(p, { at: v - 1, phase: "done", hints: 0 }); // everything left is already solved
      save(); renderSoon();
    }
    function grew(had) { if (p.phase === "done") Object.assign(p, { at: had, phase: "clue", hints: 0 }); }
    function addBlank() {
      var had = hu.stops.length;
      hu.stops.push({ spot: "custom", place: "", riddle: "", hint: "", code: "" });
      giveWord(hu, had);
      openStops[had] = true;
      grew(had); redraw();
      document.getElementById("place" + had).focus();
    }
    // Moving a clue the kids have solved, or moving one ahead of it, would make them skip or repeat one,
    // so that starts the hunt over (after asking).
    var solved = p.phase === "clue" ? p.at : p.phase === "found" ? p.at + 1 : 0;
    function moveStop(from, to, focusOn) {
      to = Math.max(0, Math.min(hu.stops.length - 1, to));
      if (from >= hu.stops.length || to === from) return;
      if (Math.min(from, to) < solved) {
        if (!window.confirm("The kids have already solved " + clues(solved) + ". Changing this part of the order starts the hunt over from clue 1.\n\nMove it anyway?")) return;
        Object.assign(p, freshProgress());
      }
      // Each secret word travels with its clue.
      if (hu.codes) hu.stops.map(function (_, i) { return codeFor(hu, i); }).forEach(function (c, i) { hu.stops[i].code = c; });
      var current = hu.stops[p.at], open = hu.stops.map(function (_, i) { return !!openStops[i]; });
      hu.stops.splice(to, 0, hu.stops.splice(from, 1)[0]);
      open.splice(to, 0, open.splice(from, 1)[0]);
      openStops = Object.assign({}, open);
      if (p.phase === "clue" && hu.stops[p.at] !== current) p.hints = 0;
      redraw();
      var target = [focusOn, "down", "up", "grip"].map(function (k) { return document.getElementById(k + to); }).filter(function (el) { return el && !el.disabled; })[0];
      if (target) target.focus({ preventScroll: focusOn === "grip-drag" });
      setTimeout(function () { var m = document.getElementById("moved"); if (m) m.textContent = (stopInfo(hu, to).place || "That clue") + " is now clue " + (to + 1) + "."; }, 50);
    }

    // Drag by the handle, with mouse, pen or finger. Rows slide with transforms and the hunt changes on release.
    function dragStop(x, from) {
      if (x.button) return;
      var grip = x.currentTarget, rows = Array.prototype.slice.call(document.querySelectorAll(".stop")), row = rows[from];
      var boxes = rows.map(function (r) { var b = r.getBoundingClientRect(); return { mid: b.top + window.scrollY + b.height / 2, height: b.height }; });
      var step = rows[1] ? boxes[from].height + parseFloat(getComputedStyle(row.parentNode).rowGap) : 0;
      var startY = x.clientY + window.scrollY, y = x.clientY, to = from, live = true, moved = false;
      function place() {
        var dy = y + window.scrollY - startY, mid = boxes[from].mid + dy;
        to = from;
        while (to < rows.length - 1 && mid > boxes[to + 1].mid) to++;
        while (to > 0 && mid < boxes[to - 1].mid) to--;
        rows.forEach(function (r, i) {
          r.style.transform = "translateY(" + (i === from ? dy : i > from && i <= to ? -step : i < from && i >= to ? step : 0) + "px)";
        });
      }
      function scroll() {
        if (!live) return;
        if (!moved) return requestAnimationFrame(scroll); // a press alone never moves anything
        var edge = 80, speed = y < edge ? y - edge : y > window.innerHeight - edge ? y - window.innerHeight + edge : 0;
        if (speed) { window.scrollBy(0, speed / 6); place(); }
        requestAnimationFrame(scroll);
      }
      function stop(commit) {
        if (!live) return;
        live = false;
        document.removeEventListener("keydown", cancel, true);
        rows.forEach(function (r) { r.style.transform = ""; r.classList.remove("dragging"); });
        row.parentNode && row.parentNode.classList.remove("sorting");
        if (commit && moved) moveStop(from, to, "grip-drag");
      }
      function cancel(k) { if (k.key === "Escape") { k.preventDefault(); stop(false); } }
      x.preventDefault();
      grip.focus({ preventScroll: true });
      grip.setPointerCapture(x.pointerId);
      row.classList.add("dragging"); row.parentNode.classList.add("sorting");
      grip.onpointermove = function (m) { if (!live) return; if (Math.abs(m.clientY - x.clientY) > 4) moved = true; if (moved) { y = m.clientY; place(); } };
      grip.onpointerup = function () { stop(true); };
      grip.onpointercancel = grip.onlostpointercapture = function () { stop(false); };
      document.addEventListener("keydown", cancel, true);
      requestAnimationFrame(scroll);
    }
    function gripFor(i, place) {
      var g = h("button", { type: "button", class: "grip", id: "grip" + i, title: "Drag to reorder", "aria-label": "Move " + stopLabel(i) + (place ? ", " + place : "") + ". Drag, or press the up and down arrow keys.",
        onpointerdown: function (x) { dragStop(x, i); },
        onkeydown: function (x) {
          if (x.key !== "ArrowUp" && x.key !== "ArrowDown") return;
          x.preventDefault(); moveStop(i, i + (x.key === "ArrowUp" ? -1 : 1), "grip");
        } });
      g.innerHTML = '<svg viewBox="0 0 16 24" width="16" height="24" aria-hidden="true"><g fill="currentColor"><circle cx="4" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="12" cy="19" r="2"/></g></svg>';
      return g;
    }

    function removeStop(i) {
      if (added([hu.stops[i]]) && !window.confirm("Remove this clue? What you added to it will be lost.")) return;
      hu.stops.splice(i, 1);
      var end = hu.stops.length - 1;
      if (i < p.at) p.at--;
      else if (i === p.at && (p.phase === "clue" || p.phase === "found")) Object.assign(p, p.at > end ? { at: end, phase: "done", hints: 0 } : { phase: "clue", hints: 0 });
      p.at = Math.min(p.at, end);
      openStops = {};
      redraw();
      var next = document.querySelectorAll(".stop summary")[Math.min(i, hu.stops.length - 1)];
      if (next) next.focus();
    }

    var stops = hu.stops.map(function (s, i) {
      var info = stopInfo(hu, i), sum = h("span", {});
      function summarize() { var now = stopInfo(hu, i); sum.textContent = (now.place || "choose a place") + (hu.codes ? " (" + now.code + ")" : ""); }
      summarize();
      var tip = info.tip && h("p", { class: "note" }, info.tip);
      var opts = [["custom", "My own clue"]].concat(Object.keys(SPOTS).map(function (k) { return [k, "Idea: " + SPOTS[k].name]; }));
      var idea = select("spot" + i, opts, s.spot, function (v) {
        if (v === "custom") { var name = document.getElementById("place" + i).value; own(); s.place = name; return redraw(); }
        if (written([s]) && !window.confirm("Swap in the ready-made clue? What you wrote for this one will be lost.")) return redraw();
        s.spot = v; s.riddle = ""; s.hint = ""; s.place = ""; setSubtitle(hu, i, null); redraw();
      });
      // Renaming a ready-made place turns it into the user's own clue, keeping the words on screen.
      function own() {
        if (s.spot === "custom") return;
        s.riddle = document.getElementById("riddle" + i).value; s.hint = document.getElementById("hint" + i).value;
        s.spot = "custom"; idea.value = "custom"; if (tip) tip.remove();
      }
      var line = h("input", { id: "subtitle" + i, maxlength: 200, value: info.verse, placeholder: stopLabel(i), oninput: function (x) {
        setSubtitle(hu, i, x.target.value === stopInfo(hu, i).line ? null : x.target.value); touch(); showLine(); } });
      var lineNote = h("p", { class: "note" });
      var lineBack = btn("link", "Use the original subtitle", function () { setSubtitle(hu, i, null); touch(); showLine(); line.focus(); });
      // The built-in line can depend on the place and riddle, so keep the box in step with them.
      function showLine() {
        var now = stopInfo(hu, i);
        if (typeof s.subtitle !== "string") line.value = now.verse;
        lineNote.textContent = now.twist ? "On screen, “" + now.twist + "” follows it. That goes away if you change the subtitle, place or riddle." : "";
        lineNote.hidden = !now.twist;
        lineBack.hidden = typeof s.subtitle !== "string" || !now.line;
      }
      showLine();
      var pic = photoOf(hu, i), photoBox = [
        field(pic ? "Change this clue's photo" : "Photo for this clue's tag (optional)", h("input", { id: "photo" + i, type: "file", accept: "image/*", onchange: function (x) { addCluePhoto(x, s); } })),
        pic && h("div", { class: "photos" }, h("figure", {}, h("img", { src: pic, alt: "Photo for " + stopLabel(i) }),
          btn("link", "Remove", function () { setPhoto(hu, i, ""); photoMsg = ""; redraw(); var again = document.getElementById("photo" + i); if (again) again.focus(); }, { "aria-label": "Remove the photo for " + stopLabel(i) }))),
        photoMsg && photoAt === s && h("p", { class: "warn", role: "alert" }, photoMsg),
        h("p", { class: "note" }, "Printed on the left of this tag. " + (daily(hu, i) ? "It stays with this day if you change the order." : "It moves with this clue if you change the order."))];
      var canMove = hu.stops.length > 1;
      return h("div", { class: "stop" }, canMove && gripFor(i, info.place), h("details", { open: !!openStops[i], ontoggle: function (x) { openStops[i] = x.target.open; } },
        h("summary", {}, stopLabel(i) + ": ", sum),
        h("div", {},
          field("Start from", idea),
          field("Hiding place", h("input", { id: "place" + i, maxlength: 120, value: info.place, placeholder: "the piano", oninput: function (x) { own(); s.place = x.target.value; summarize(); touch(); showLine(); } })),
          tip,
          field("Subtitle", line), lineNote, h("div", { class: "under" }, lineBack),
          field("Riddle", h("textarea", { id: "riddle" + i, maxlength: 1500, value: info.riddle, oninput: function (x) {
            s.riddle = s.spot !== "custom" && x.target.value === SPOTS[s.spot][hu.level] ? "" : x.target.value; touch(); showLine(); } })),
          field("Hint", h("input", { id: "hint" + i, maxlength: 500, value: info.hint, oninput: function (x) {
            s.hint = s.spot !== "custom" && x.target.value === SPOTS[s.spot].hint ? "" : x.target.value; touch(); } })),
          hu.codes && field("Secret word on the tag", h("input", { id: "code" + i, maxlength: 30, autocomplete: "off", autocapitalize: "characters", value: info.code, oninput: function (x) { s.code = x.target.value; summarize(); touch(); }, onchange: function (x) { x.target.value = stopInfo(hu, i).code; } })),
          photoBox,
          h("div", { class: "row" },
            canMove && btn("quiet", "Move up", function () { moveStop(i, i - 1, "up"); }, { id: "up" + i, disabled: i === 0 }),
            canMove && btn("quiet", "Move down", function () { moveStop(i, i + 1, "down"); }, { id: "down" + i, disabled: i === hu.stops.length - 1 })),
          hu.stops.length > MIN && h("div", {}, btn("link", "Remove this clue", function () { removeStop(i); })))));
    });

    var linkMsg = h("p", { class: "note", role: "status" });
    function copyLink() {
      // A file:// or localhost address means nothing to another device, so link to the online copy.
      var local = location.protocol === "file:" || /^(localhost|127\.|\[::1\])/.test(location.hostname), home = document.querySelector('link[rel="canonical"]');
      if (local && !home) { linkMsg.textContent = "This copy only works on this device. Open the online version to share a hunt."; return; }
      var base = local ? home.href : location.href.split("#")[0], url = base + "#hunt=" + encode(hu);
      var fallback = function () { linkMsg.replaceChildren("Copy this link: ", h("input", { readonly: true, value: url, "aria-label": "Hunt link", onfocus: function (x) { x.target.select(); } })); };
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(url).then(function () { linkMsg.textContent = "Link copied. Open it on the device the kids will use." + (local ? " It opens the online version at " + base + "." : ""); }, fallback);
    }

    function leave() {
      var gaps = unfinished(hu);
      if (gaps.length && !window.confirm("This hunt isn't finished:\n\n" + gaps.join("\n") + "\n\nLeave setup anyway?")) return;
      view = "play"; render();
    }

    var started = p.phase !== "cover";
    var jump = hu.stops.map(function (_, i) { return [i, stopLabel(i)]; });
    warn(); tagsLater(); showSample();
    function addPhotos(x) {
      var files = Array.prototype.slice.call(x.target.files), id = hu.event, failed = 0;
      Promise.all(files.map(function (f) { return shrink(f).catch(function () { failed++; return null; }); })).then(function (found) {
        photos = loadPhotos(); // another tab may have changed them
        var good = found.filter(Boolean), room = MAX_PHOTOS - photos[id].length;
        photos[id] = photos[id].concat(good.slice(0, room));
        photoAt = "shared";
        photoMsg = failed ? "Some files couldn't be read. Try a JPEG or PNG." : good.length > room ? "Only " + MAX_PHOTOS + " photos fit." : "";
        if (!savePhotos()) photoMsg = NO_ROOM;
        else if (good.length && state.hunts[id]) state.hunts[id].tag.picture = "photos";
        save(); render();
      });
    }
    function addCluePhoto(x, s) {
      var file = x.target.files[0], id = hu.event;
      if (!file) return;
      shrink(file).then(function (src) {
        // The clue may have been removed, or reloaded from another tab, while the photo was being read.
        var at = state.hunts[id] ? state.hunts[id].stops.indexOf(s) : -1;
        if (at < 0) return;
        var name = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        photos = loadPhotos();
        photos.clues[name] = src;
        photoAt = s; photoMsg = "";
        if (savePhotos()) setPhoto(state.hunts[id], at, name); else photoMsg = NO_ROOM;
        save(); render();
      }, function () { photoAt = s; photoMsg = "That file couldn't be read. Try a JPEG or PNG."; render(); });
    }
    var mine = photos[hu.event];
    var looks = { auto: "Match the occasion" };
    Object.keys(window.TagArt.themes).forEach(function (k) { looks[k] = EVENTS[k].name; });
    looks.ink = "Black and white (saves ink)";

    return [
      h("p", { class: "brand" }, h("strong", {}, APP), " Build Your Scavenger Hunt"),
      h("header", {}, h("h1", { tabindex: "-1" }, "Set up the hunt"), btn("quiet", "Done", leave)),
      h("section", {},
        h("div", { class: "two" },
          field("Occasion", select("event", Object.keys(EVENTS).map(function (k) { return [k, EVENTS[k].name]; }), state.active, function (v) { state.active = v; openStops = {}; redraw(); })),
          field("Ready-made riddles", select("level", [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], hu.level, function (v) { hu.level = v; redraw(); })),
          field("How many clues (" + MIN + " to " + MAX + ")", h("input", { id: "count", type: "number", inputmode: "numeric", min: MIN, max: MAX, value: hu.stops.length, onchange: function (x) { setCount(x.target.value); } })),
          field("To move on, kids", select("codes", [["tap", "Tap “We found it!”"], ["code", "Type the secret word on the tag"]], hu.codes ? "code" : "tap", function (v) { hu.codes = v === "code"; redraw(); }))),
        hu.codes && h("p", { class: "note" }, "Every clue has a secret word, printed on its tag. Kids find the tag and type the word to unlock the next clue. See or change each word under Your clues."),
        h("div", { class: "two" },
          field("Kids' names", text("input", hu, "kids", { id: "kids", maxlength: 80, placeholder: "Optional" })),
          field("Hunt title", text("input", hu, "title", { id: "title", maxlength: 80, placeholder: e.title })))),
      h("section", {}, h("h2", {}, "Your clues"),
        h("p", { class: "note" }, "Change any place, riddle or hint to suit your house, or bring in a whole hunt you wrote somewhere else." + (hu.stops.length > 1 ? " Drag a clue by its dots to change the order." : "")),
        solved > 0 && hu.stops.length > 1 && h("p", { class: "note" }, "The kids have already solved " + clues(solved) + ". You can still move any clue, but moving one into or out of the solved part starts the hunt over."),
        h("div", { class: "row" }, btn("quiet", "Import clues or write them with AI", function () { bring = { text: "", result: null, error: "" }; view = "bring"; render(); })),
        warnBox, h("p", { id: "moved", class: "sr", role: "status" }), h("div", { class: "stops" }, stops),
        hu.stops.length < MAX ? h("div", { class: "row" }, btn("quiet", "Write a clue", addBlank), btn("quiet", "Add a ready-made clue", function () { openStops[hu.stops.length] = true; setCount(hu.stops.length + 1); }, { id: "add" })) : h("p", { class: "note" }, "That's the most a hunt can have: " + MAX + " clues.")),
      h("section", {}, h("h2", {}, "Tag style"),
        h("p", { class: "note" }, "Each occasion has its own look. Change any part of it."),
        h("div", { class: "two" }, style("colors", "Colors", looks), style("border", "Border", window.TagArt.borders), style("picture", "Pictures", window.TagArt.pictures), style("font", "Lettering", window.TagArt.fonts)),
        field("Photos to share across your tags (up to " + MAX_PHOTOS + ")", h("input", { id: "photos", type: "file", accept: "image/*", multiple: true, disabled: mine.length >= MAX_PHOTOS, onchange: addPhotos })),
        h("p", { class: "note" }, "These take turns across your tags. To give one clue its own photo, open it under Your clues."),
        h("p", { class: "note" }, "Photos are cropped to a circle from the middle. They stay on this device and don't go with the share link, so print from here. Don't use one that gives away a hiding place."),
        photoMsg && photoAt === "shared" && h("p", { class: "warn", role: "alert" }, photoMsg),
        mine.length > 0 && h("div", { class: "photos" }, mine.map(function (src, i) {
          return h("figure", {}, h("img", { src: src, alt: "Photo " + (i + 1) }), btn("link", "Remove", function () { photos = loadPhotos(); photos[hu.event] = photos[hu.event].filter(function (p) { return p !== src; }); photoMsg = ""; savePhotos(); render(); }, { "aria-label": "Remove photo " + (i + 1) }));
        })),
        sample),
      h("section", {}, h("h2", {}, "Get ready"),
        h("div", { class: "row" }, btn("quiet", "Print clue sheet", function () { printSheet(buildTags); }), btn("quiet", "Print answer sheet", function () { printSheet(buildAnswers); }), btn("quiet", "Copy link for another device", copyLink)),
        h("p", { class: "note" }, "The clue sheet has a tag to cut out for each clue, with its number" + (hu.codes ? " and secret word" : "") + ". The answer sheet is for you: it shows where each tag goes" + (hu.codes ? " and its secret word." : ".")),
        linkMsg, h("p", { class: "note" }, "The link contains the answers, so send it only to grown-ups. Progress stays on each device.")),
      h("section", {}, started && h("h2", {}, "Hunt in progress"),
        started && field("Jump to", select("jump", jump, p.at, function (v) { state.progress[state.active] = { at: Number(v), phase: "clue", hints: 0 }; redraw(); })),
        h("div", { class: "row" }, btn("quiet", "Return to hunt", leave), started && btn("quiet", "Start over from the beginning", function () { state.progress[state.active] = freshProgress(); save(); view = "play"; render(); })))
    ];
  }

  /* ---------- import: a file, pasted text, or an AI's answer ---------- */

  function aiPrompt(hu) {
    var n = hu.stops.length;
    return ["Write a scavenger hunt for kids to play at home.", "",
      "Occasion: " + (hu.event === "treasure" ? "[any theme you like]" : EVENTS[hu.event].name),
      "Number of clues: " + n + (n === 1 ? "" : " (up to " + MAX + ")"),
      "Difficulty: " + hu.level,
      "Kids' ages: [fill in]",
      "Hiding places in our home: [list them, or say \"choose common ones\"]", "",
      "Each riddle should lead to one hiding place without naming it. Use each place once, and only pick places that are safe for kids.",
      "Give each clue a subtitle: one short, playful line that sets the scene. Kids see it above the riddle and on the printed tag, so it mustn't give away the hiding place.",
      "",
      hu.codes ? "Give each clue a different secret word: one short, easy-to-spell word that doesn't give away any hiding place.\n" : "",
      "Reply with only the clues, in exactly this layout:", "",
      "Title: The name of the hunt", "",
      "Clue 1", "Place: the bookshelf", "Subtitle: Every adventure starts with a good story.", "Riddle: I'm full of stories. Pick one and read it at bedtime!", "Hint: Where do you go to find something to read?" + (hu.codes ? "\nSecret word: COMET" : ""), "",
      "Clue 2", "Place: ...", "Subtitle: ...", "Riddle: ...", "Hint: ..." + (hu.codes ? "\nSecret word: ..." : "")].join("\n");
  }

  function readClues() {
    var r = window.ClueImport.parse(bring.text);
    bring.result = r.clues.length ? r : null;
    bring.error = r.clues.length ? "" : bring.text.trim() ? "I couldn't find any clues in that. Put each one under a heading like “Clue 1”." : "Choose a file or paste your clues first.";
  }

  function bringView() {
    var hu = hunt(), r = bring.result, ask = h("textarea", { id: "ask", rows: 12, value: aiPrompt(hu) }), copied = h("p", { class: "note", role: "status" });
    var box = h("textarea", { id: "paste", rows: 10, value: bring.text, placeholder: "Clue 1\nPlace: the piano\nRiddle: I have 88 keys but can't open a door.\nHint: You can play a song on me.", oninput: function (x) {
      bring.text = x.target.value;
      if (bring.result) { bring.result = null; preview.remove(); readBtn.textContent = "Read my clues"; } // the preview no longer matches
    } });
    function show() { render(); var t = document.getElementById(bring.result ? "preview" : "problem"); if (t) { t.scrollIntoView({ block: "start" }); t.focus({ preventScroll: true }); } }
    function use(replace) {
      if (replace && added(hu.stops) && !window.confirm("Replace your clues? What you added to them will be lost." + (hu.days.some(photoNamed) ? " Photos for the numbered days stay with their days." : ""))) return;
      var had = replace ? 0 : hu.stops.length;
      var extra = r.clues.slice(0, MAX - had).map(function (c) { return { spot: "custom", place: c.place, riddle: c.riddle, hint: c.hint, code: c.code, subtitle: c.subtitle || null }; });
      var next = cleanHunt(Object.assign({}, hu, { stops: (replace ? [] : hu.stops).concat(extra), title: replace && r.title ? r.title : hu.title }));
      for (var i = had; i < next.stops.length; i++) giveWord(next, i);
      state.hunts[state.active] = next;
      if (replace) state.progress[state.active] = freshProgress();
      else if (prog().phase === "done") Object.assign(prog(), { at: had, phase: "clue", hints: 0 });
      openStops = {}; bring = { text: "", result: null, error: "" };
      view = "setup"; save(); render();
    }
    var room = MAX - hu.stops.length, total = r ? r.clues.length : 0;
    var gaps = r ? r.clues.filter(function (c) { return !c.place || !c.riddle; }).length : 0;
    var readBtn = btn(r ? "quiet" : "primary", r ? "Read them again" : "Read my clues", function () { readClues(); show(); });
    var preview = r && h("section", {}, h("h2", { id: "preview", tabindex: "-1" }, "Found " + clues(total) + (r.title ? " in “" + r.title + "”" : "")),
        total > MAX && h("p", { class: "warn" }, "A hunt can have " + MAX + " clues, so only the first " + MAX + " will be used."),
        gaps > 0 && h("p", { class: "warn" }, clues(gaps) + (gaps === 1 ? " is" : " are") + " missing a place or a riddle. You can fill that in after importing."),
        h("ol", { class: "found-clues" }, r.clues.slice(0, MAX).map(function (c) {
          return h("li", {}, h("strong", {}, c.place || "No hiding place yet"), c.guessed && h("p", { class: "note" }, "I took this place from the heading. If it's part of the riddle, fix it after importing."), c.subtitle && h("p", { class: "note" }, "Subtitle: " + c.subtitle), h("p", {}, c.riddle || "No riddle yet"), c.hint && h("p", { class: "note" }, "Hint: " + c.hint), hu.codes && c.code && h("p", { class: "note" }, "Secret word: " + c.code));
        })),
        btn("primary", "Replace my " + clues(hu.stops.length), function () { use(true); }),
        room > 0 && btn("quiet", total > room ? "Add the first " + room + " after my clues" : "Add after my clues", function () { use(false); }));
    return [
      h("header", {}, h("h1", { tabindex: "-1" }, "Import clues"), btn("quiet", "Back", function () { view = "setup"; render(); })),
      h("section", {}, h("h2", {}, "Write them with AI"),
        h("p", { class: "note" }, "Fill in the parts in [brackets], then copy this into Claude or another AI assistant. Bring its answer back here."),
        EVENTS[hu.event].numbered && h("p", { class: "note" }, "To keep the Twelve Days of Christmas lines as your subtitles, delete the parts about subtitles before you copy."),
        field("Instructions for the AI", ask),
        h("div", { class: "row" }, btn("quiet", "Copy instructions", function () {
          var manual = function () { ask.focus(); ask.select(); copied.textContent = "Selected. Now copy it."; };
          if (!navigator.clipboard) return manual();
          navigator.clipboard.writeText(ask.value).then(function () { copied.textContent = "Copied."; }, manual);
        })), copied),
      h("section", {}, h("h2", {}, "Bring in your clues"),
        field("Word (.docx) or text file", h("input", { id: "file", type: "file", accept: ".docx,.txt,.md,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document", onchange: function (x) {
          var file = x.target.files[0], mine = bring;
          if (!file) return;
          window.ClueImport.readFile(file).then(function (t) { if (bring !== mine) return; bring.text = t; readClues(); }, function (e) { if (bring !== mine) return; bring.result = null; bring.error = e.message; })
            .then(function () { if (bring === mine && view === "bring") show(); });
        } })),
        field("Or paste them here", box),
        bring.error && h("p", { class: "warn", id: "problem", tabindex: "-1", role: "alert" }, bring.error),
        h("div", { class: "row" }, readBtn)),
      preview
    ];
  }

  var APP = "BYSH", sheetTitle = "", sheet = buildTags; // sheet: whichever one was built last

  // "Grandma's Hunt - Clue Sheet", or "Christmas Scavenger Hunt_12-24-2026 - Clue Sheet" if the hunt has no title.
  function nameSheet(kind) {
    var d = new Date(), two = function (n) { return (n < 10 ? "0" : "") + n; };
    var occasion = state.active === "treasure" ? "" : ev().name + " "; // "Any day" isn't an occasion
    var name = hunt().title.trim() || occasion + "Scavenger Hunt_" + two(d.getMonth() + 1) + "-" + two(d.getDate()) + "-" + d.getFullYear();
    return sheetTitle = name + " - " + kind;
  }

  // Browsers print the page title at the top of the paper and use it to name a saved PDF.
  function printSheet(build) {
    build();
    photosReady().then(function () { document.title = sheetTitle; window.print(); });
  }
  // The browser copies the page the moment it prints, so every photo has to be loaded by then.
  function photosReady() {
    var waits = Array.prototype.map.call(document.querySelectorAll("#tags image"), function (el) {
      return new Promise(function (ok) { el.addEventListener("load", ok); el.addEventListener("error", ok); });
    });
    return Promise.race([Promise.all(waits), new Promise(function (ok) { setTimeout(ok, waits.length ? 3000 : 0); })]);
  }
  // The sheet is hidden on screen, so it is only rebuilt once typing pauses, or when it's needed.
  var tagTimer = 0, builtOn = ""; // builtOn: the day the sheet was built, or "" if it's out of date
  function tagsLater() { sheet = buildTags; builtOn = ""; clearTimeout(tagTimer); tagTimer = setTimeout(buildTags, 400); }
  function built(kind) { sheet = kind; builtOn = new Date().toDateString(); clearTimeout(tagTimer); }
  window.addEventListener("beforeprint", function () { if (builtOn !== new Date().toDateString()) sheet(); document.title = sheetTitle; });
  window.addEventListener("afterprint", function () { setTimeout(function () { document.title = APP; }, 1000); });

  function buildTags() {
    built(buildTags);
    var hu = hunt(), head = h("h1", { class: "sheet" }, nameSheet("Clue Sheet"));
    document.getElementById("tags").replaceChildren.apply(document.getElementById("tags"), [head].concat(hu.stops.map(function (_, i) { return tagFor(hu, i); })));
  }

  // The largest size, as a share of the tag's width, that fits a secret word without splitting it. A phrase may use two lines.
  var ruler = document.createElement("canvas").getContext("2d");
  function wordSize(text) {
    function wide(t) { ruler.font = "700 100px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif"; return ruler.measureText(t).width / 100 + t.length * .06; }
    for (var size = 6; size > 2.5; size -= .25) {
      var room = 44 / size, lines = 1, line = "", fits = true;
      text.split(/\s+/).forEach(function (w) {
        if (wide(w) > room) fits = false;
        if (line && wide(line + " " + w) > room) { lines++; line = w; } else line = line ? line + " " + w : w;
      });
      if (fits && (lines === 1 || (lines === 2 && size <= 5))) return size;
    }
    return 2.5;
  }

  // One printed tag: the drawing from tags.js with this clue's words on top.
  function tagFor(hu, i) {
    var s = stopInfo(hu, i), art = h("div", { class: "art" });
    art.innerHTML = window.TagArt.draw(hu.tag, hu.event, i, photos[hu.event], photoOf(hu, i));
    var tag = h("div", { class: "ptag font-" + hu.tag.font }, art,
      h("div", { class: "words" + (s.verse.length > 90 ? " long" : "") }, h("b", {}, stopLabel(i)),
        s.verse && h("i", {}, s.verse.split(/(\S+-\S+)/).map(function (t, k) { return k % 2 ? h("span", {}, t) : t; }))),
      hu.codes && h("div", { class: "secret" }, h("span", {}, "Secret word"), h("strong", { style: "font-size:" + wordSize(s.code) + "cqw" }, s.code)));
    tag.style.color = window.TagArt.ink(hu.tag, hu.event);
    return tag;
  }

  function buildAnswers() {
    built(buildAnswers);
    var hu = hunt(), heads = ["Clue", "Hiding place"].concat(hu.codes ? ["Secret word"] : [], ["Riddle"]);
    document.getElementById("tags").replaceChildren(h("div", { class: "answers" },
      h("h1", { class: "sheet" }, nameSheet("Answer Sheet")),
      h("p", {}, "For grown-ups only"),
      h("table", {}, h("thead", {}, h("tr", {}, heads.map(function (t) { return h("th", {}, t); }))),
        h("tbody", {}, hu.stops.map(function (_, i) {
          var s = stopInfo(hu, i);
          return h("tr", {}, h("td", {}, String(i + 1)), h("td", {}, s.place), hu.codes && h("td", {}, h("strong", {}, s.code)), h("td", {}, s.riddle));
        })))));
  }

  function importView() {
    var back = btn(incoming ? "link" : "primary", incoming ? "No, keep what's here" : "Go to the hunt", function () { incoming = null; view = "play"; render(); });
    if (!incoming) return h("main", { class: "stage cover" }, h("h1", { tabindex: "-1" }, "That link didn't work"), h("p", {}, "It may have been cut short. Copy it again from the setup page."), back);
    var here = state.hunts[incoming.event], kept = photoNames(incoming);
    var lost = here ? photoNames(here).filter(function (n, k, all) { return photoNamed(n) && kept.indexOf(n) < 0 && all.indexOf(n) === k; }).length : 0;
    return h("main", { class: "stage cover" }, h("h1", { tabindex: "-1" }, "Load this hunt?"),
      h("p", {}, (incoming.title.trim() || EVENTS[incoming.event].title) + ", with " + clues(incoming.stops.length) + ". It replaces the " + EVENTS[incoming.event].name + " hunt on this device."),
      lost > 0 && h("p", {}, "It also deletes the " + (lost === 1 ? "photo" : lost + " photos") + " you added to that hunt's clues."),
      btn("primary", "Load the hunt", function () {
        state.active = incoming.event; state.hunts[incoming.event] = incoming; state.progress[incoming.event] = freshProgress();
        incoming = null; view = "play"; save(); render();
      }), back);
  }

  /* ---------- render ---------- */

  // Leaving a field by pressing a button fires "change" before the click. Redrawing right then would
  // replace the button mid-press and lose the click, so wait until the press is over.
  var pressing = false;
  document.addEventListener("pointerdown", function () { pressing = true; }, true);
  ["pointerup", "pointercancel"].forEach(function (t) { document.addEventListener(t, function () { pressing = false; }, true); });
  function renderSoon() { setTimeout(function () { if (pressing) renderSoon(); else render(); }, 30); }

  var lastScreen = "";
  function render() {
    builtOn = ""; // whatever changed may show on the printed sheet
    var c = ev().colors, root = document.documentElement, focusId = document.activeElement && document.activeElement.id;
    Object.keys(c).forEach(function (k) { root.style.setProperty("--" + k, c[k]); });
    var paper = view === "setup" || view === "bring";
    root.classList.toggle("setup-page", paper);
    document.body.classList.toggle("light", state.active === "easter");
    app.classList.toggle("setup", paper);
    document.title = APP;
    var content = view === "setup" ? setup() : view === "bring" ? bringView() : view === "gate" ? gate() : view === "import" ? importView() : play();
    app.replaceChildren.apply(app, [].concat(content).filter(Boolean));
    var screen = view === "play" ? "play" + prog().phase + prog().at + "/" + peek : view, same = screen === lastScreen;
    lastScreen = screen;
    if (same && focusId && document.getElementById(focusId)) return document.getElementById(focusId).focus({ preventScroll: true });
    if (!same) { window.scrollTo(0, 0); var head = app.querySelector("h1"); if (head) head.focus({ preventScroll: true }); }
  }

  // If another tab saved the hunt, pick that up here instead of overwriting it later.
  function sync() {
    var now = null, pics = null, moved = false;
    try { now = localStorage.getItem(KEY); pics = localStorage.getItem(PHOTOS); moved = localStorage.getItem(OLD_PHOTOS) !== null; } catch (e) { /* storage off */ }
    var newPics = pics !== photosStored || moved, newHunt = now !== null && now !== stored;
    if (newPics) photos = loadPhotos();
    if (newHunt) { state = load(); openStops = {}; }
    if (newPics || newHunt) render();
  }
  window.addEventListener("storage", sync);
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) sync(); });

  window.addEventListener("hashchange", function () { readHash(); render(); });
  readHash();
  render();
})();
