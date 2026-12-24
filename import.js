// Turns text into clues. No dependencies, and nothing leaves the device.
//   ClueImport.readFile(file) -> Promise<string>   .txt, .md or .docx to plain text
//   ClueImport.parse(text)    -> { title, clues: [{ place, riddle, hint, code, subtitle, guessed? }] }
window.ClueImport = (function () {
  "use strict";

  /* ---------- text to clues ---------- */

  var NUMBERS = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
  var SEP = "\\s*(?::|\\s[-\\u2013\\u2014=]\\s)\\s*";
  var LABELS = [
    ["place", new RegExp("^(?:hiding (?:place|spot)|secret (?:place|spot)|place|location|spot|where|answer|solution)" + SEP, "i")],
    ["hint", new RegExp("^(?:extra |second |backup )?hint(?: ?#?\\d)?" + SEP, "i")],
    ["riddle", new RegExp("^(?:the )?(?:riddle|clue text|clue|rhyme|text)" + SEP, "i")],
    ["code", new RegExp("^(?:secret word|secret code|code word|codeword|password|code)" + SEP, "i")],
    ["subtitle", new RegExp("^(?:sub[- ]?title|tag ?line)" + SEP, "i")],
    ["title", new RegExp("^(?:hunt )?(?:title|name)" + SEP, "i")],
    ["skip", new RegExp("^(?:tip|note|notes|difficulty|theme|level|setup|grown-?up tip|parent tip)" + SEP, "i")]
  ];
  var HEADING = new RegExp("^(clue|riddle|day|stop|step|station|question)\\s*(?:#|no\\.?)?\\s*(\\d{1,2}|" + NUMBERS.join("|") + ")\\b\\s*(?:\\([^)]*\\))?\\s*(?:[:.)\\-\\u2013\\u2014]+\\s*(.*))?$", "i");
  var BARE = /^#?(\d{1,2})\s*[.):]\s*(.*)$/;
  // An AI's closing remark. Only looked for after the last clue, so it can't eat a verse in the middle.
  var CHATTER = /^(?:(?:let me know|would you like|want me to|feel free|if you'?d like|(?:i )?hope (?:this|these|you|the kids)|enjoy (?:the|your) (?:hunt|game|day)|have fun (?:with|hunting)|happy hunting)\b|(?:have fun|enjoy|good luck)(?:,? (?:everyone|everybody|kids|all))?[\s!.]*$)/i;
  // These words also turn up inside riddles ("Step 1: go up"), so they only head a clue if the document uses them that way.
  var WEAK = /^(day|stop|step|station)$/;
  var EMOJI = "[\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}\\u{1F3FB}-\\u{1F3FF}\\uFE0F\\u200D\\s]+";
  var LEAD_EMOJI = new RegExp("^" + EMOJI, "u"), TAIL_EMOJI = new RegExp(EMOJI + "$", "u");

  function chatter(line) { return CHATTER.test(line.replace(LEAD_EMOJI, "").replace(TAIL_EMOJI, "")); }
  function clean(line) {
    line = line.replace(/[\u00a0\u200b\ufeff]/g, " ").replace(/\u2019/g, "'").trim();
    if (/^([-*_=]\s*){3,}$/.test(line)) return "";
    return line.replace(/^>\s*/, "").replace(/^#{1,6}\s+/, "").replace(/^[-*\u2022\u25e6\u25aa]\s+/, "").replace(/\*\*|__|`/g, "").replace(/(^|\s)([*_])([^*_]+)\2(?=\s|$)/g, "$1$3").replace(/^(\d)\uFE0F?\u20E3\s*/, "$1. ").trim();
  }
  function label(line) {
    for (var i = 0; i < LABELS.length; i++) if (LABELS[i][1].test(line)) return { field: LABELS[i][0], rest: line.replace(LABELS[i][1], "") };
    return null;
  }
  // The line without decorative emoji, if that makes it a heading or label. Otherwise the line as written.
  function plain(line) {
    if (structural(line)) return line;
    var front = line.replace(LEAD_EMOJI, ""), both = front.replace(TAIL_EMOJI, "");
    return structural(front) ? front : structural(both) ? both : line;
  }
  function structural(line) { return HEADING.test(line) || !!label(line) || BARE.test(line); }
  // Could "The Fridge" in "Clue 1: The Fridge" be the hiding place, rather than the riddle's first line?
  function placeLike(text, kind) {
    var words = text.split(/\s+/).length;
    if (text.length > 40 || /[.!?,;:]$/.test(text) || /\b(i|i'm|i've|i'll|me|we|we're|you|you're|am|is|are|have|has)\b/i.test(text)) return false;
    if (kind === "bare" || kind === "riddle") return words <= 3 && /^(the|a|an|your|our|my)\s/i.test(text);
    return words <= 3 || (words <= 6 && /^(the|your|our|my|under|behind|inside|beside|near|next to|on top of|in the|on the|by the)\s/i.test(text));
  }
  function tidy(s) { return s.trim().replace(/^["\u201c]([^"\u201c\u201d]*)["\u201d]$/, "$1").trim(); }
  function finish(c) {
    return { place: tidy(c.place).replace(/\.$/, ""), riddle: tidy(c.riddle), hint: tidy(c.hint), code: tidy(c.code), subtitle: tidy(c.subtitle || "") };
  }
  function useful(c) { return c.place || c.riddle; }

  // Tables: tab-separated rows (from Word) or Markdown pipes, found by their header row.
  function parseTable(lines) {
    var cols = null, out = [];
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (raw.indexOf("\t") < 0 && !/^\|.*\|$/.test(line)) return;
      var cells = (raw.indexOf("\t") >= 0 ? raw.split("\t") : line.slice(1, -1).split("|")).map(clean);
      if (!cols) {
        var found = {};
        cells.forEach(function (c, i) { var l = label(c + ":"); if (l && (!(l.field in found) || /^riddle$/i.test(c))) found[l.field] = i; });
        if ("riddle" in found && ("place" in found || "hint" in found)) cols = found;
        return;
      }
      if (cells.every(function (c) { return /^:?-*:?$/.test(c); })) return;
      var get = function (f) { return f in cols ? cells[cols[f]] || "" : ""; };
      out.push(finish({ place: get("place"), riddle: get("riddle"), hint: get("hint"), code: get("code"), subtitle: get("subtitle") }));
    });
    return out.filter(useful);
  }

  function parse(text) {
    var raw = String(text).replace(/\r\n?/g, "\n").split("\n"), title = "";
    var table = parseTable(raw);
    var out = [], cur = null, field = null, blank = false, kind = "";
    var lines = raw.map(function (r) { return plain(clean(r.replace(/\t/g, " "))); });
    var last = -1;
    lines.forEach(function (line, i) { if (line && structural(line)) last = i; });

    // kind: how this document marks its clues ("clue", "day", ... or "bare" numbers, or just "label"s)
    function start(n, how) { cur = { n: n, kind: how, place: "", riddle: "", hint: "", code: "", subtitle: "", lead: "", split: false }; out.push(cur); field = null; kind = how; }
    function put(f, value) {
      if (f === "skip") { field = "skip"; return; }
      if (f === "title") { if (!cur) title = title || value; field = !cur && !title ? "title" : "skip"; return; }
      if (!cur || (f !== "hint" && cur[f])) start(0, kind || (f === "subtitle" ? "" : "label")); // a subtitle up top may belong to the whole hunt
      cur[f] = cur[f] ? cur[f] + " " + value : value;
      field = f;
    }

    lines.forEach(function (line, i) {
      var m, l;
      if (!line) { blank = true; return; }
      var afterBlank = blank; blank = false;
      // "Where: our house" above "Day 1" describes the whole hunt. It isn't a clue, and doesn't stop "Day 1" from heading one.
      if ((m = HEADING.exec(line)) && WEAK.test(m[1].toLowerCase()) && /^(1|one)$/i.test(m[2]) && kind === "label" && out.length === 1 && !cur.riddle) { out.pop(); cur = null; kind = ""; }
      if ((m = HEADING.exec(line)) && !(WEAK.test(m[1].toLowerCase()) && kind && kind !== m[1].toLowerCase())) {
        var word = m[1].toLowerCase(), n = Number(m[2]) || NUMBERS.indexOf(m[2].toLowerCase()) + 1, rest = m[3] || "";
        var same = cur && cur.n === n && !cur.riddle;
        if (same && word === "riddle") { put("riddle", rest); return; }
        if (same && !cur.place) { cur.kind = word; if (!WEAK.test(kind)) kind = word; } else start(n, WEAK.test(kind) ? kind : word);
        if ((l = label(rest))) put(l.field, l.rest);
        else if (rest) { cur.lead = rest; field = "lead"; }
        return;
      }
      if ((l = label(line))) { put(l.field, l.rest); return; }
      if ((m = BARE.exec(line))) {
        if ((l = label(m[2]))) { put(l.field, l.rest); return; }
        if (!kind || kind === "bare") {
          start(Number(m[1]), "bare");
          if (m[2]) { cur.lead = m[2]; field = "lead"; }
          return;
        }
        if (cur && !cur.riddle) line = m[2] || line; // a one-item list under "Clue 1"
      }
      if (afterBlank && i > last && chatter(line)) { field = "skip"; return; }
      if (field === "title") { title = line; field = "skip"; return; }
      if (cur && field && field in cur && !cur[field]) { cur[field] = line; return; } // the label was on a line of its own
      if (!cur || field === "skip") { if (cur && afterBlank && !cur.riddle) put("riddle", line); return; }
      if (field === "hint") { if (afterBlank) field = "skip"; else cur.hint += " " + line; return; }
      if (field === "place" || field === "code" || field === "subtitle" || !field) { if (!cur.riddle) put("riddle", line); return; }
      if (field === "lead" && afterBlank && cur.lead.indexOf("\n") < 0) cur.split = true;
      cur[field] += (cur[field] ? "\n" : "") + line;
    });

    var clues = out.map(function (c) {
      if (c.lead) {
        var parts = c.lead.split("\n"), first = parts[0], nameLike = first.length <= 40 && !/[.!?,;]$/.test(first);
        if (c.riddle) { if (!c.place && parts.length === 1) c.place = c.lead; }
        else if (!c.place && parts.length > 1 && (c.split ? nameLike : placeLike(first, c.kind))) { c.place = first; c.riddle = parts.slice(1).join("\n"); c.guessed = true; }
        else c.riddle = c.lead;
      }
      return Object.assign(finish(c), c.guessed && { guessed: true }); // guessed: the place came from the heading, so ask the user to check it
    }).filter(useful);
    if (table.length > clues.length || (table.length && !clues.some(function (c) { return c.riddle && c.place; }))) clues = table;

    // No headings or labels at all: one riddle per paragraph, or per line if there are no gaps.
    if (!clues.length) {
      var groups = raw.map(clean).join("\n").trim().split(/\n{2,}/);
      if (groups.length === 1) groups = groups[0].split("\n");
      var counted = groups.every(function (g) { return /^\d{1,2}\s/.test(g); });
      if (counted) groups = groups.map(function (g) { return g.replace(/^\d{1,2}\s+/, ""); });
      clues = groups.map(function (g) { return finish({ place: "", riddle: g, hint: "", code: "" }); })
        .filter(function (c) { return c.riddle && !chatter(c.riddle); });
    }
    return { title: tidy(title), clues: clues };
  }

  /* ---------- files to text ---------- */

  function fail(message) { return Promise.reject(new Error(message)); }

  function readFile(file) {
    var name = file.name.toLowerCase();
    if (file.size > 10 * 1024 * 1024) return fail("That file is too big. Try one with just the clues in it.");
    if (/\.docx$/.test(name)) return file.arrayBuffer().then(docxText);
    if (/\.(txt|md|markdown|text)$/.test(name) || (/^text\//.test(file.type) && !/html|rtf/.test(file.type))) return file.text();
    if (/\.doc$/.test(name)) return fail("That's an older Word file. In Word, choose Save As and pick .docx, or paste the text below.");
    return fail("I can read .txt, .md and Word .docx files. For anything else, paste the text below.");
  }

  var BAD_DOCX = "That Word file couldn't be read. Try pasting the text below.";

  // A .docx is a zip. The text is in word/document.xml; word/numbering.xml says which lists are bullets.
  function docxText(buffer) {
    var entries;
    try { entries = zipEntries(buffer); } catch (e) { entries = {}; /* offsets pointed outside the file */ }
    if (!entries["word/document.xml"]) return fail(BAD_DOCX);
    var numbering = entries["word/numbering.xml"];
    return Promise.all([inflate(entries["word/document.xml"]), numbering ? inflate(numbering).catch(function () { return ""; }) : ""])
      .then(function (xml) { return xmlText(xml[0], bulletLists(xml[1])); });
  }

  function zipEntries(buffer) {
    var v = new DataView(buffer), bytes = new Uint8Array(buffer), found = {}, end = -1;
    for (var i = bytes.length - 22; i >= 0 && i > bytes.length - 65558; i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) return found;
    var count = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true);
    for (var k = 0; k < count && v.getUint32(at, true) === 0x02014b50; k++) {
      var nameLen = v.getUint16(at + 28, true), size = v.getUint32(at + 20, true), local = v.getUint32(at + 42, true);
      var from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      found[new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen))] = { method: v.getUint16(at + 10, true), data: bytes.slice(from, from + size) };
      at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return found;
  }

  function inflate(entry) {
    if (entry.method === 0) return Promise.resolve(new TextDecoder().decode(entry.data));
    if (entry.method !== 8) return fail(BAD_DOCX);
    if (!window.DecompressionStream) return fail("This browser is too old to open Word files. Paste the text below.");
    return new Response(new Blob([entry.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text().catch(function () { return fail(BAD_DOCX); });
  }

  var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  function all(el, tag) { return Array.prototype.slice.call(el.getElementsByTagNameNS(W, tag)); }
  function val(el) { return el ? el.getAttributeNS(W, "val") : null; }

  // { numId: true } for each list whose top level is a bullet (or has no number)
  function bulletLists(xml) {
    var out = { 0: true }, abstract = {};
    if (!xml) return out;
    var doc = new DOMParser().parseFromString(xml, "application/xml");
    all(doc, "abstractNum").forEach(function (a) {
      var top = all(a, "lvl").filter(function (l) { return l.getAttributeNS(W, "ilvl") === "0"; })[0];
      abstract[a.getAttributeNS(W, "abstractNumId")] = top ? val(all(top, "numFmt")[0]) : null;
    });
    all(doc, "num").forEach(function (n) { if (/^(bullet|none)$/.test(abstract[val(all(n, "abstractNumId")[0])])) out[n.getAttributeNS(W, "numId")] = true; });
    return out;
  }

  function xmlText(xml, bullets) {
    var doc = new DOMParser().parseFromString(xml, "application/xml"), lines = [], item = 0;
    function words(p) {
      return Array.prototype.slice.call(p.getElementsByTagNameNS(W, "*")).map(function (r) {
        return r.localName === "t" ? r.textContent : r.localName === "br" || r.localName === "cr" ? "\n" : r.localName === "tab" && r.parentNode.localName === "r" ? " " : "";
      }).join("");
    }
    (function walk(el) {
      Array.prototype.slice.call(el.children).forEach(function (c) {
        if (c.localName === "tbl") all(c, "tr").forEach(function (tr) {
          lines.push(all(tr, "tc").map(function (tc) { return all(tc, "p").map(words).join(" ").replace(/\s+/g, " ").trim(); }).join("\t"));
        });
        else if (c.localName === "p") {
          // Word draws list numbers itself, so they aren't in the text. Put top-level ones back.
          var num = all(c, "numPr")[0], level = num && val(all(num, "ilvl")[0]), text = words(c);
          var top = num && (!level || level === "0") && !bullets[val(all(num, "numId")[0])];
          lines.push(top && text.trim() ? ++item + ". " + text : text);
        } else walk(c);
      });
    })(doc.documentElement);
    return lines.join("\n");
  }

  return { parse: parse, readFile: readFile };
})();
