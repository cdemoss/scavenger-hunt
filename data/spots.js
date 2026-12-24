// Hiding places. Each has one riddle per difficulty level, a hint, and a
// placement tip that only grown-ups see. Any event can use any spot.
window.SPOTS = {
  tree: {
    name: "the Christmas tree",
    tip: "Tuck it at the back, under the lowest branches.",
    easy: "I'm green and I twinkle. I wear a star on my head. Look under my branches!",
    medium: "I came from the forest but I'm dressed for a party, with lights for a necklace and a star for a hat.",
    hard: "I stand in water yet never swim. I wear jewels but own no purse. In January I lose my job.",
    hint: "It's where Santa leaves presents."
  },
  coats: {
    name: "the coats",
    tip: "In a coat pocket, or on the floor beneath the coats.",
    easy: "Brrr! It's cold outside! Before you go out to play, you zip me up. Where do I hang?",
    medium: "I have two arms but no hands. I hug you all winter and hang around all summer.",
    hard: "I'm empty when I'm resting and full when I'm working. The colder the day, the closer I hold you.",
    hint: "You put your arms in the sleeves."
  },
  toaster: {
    name: "the toaster",
    tip: "Beside or behind the toaster, never inside it. Unplug it first.",
    easy: "Bread goes down. Pop! It comes back up, all warm and brown. What am I?",
    medium: "I have slots but I'm not a piggy bank. Feed me something soft and I'll give it back crunchy.",
    hard: "What I'm given goes in pale and leaves with a tan, and I always announce it with a jump.",
    hint: "It makes toast for breakfast."
  },
  frontdoor: {
    name: "the front door",
    tip: "Just inside, or hanging from the handle.",
    easy: "Knock, knock! Who's there? Everyone who visits comes through me!",
    medium: "Friends knock on me, but I never get hurt. I have a knob, but I'm not a radio.",
    hard: "I'm part of the wall until you turn my hand. Then I'm nothing but a way through.",
    hint: "You open it when the doorbell rings."
  },
  cereal: {
    name: "the cereal boxes",
    tip: "Behind the cereal boxes, on a shelf the kids can reach.",
    easy: "Pour me in a bowl. Add some milk. Crunch, crunch, crunch! Where do I live?",
    medium: "I come in a box but I'm not a present. I'm crunchy at first, and soggy if you're slow.",
    hard: "I start the day dry and end up drowned, and you drink what's left of the sea.",
    hint: "You eat it at breakfast with a spoon."
  },
  laundry: {
    name: "the laundry basket",
    tip: "At the bottom, under a layer of clothes.",
    easy: "Stinky socks! Muddy shirts! Toss your dirty clothes in me!",
    medium: "I eat socks and shirts all week long. When I'm full, somebody has to do some washing.",
    hard: "The busier your week, the heavier I grow. Nobody visits me until they've run out of socks.",
    hint: "Dirty clothes wait here for wash day."
  },
  bathtub: {
    name: "the bathtub",
    tip: "In the dry tub, with the curtain pulled across.",
    easy: "Splish, splash! Fill me with bubbles and hop in to get clean!",
    medium: "I'm a little indoor pool, where the ducks are rubber and the waves are full of soap.",
    hard: "I have a plug but no wire, and a ring but no finger. You come to me dirty and leave me that way.",
    hint: "Rubber ducks love it here."
  },
  fridge: {
    name: "the refrigerator",
    tip: "On a low shelf, or on top if it shouldn't get cold.",
    easy: "I'm big and I'm cold. I keep your milk nice and chilly. Open my door!",
    medium: "It's always winter inside me, but it never snows. My light comes on when you say hello.",
    hard: "I hum all day but know no tune. Open me and it's bright. Close me, and you'll never quite be sure.",
    hint: "It's in the kitchen, and it's full of food."
  },
  shoes: {
    name: "the shoes",
    tip: "Inside a big boot, or behind the shoe rack.",
    easy: "We come in twos. We go on your feet. We help you run and dance down the street!",
    medium: "We have tongues but can't talk, and we go for walks but never on our own.",
    hard: "We're twins who go everywhere together, yet we're always a step apart.",
    hint: "Tie the laces before you go out!"
  },
  bed: {
    name: "your bed",
    tip: "Under the pillow or under the bed.",
    easy: "I have a pillow and a cozy blanket. Climb in and close your eyes. Good night!",
    medium: "I have four legs but never walk, and a head but never think. I'm where you meet your dreams.",
    hard: "I'm made each morning, yet I was finished years ago. You spend a third of your life with me and remember almost none of it.",
    hint: "You sleep here every night."
  },
  sink: {
    name: "the kitchen sink",
    tip: "In the dry sink, or beside it. Keep it out of the cupboard with the cleaners.",
    easy: "Turn my tap and water comes out! Wash the dishes in me. Scrub, scrub, scrub!",
    medium: "I have a tap but I never dance. Bring me your dirty plates and I'll give them a bath.",
    hard: "I drink all day through a hole in my floor. After every feast, the guests come to me.",
    hint: "Dirty dishes get washed here."
  },
  dryer: {
    name: "the dryer",
    tip: "On top of or beside the dryer, so nobody climbs in.",
    easy: "Wet clothes go round and round and round. They come out warm and fluffy!",
    medium: "I tumble but never fall. I make wet things warm, and sometimes I gobble one sock.",
    hard: "I'm a drum that no one plays. I take the rain out of shirts and keep the odd sock as payment.",
    hint: "It's right next to the washing machine."
  },
  sofa: {
    name: "the couch",
    tip: "Behind a cushion.",
    easy: "I'm big and squishy. Sit on me for movie night! Peek behind my cushions!",
    medium: "I have arms but can't hug, and I love eating coins, crumbs and the remote.",
    hard: "I'm rich in lost coins but never spend one. I have a back and arms, and a seat for every guest.",
    hint: "The whole family sits on it to watch TV."
  },
  books: {
    name: "the bookshelf",
    tip: "Behind a row of books on a low shelf.",
    easy: "I'm full of stories! Pick one, turn the pages, and read it at bedtime!",
    medium: "Dragons, pirates and princesses all live on me, standing quietly side by side.",
    hard: "A thousand voices stand on me in silence, each one waiting to be opened.",
    hint: "Where do you go to find something to read?"
  },
  tv: {
    name: "the TV",
    tip: "Behind or beside the TV stand, clear of the cables.",
    easy: "Press a button and I light up! I show you cartoons!",
    medium: "I tell stories without a book, and I go dark when you tell me to with a click.",
    hard: "I'm a window that never shows your own garden. Whole worlds live in me until you press one button.",
    hint: "You watch your favourite shows on it."
  },
  mailbox: {
    name: "the mailbox",
    tip: "Inside, if it fits. Make sure a grown-up goes along.",
    easy: "Letters and cards come to me! Take a grown-up and peek inside!",
    medium: "I get letters every day, but I never read a single one.",
    hard: "I swallow words from strangers and friends, and hold my tongue until you come and ask.",
    hint: "It's outside, and the mail carrier visits it."
  },
  car: {
    name: "the car",
    tip: "On a back seat. Lock up afterwards and send a grown-up along.",
    easy: "Vroom, vroom! Buckle up! I take you to school and the store!",
    medium: "I have four tires but never get tired, and I wear my belts on the inside.",
    hard: "I sleep outside, drink what you can't, and know the way to Grandma's by heart.",
    hint: "Take a grown-up with you. You ride in it!"
  },
  toybox: {
    name: "the toy box",
    tip: "Buried in the middle of the toys.",
    easy: "Blocks and balls and teddy bears! At clean-up time, they all go in me!",
    medium: "I'm emptied in a minute and filled only when a grown-up asks twice.",
    hard: "My treasure is worth no gold, and no pirate buried it, but you've dug through me all the same.",
    hint: "Where do your toys sleep?"
  }
};
