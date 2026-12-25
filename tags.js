// The look of the printed tags: colors, borders and pictures. Everything is drawn
// as SVG, so it prints even when the browser's "background graphics" is off.
(function () {
  "use strict";

  // One look per occasion. A new occasion in events.js needs a line here, or it borrows "treasure".
  var THEMES = {
    christmas: { border: "stripes", pics: ["tree", "holly", "gift", "star"] },
    birthday: { border: "confetti", pics: ["cake", "balloons", "gift", "hat"] },
    easter: { border: "dots", pics: ["bunny", "egg", "flower", "chick"] },
    treasure: { border: "rope", pics: ["map", "compass", "key", "star"] }
  };
  var BORDERS = { auto: "Match the occasion", stripes: "Candy stripes", confetti: "Confetti", dots: "Polka dots", rope: "Rope", plain: "Plain" };
  var PICTURES = { auto: "A new one on each tag", tree: "Tree", holly: "Holly", gift: "Present", star: "Star", cake: "Cake", balloons: "Balloons", hat: "Party hat",
    bunny: "Bunny", egg: "Egg", flower: "Flower", chick: "Chick", map: "Treasure map", compass: "Compass", key: "Key", photos: "My photos", none: "No pictures" };
  var FONTS = { story: "Storybook", round: "Rounded", hand: "Handwritten" };

  // Saved settings pass through here, so only known choices survive.
  function clean(t) {
    t = t || {};
    function pick(v, list, fallback) { return typeof v === "string" && Object.prototype.hasOwnProperty.call(list, v) ? v : fallback; }
    var colors = t.colors === "ink" || Object.prototype.hasOwnProperty.call(THEMES, t.colors) ? t.colors : "auto";
    return { colors: colors, border: pick(t.border, BORDERS, "auto"), picture: pick(t.picture, PICTURES, "auto"), font: pick(t.font, FONTS, "story") };
  }

  function palette(colors, eventId) {
    if (colors === "ink") return { frame: "#222", second: "#777", gold: "#bbb", paper: "#fff", ink: "#000", pale: "#fff" };
    var id = colors === "auto" ? eventId : colors, e = window.EVENTS[id] || window.EVENTS.treasure, c = e.colors;
    var second = { christmas: "#1f6b45", birthday: "#243a7a", easter: "#3f8f62", treasure: "#1f6473" }[id] || "#1f6473";
    return { frame: c.accent, second: second, gold: c.token, paper: c.tag, ink: c.ink, pale: "#fff" };
  }

  // Each picture is drawn in a 60 by 60 box.
  var ART = {
    tree: function (p) { return '<path fill="' + p.second + '" d="M30 4 46 24H39L52 40H43L56 52H4L17 40H8L21 24H14Z"/><path fill="' + p.frame + '" d="M26 52h8v8h-8z"/><g fill="' + p.gold + '"><circle cx="30" cy="20" r="3"/><circle cx="22" cy="35" r="3"/><circle cx="39" cy="33" r="3"/><circle cx="31" cy="46" r="3"/></g>'; },
    holly: function (p) { var leaf = "M30 36C24 26 16 30 4 22C10 34 6 40 8 48C18 44 24 48 30 36Z"; return '<g fill="' + p.second + '"><path d="' + leaf + '"/><path transform="matrix(-1 0 0 1 60 0)" d="' + leaf + '"/></g><g fill="' + p.frame + '"><circle cx="30" cy="30" r="7"/><circle cx="23" cy="40" r="6"/><circle cx="36" cy="41" r="6"/></g>'; },
    gift: function (p) { return '<path fill="' + p.frame + '" d="M8 24h44v32H8z"/><path fill="' + p.second + '" d="M5 17h50v10H5z"/><path fill="' + p.gold + '" d="M26 17h8v39h-8zM30 17C18 14 16 2 24 4C30 6 30 17 30 17C30 17 30 6 36 4C44 2 42 14 30 17Z"/>'; },
    star: function (p) { return '<path fill="' + p.gold + '" stroke="' + p.frame + '" stroke-width="3" stroke-linejoin="round" d="M30 4 37 22 56 23 41 36 46 55 30 44 14 55 19 36 4 23 23 22Z"/>'; },
    cake: function (p) { return '<path fill="' + p.second + '" d="M8 34h44v22H8z"/><path fill="' + p.frame + '" d="M8 30h44v10c-5 6-9 6-11 0-3 6-8 6-11 0-3 6-8 6-11 0-3 6-8 6-11 0z"/><path fill="' + p.gold + '" d="M28 16h4v14h-4zM30 3c5 6 4 11 0 11s-5-5 0-11z"/>'; },
    balloons: function (p) { return '<path fill="none" stroke="' + p.ink + '" stroke-width="1.5" d="M18 34Q28 46 30 58M42 30Q34 44 30 58M30 26V58"/><ellipse fill="' + p.frame + '" cx="17" cy="21" rx="11" ry="14"/><ellipse fill="' + p.second + '" cx="43" cy="18" rx="11" ry="14"/><ellipse fill="' + p.gold + '" cx="30" cy="15" rx="11" ry="14"/>'; },
    hat: function (p) { return '<path fill="' + p.frame + '" d="M30 8 50 54H10Z"/><path fill="none" stroke="' + p.gold + '" stroke-width="5" d="M23 26l18 8M17 40l24 10"/><circle fill="' + p.second + '" cx="30" cy="8" r="6"/>'; },
    bunny: function (p) { return '<g fill="' + p.frame + '"><ellipse cx="21" cy="17" rx="7" ry="16" transform="rotate(-10 21 17)"/><ellipse cx="39" cy="17" rx="7" ry="16" transform="rotate(10 39 17)"/><circle cx="30" cy="40" r="18"/></g><g fill="' + p.pale + '"><circle cx="23" cy="36" r="3"/><circle cx="37" cy="36" r="3"/><ellipse cx="30" cy="47" rx="8" ry="6"/></g><circle fill="' + p.ink + '" cx="30" cy="44" r="2.5"/>'; },
    egg: function (p) { return '<path fill="' + p.frame + '" d="M30 4C42 4 51 26 51 38C51 51 42 58 30 58S9 51 9 38C9 26 18 4 30 4Z"/><path fill="none" stroke="' + p.gold + '" stroke-width="5" d="M11 32l8-6 8 6 8-6 8 6 6-5"/><g fill="' + p.pale + '"><circle cx="20" cy="44" r="3"/><circle cx="31" cy="47" r="3"/><circle cx="42" cy="43" r="3"/></g>'; },
    flower: function (p) { return '<path fill="none" stroke="' + p.second + '" stroke-width="4" d="M30 34V60"/><g fill="' + p.frame + '"><circle cx="30" cy="13" r="10"/><circle cx="44" cy="24" r="10"/><circle cx="39" cy="40" r="10"/><circle cx="21" cy="40" r="10"/><circle cx="16" cy="24" r="10"/></g><circle fill="' + p.gold + '" cx="30" cy="28" r="9"/>'; },
    chick: function (p) { return '<g fill="' + p.gold + '"><circle cx="30" cy="38" r="19"/><circle cx="30" cy="19" r="13"/></g><path fill="' + p.frame + '" d="M25 22h10l-5 8zM22 56h6v4h-6zM33 56h6v4h-6z"/><g fill="' + p.ink + '"><circle cx="24" cy="16" r="2.5"/><circle cx="36" cy="16" r="2.5"/></g>'; },
    map: function (p) { return '<path fill="' + p.gold + '" stroke="' + p.frame + '" stroke-width="2" d="M5 12 22 6l16 6 17-6v42l-17 6-16-6-17 6Z"/><path fill="none" stroke="' + p.ink + '" stroke-width="2" stroke-dasharray="3 4" d="M12 44Q24 20 40 30"/><path stroke="' + p.frame + '" stroke-width="5" d="M38 24l12 12M50 24 38 36"/>'; },
    compass: function (p) { return '<circle cx="30" cy="30" r="25" fill="' + p.pale + '" stroke="' + p.second + '" stroke-width="5"/><path fill="' + p.frame + '" d="M30 9 37 30H23Z"/><path fill="' + p.ink + '" d="M30 51 23 30H37Z"/><circle cx="30" cy="30" r="3" fill="' + p.gold + '"/>'; },
    key: function (p) { return '<g fill="none" stroke="' + p.frame + '" stroke-width="7"><circle cx="18" cy="20" r="11"/><path d="M26 28 52 54M42 44l8-8M50 52l6-6"/></g>'; }
  };

  // The colored band, drawn inside the gift-tag outline on a 360 by 270 tag.
  function pattern(kind, p) {
    var out = "", i;
    if (kind === "stripes") for (i = -270; i < 360; i += 26) out += '<path fill="' + p.pale + '" d="M' + i + " 270l270-270h11l-270 270z" + '"/>';
    if (kind === "dots" || kind === "confetti" || kind === "rope") {
      // Walk the band and place a mark every few units.
      var spots = [];
      for (i = 48; i <= 312; i += 22) spots.push([i, 12], [i, 258]);
      for (i = 56; i <= 236; i += 22) spots.push([12, i], [348, i]);
      spots.forEach(function (s, n) {
        var x = s[0], y = s[1];
        if (kind === "dots") out += '<circle fill="' + p.pale + '" cx="' + x + '" cy="' + y + '" r="4.5"/>';
        else if (kind === "rope") out += '<ellipse fill="' + p.gold + '" cx="' + x + '" cy="' + y + '" rx="9" ry="4" transform="rotate(45 ' + x + " " + y + ')"/>';
        else out += '<rect fill="' + [p.pale, p.gold, p.second][n % 3] + '" x="' + (x - 3) + '" y="' + (y - 5) + '" width="6" height="11" rx="2" transform="rotate(' + (n * 47 % 180) + " " + x + " " + y + ')"/>';
      });
    }
    return out;
  }

  var OUTLINE = "M40 3H320L357 40V267H3V40Z", INSIDE = "M45 22H315L338 45V248H22V45Z";
  var count = 0; // each clip path needs its own id

  // The whole decoration for tag number i (from 0). photos are shared by all the tags; single is this clue's own.
  function draw(settings, eventId, i, photos, single) {
    var t = clean(settings), p = palette(t.colors, eventId), theme = THEMES[t.colors] || THEMES[eventId] || THEMES.treasure;
    var border = t.border === "auto" ? theme.border : t.border, id = "band" + (++count);
    function at(name, x, y) { return ART[name] ? '<g transform="translate(' + x + " " + y + ')">' + ART[name](p) + "</g>" : ""; }
    // Photos stay on the device they were added on, so another device falls back to the theme's pictures.
    var mine = t.picture === "photos" && photos && photos.length ? photos : null;
    var picture = t.picture === "photos" ? "auto" : t.picture;
    var left = picture === "auto" ? theme.pics[i % theme.pics.length] : picture;
    var right = picture === "auto" ? theme.pics[(i + 1) % theme.pics.length] : picture;
    function photo(src, x) {
      var clip = id + "p" + x;
      return '<clipPath id="' + clip + '"><circle cx="' + (x + 33) + '" cy="212" r="33"/></clipPath>' +
        '<image href="' + src + '" x="' + x + '" y="179" width="66" height="66" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + clip + ')"' +
        (t.colors === "ink" ? ' filter="url(#' + id + 'gray)"' : "") + '/>' +
        '<circle cx="' + (x + 33) + '" cy="212" r="33" fill="none" stroke="' + p.gold + '" stroke-width="4"/>';
    }
    // Left, then right: the clue's own photo with a shared one, or two shared ones. Drawings fill any gap.
    var show = (single ? [single] : []).concat(mine ? [mine[i % mine.length]].concat(mine.length > 1 && !single ? [mine[(i + 1) % mine.length]] : []) : []);
    var pair = (show[0] ? photo(show[0], 27) : at(left, 30, 182)) + (show[1] ? photo(show[1], 267) : at(right, 270, 182));
    return '<svg viewBox="0 0 360 270" aria-hidden="true"><clipPath id="' + id + '"><path d="' + OUTLINE + '"/></clipPath>' +
      (t.colors === "ink" && show.length ? '<filter id="' + id + 'gray" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/></filter>' : "") +
      '<g clip-path="url(#' + id + ')"><path fill="' + p.frame + '" d="' + OUTLINE + '"/>' + pattern(border, p) + "</g>" +
      '<path fill="' + p.paper + '" stroke="' + p.gold + '" stroke-width="3" d="' + INSIDE + '"/>' +
      '<circle cx="180" cy="36" r="8" fill="#fff" stroke="' + p.gold + '" stroke-width="5"/>' +
      pair +
      '<path fill="none" stroke="#555" stroke-width="1" stroke-dasharray="6 4" d="' + OUTLINE + '"/></svg>';
  }

  window.TagArt = { draw: draw, clean: clean, ink: function (settings, eventId) { return palette(clean(settings).colors, eventId).ink; },
    themes: THEMES, borders: BORDERS, pictures: PICTURES, fonts: FONTS };
})();
