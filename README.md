# Scavenger Hunt

A riddle hunt for hidden presents. It comes with a Twelve Days of Christmas hunt, plus birthday, Easter and any-day hunts. It's a plain web page: nothing to install and nothing to build.

## Run a hunt

1. Open `index.html`, tap **Grown-ups**, and answer the multiplication question.
2. Check each hiding place. Swap any you don't have, or choose "Somewhere else…" and write your own riddle.
3. Print the tags, attach them to the presents, and hide each one at its numbered place.
4. Tap **Done** and hand the kids the device.

Kids get a hint, then the answer, if they're stuck. "Read it aloud" is there for pre-readers.

## Put it on a phone or tablet

In the GitHub repo, go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`. The page appears at `https://YOUR-NAME.github.io/scavenger-hunt/`. (On a free GitHub plan the repo must be public.)

Set up on one device, then use **Copy link for another device** to move the hunt over. Names, places and custom riddles are saved in the browser and in that link. They are never added to this repo.

## Make it your own

- `data/events.js`: occasions, with their colours, wording and stops. Copy a block to add one.
- `data/spots.js`: hiding places, each with easy, medium and hard riddles.
- `app.js`, `styles.css`: the game itself.
