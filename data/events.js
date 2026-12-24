// Each event is a look plus an ordered list of stops. To add one, copy a block,
// change its key and wording, and it appears in the grown-ups' setup.
//   token:  "pear" | "balloon" | "egg" | "coin"
//   spot:   a key from spots.js
//   numbered: the verses count the stops (first day, second day...), so each verse
//           belongs to its position. Otherwise a verse belongs to its spot.
//   twist:  optional line linking the verse to that spot. It is only shown while
//           the stop still uses its original spot.
//   code:   the word on the present's tag, when code words are switched on
window.EVENTS = {
  christmas: {
    name: "Christmas",
    title: "The Twelve Days of Christmas Hunt",
    welcome: "Twelve riddles. Twelve hidden presents. Solve a riddle, find the present, and a golden pear lights up.",
    finale: "Twelve pears glowing, twelve presents found. Merry Christmas!",
    stopWord: "Day",
    numbered: true,
    token: "pear",
    colors: { ground: "#12352b", onGround: "#f7efd9", tag: "#fbf4e1", ink: "#2b2119", accent: "#a8232d", onAccent: "#ffffff", token: "#eab63e", onToken: "#3a2708", dim: "#2c5546" },
    stops: [
      { spot: "tree", code: "PEAR", verse: "On the first day of Christmas: a partridge in a pear tree.", twist: "This partridge picked a different tree." },
      { spot: "coats", code: "DOVE", verse: "On the second day of Christmas: two turtle doves.", twist: "The doves are cold. They need to bundle up!" },
      { spot: "toaster", code: "HEN", verse: "On the third day of Christmas: three French hens.", twist: "French hens love French toast." },
      { spot: "frontdoor", code: "BIRD", verse: "On the fourth day of Christmas: four calling birds.", twist: "The birds have come calling. Who will let them in?" },
      { spot: "cereal", code: "RING", verse: "On the fifth day of Christmas: five golden rings!", twist: "These golden rings are crunchy." },
      { spot: "laundry", code: "GOOSE", verse: "On the sixth day of Christmas: six geese a-laying.", twist: "The geese found a big, soft nest." },
      { spot: "bathtub", code: "SWAN", verse: "On the seventh day of Christmas: seven swans a-swimming.", twist: "It's too cold for the pond, so they came inside." },
      { spot: "fridge", code: "MILK", verse: "On the eighth day of Christmas: eight maids a-milking.", twist: "Now where do they put all that milk?" },
      { spot: "shoes", code: "DANCE", verse: "On the ninth day of Christmas: nine ladies dancing.", twist: "They can't dance in bare feet!" },
      { spot: "bed", code: "LEAP", verse: "On the tenth day of Christmas: ten lords a-leaping.", twist: "Hey, lords! No jumping on that!" },
      { spot: "sink", code: "PIPE", verse: "On the eleventh day of Christmas: eleven pipers piping.", twist: "These pipes go gurgle, gurgle." },
      { spot: "dryer", code: "DRUM", verse: "On the twelfth day of Christmas: twelve drummers drumming.", twist: "This drum goes round and round." }
    ]
  },
  birthday: {
    name: "Birthday",
    title: "The Birthday Hunt",
    welcome: "Your presents are hiding! Solve each riddle to find the next one.",
    finale: "You found every present. Happy birthday!",
    stopWord: "Clue",
    token: "balloon",
    colors: { ground: "#243a7a", onGround: "#ffffff", tag: "#fffdf8", ink: "#1f2447", accent: "#c22a5c", onAccent: "#ffffff", token: "#ff9d5c", onToken: "#43200a", dim: "#3f569b" },
    stops: [
      { spot: "bed", code: "WISH", verse: "Wake up, it's your day!" },
      { spot: "cereal", code: "CAKE", verse: "Birthdays start with breakfast." },
      { spot: "shoes", code: "PARTY", verse: "Get ready for the party." },
      { spot: "toybox", code: "GAME", verse: "Time to play!" },
      { spot: "books", code: "STORY", verse: "Every birthday is a new chapter." },
      { spot: "sofa", code: "CANDLE", verse: "Get comfy and make a wish." }
    ]
  },
  easter: {
    name: "Easter",
    title: "The Easter Egg Hunt",
    welcome: "The bunny left eggs and a trail of riddles. Hop to it!",
    finale: "Your basket is full. Happy Easter!",
    stopWord: "Clue",
    token: "egg",
    colors: { ground: "#cfe5d6", onGround: "#1d3b2c", tag: "#fffef9", ink: "#1d3b2c", accent: "#74408c", onAccent: "#ffffff", token: "#f7c948", onToken: "#3f2d00", dim: "#a9c9b4" },
    stops: [
      { spot: "shoes", code: "BUNNY", verse: "The bunny hopped in on big, big feet." },
      { spot: "coats", code: "SPRING", verse: "It's spring! Nobody needs this today." },
      { spot: "bathtub", code: "DUCK", verse: "The ducklings went for a dip." },
      { spot: "books", code: "TULIP", verse: "The bunny stopped to read a while." },
      { spot: "laundry", code: "CHICK", verse: "The chicks are cuddled up somewhere soft." },
      { spot: "fridge", code: "CARROT", verse: "Hopping is hungry work. Any carrots?" },
      { spot: "bed", code: "LAMB", verse: "The lamb is ready for a nap." },
      { spot: "frontdoor", code: "BASKET", verse: "The bunny waved and hopped away home." }
    ]
  },
  treasure: {
    name: "Any day",
    title: "The Great Treasure Hunt",
    welcome: "There's treasure in this house. Follow the riddles to find it.",
    finale: "The treasure is yours. Well hunted!",
    stopWord: "Clue",
    token: "coin",
    colors: { ground: "#123f4c", onGround: "#f3ead3", tag: "#f4e7c6", ink: "#2c2415", accent: "#8d3b17", onAccent: "#ffffff", token: "#e3b04b", onToken: "#33240a", dim: "#2b606f" },
    stops: [
      { spot: "sofa", code: "MAP", verse: "Even captains need somewhere comfy to sit." },
      { spot: "books", code: "SHIP", verse: "Every explorer does some reading first." },
      { spot: "sink", code: "ANCHOR", verse: "Follow the water." },
      { spot: "laundry", code: "PARROT", verse: "Something smells suspicious." },
      { spot: "tv", code: "COMPASS", verse: "Keep your eyes on the screen." },
      { spot: "toybox", code: "GOLD", verse: "X marks the spot!" }
    ]
  }
};
