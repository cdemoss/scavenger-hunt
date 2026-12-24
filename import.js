// Turns text into clues. No dependencies, and nothing leaves the device.
//   ClueImport.readFile(file) -> Promise<string>   .txt, .md or .docx to plain text
//   ClueImport.parse(text)    -> { title, clues: [{ place, riddle, hint, code }] }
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
    ["title", new RegExp("^(?:hunt )?(?:title|name)" + SEP, "i")],
    ["skip", new RegExp("^(?:tip|note|notes|difficulty|theme|level|setup|grown-?up tip|parent tip)" + SEP, "i")]
  ];
  var HEADING = new RegExp("^(clue|riddle|day|stop|step|station|question)\\s*(?:#|no\\.?)?\\s*(\\d{1,2}|" + NUMBERS.join("|") + ")\\b\\s*(?:\\([^)]*\\))?\\s*(?:[:.)\\-\\u2013\\u2014]+\\s*(.*))?$", "i");
  var BARE = /^#?(\d{1,2})\s*[.):]\s*(.*)$/;
  var CHATTER = /^(let me know|would you like|want me to|feel free|if you'?d like|i hope|hope (this|these|you)|enjoy|have fun|happy hunting)\b/i;

  function clean(line) {
    line = line.replace(/[\u00a0\u200b\ufeff]/g, " ").replace(/\u2019/g, "'").trim();
    if (/^([-*_=]\s*){3,}$/.test(line)) return "";
    return line.replace(/^>\s*/, "").replace(/^#{1,6}\s+/, "").replace(/^[-*\u2022\u25e6\u25aa]\s+/, "").replace(/\*\*|__|`/g, "").replace(/^\*(.*)\*$/, "$1").trim();
  }
  function label(line) {
    for (var i = 0; i < LABELS.length; i++) if (LABELS[i][1].test(line)) return { field: LABELS[i][0], rest: line.replace(LABELS[i][1], "") };
    return null;
  }
  function tidy(s) { return s.trim().replace(/^["\u201c]([^"\u201c\u201d]*)["\u201d]$/, "$1").trim(); }
  function finish(c) {
    return { place: tidy(c.place).replace(/\.$/, ""), riddle: tidy(c.riddle), hint: tidy(c.hint), code: tidy(c.code) };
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
      out.push(finish({ place: get("place"), riddle: get("riddle"), hint: get("hint"), code: get("code") }));
    });
    return out.filter(useful);
  }

  function parse(text) {
    var raw = String(text).replace(/\r\n?/g, "\n").split("\n"), title = "";
    var table = parseTable(raw);
    var out = [], cur = null, field = null, blank = false;

    function start(n) { cur = { n: n, place: "", riddle: "", hint: "", code: "", lead: "", split: false }; out.push(cur); field = null; }
    function put(f, value) {
      if (f === "skip") { field = "skip"; return; }
      if (f === "title") { if (!cur) title = title || value; field = "skip"; return; }
      if (!cur || (f !== "hint" && cur[f])) start(0);
      cur[f] = cur[f] ? cur[f] + " " + value : value;
      field = f;
    }

    raw.forEach(function (rawLine) {
      var line = clean(rawLine.replace(/\t/g, " ")), m, l;
      if (!line) { blank = true; return; }
      var afterBlank = blank; blank = false;
      if ((m = HEADING.exec(line))) {
        var word = m[1].toLowerCase(), n = Number(m[2]) || NUMBERS.indexOf(m[2].toLowerCase()) + 1, rest = m[3] || "";
        var same = cur && cur.n === n && !cur.riddle;
        if (same && word === "riddle") { put("riddle", rest); return; }
        if (!(same && !cur.place)) start(n);
        if ((l = label(rest))) put(l.field, l.rest);
        else if (rest) { cur.lead = rest; field = "lead"; }
        return;
      }
      if ((l = label(line))) { put(l.field, l.rest); return; }
      if ((m = BARE.exec(line))) {
        if ((l = label(m[2]))) { put(l.field, l.rest); return; }
        start(Number(m[1]));
        if (m[2]) { cur.lead = m[2]; field = "lead"; }
        return;
      }
      if (!cur || field === "skip") { if (cur && afterBlank && !cur.riddle) put("riddle", line); return; }
      if (afterBlank && CHATTER.test(line)) { field = "skip"; return; }
      if (field === "hint") { if (afterBlank) field = "skip"; else cur.hint += " " + line; return; }
      if (field === "place" || field === "code" || !field) { if (!cur.riddle) put("riddle", line); return; }
      if (field === "lead" && afterBlank && cur.lead.indexOf("\n") < 0) cur.split = true;
      cur[field] += (cur[field] ? "\n" : "") + line;
    });

    var clues = out.map(function (c) {
      if (c.lead) {
        var parts = c.lead.split("\n"), first = parts[0], nameLike = first.length <= 40 && !/[.!?,;]$/.test(first);
        if (c.riddle) { if (!c.place && parts.length === 1) c.place = c.lead; }
        else if (!c.place && c.split && nameLike) { c.place = first; c.riddle = parts.slice(1).join("\n"); }
        else c.riddle = c.lead;
      }
      return finish(c);
    }).filter(useful);
    if (table.length > clues.length || (table.length && !clues.some(function (c) { return c.riddle && c.place; }))) clues = table;

    // No headings or labels at all: one riddle per paragraph, or per line if there are no gaps.
    if (!clues.length) {
      var groups = raw.map(clean).join("\n").trim().split(/\n{2,}/);
      if (groups.length === 1) groups = groups[0].split("\n");
      var counted = groups.every(function (g) { return /^\d{1,2}\s/.test(g); });
      if (counted) groups = groups.map(function (g) { return g.replace(/^\d{1,2}\s+/, ""); });
      clues = groups.map(function (g) { return finish({ place: "", riddle: g, hint: "", code: "" }); })
        .filter(function (c) { return c.riddle && !CHATTER.test(c.riddle); });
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

  // A .docx is a zip. Find word/document.xml through the central directory and inflate it.
  function docxText(buffer) {
    var v = new DataView(buffer), bytes = new Uint8Array(buffer), bad = "That Word file couldn't be read. Try pasting the text below.";
    var end = -1;
    for (var i = bytes.length - 22; i >= 0 && i > bytes.length - 65558; i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) return fail(bad);
    try {
      var count = v.getUint16(end + 10, true), at = v.getUint32(end + 16, true);
      for (var k = 0; k < count; k++) {
        if (v.getUint32(at, true) !== 0x02014b50) return fail(bad);
        var nameLen = v.getUint16(at + 28, true), method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), local = v.getUint32(at + 42, true);
        if (new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen)) === "word/document.xml") {
          var from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), data = bytes.slice(from, from + size);
          if (method === 0) return Promise.resolve(xmlText(new TextDecoder().decode(data)));
          if (method !== 8) return fail(bad);
          if (!window.DecompressionStream) return fail("This browser is too old to open Word files. Paste the text below.");
          return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text().then(xmlText, function () { return fail(bad); });
        }
        at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
      }
    } catch (e) { /* offsets pointed outside the file */ }
    return fail(bad);
  }

  function xmlText(xml) {
    var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", doc = new DOMParser().parseFromString(xml, "application/xml"), lines = [], item = 0;
    function all(el, tag) { return Array.prototype.slice.call(el.getElementsByTagNameNS(W, tag)); }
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
          var num = all(c, "numPr")[0], level = num && all(num, "ilvl")[0], text = words(c);
          var top = num && (!level || level.getAttributeNS(W, "val") === "0");
          lines.push(top && text.trim() ? ++item + ". " + text : text);
        } else walk(c);
      });
    })(doc.documentElement);
    return lines.join("\n");
  }

  return { parse: parse, readFile: readFile };
})();
