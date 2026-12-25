# BYSH: Build Your Scavenger Hunt

A riddle hunt with anywhere from 1 to 30 clues. It comes with a Twelve Days of Christmas hunt, plus birthday, Easter and any-day hunts. It's a plain web page: nothing to install and nothing to build.

## Run a hunt

1. Open `index.html`, tap **Grown-ups**, and answer the multiplication question.
2. Choose how many clues you want. Edit any place, riddle or hint, start from a ready-made idea, or import your own. Drag a clue by its dots, or use **Move up** and **Move down**, to change the order. The **Subtitle** is the line above the riddle and on the tag. Change it, or clear it to show just the clue number.
3. Tap **Print clue sheet**, cut out the tags and leave each one at its hiding place, on a present or on its own. **Print answer sheet** gives you a page showing where each one goes. Both are titled with your hunt title, or the occasion and today's date if you haven't set one.
4. Tap **Done** and hand the kids the device.

To stop kids skipping ahead, set **To move on, kids** to the secret word option. Each tag then carries a word they must type in, and you can change the words under **Your clues**.

Kids get a hint, then the answer, if they're stuck. "Read it aloud" is there for pre-readers. They can tap any solved clue at the top of the screen to look back at it without losing their place.

## Import clues

In setup, **Import clues or write them with AI** takes a Word `.docx`, a `.txt` or `.md` file, or pasted text. It also has instructions to give an AI assistant so its answer comes back in the right layout:

```
Title: The name of the hunt

Clue 1
Place: the bookshelf
Subtitle: Every adventure starts with a good story.
Riddle: I'm full of stories. Pick one and read it at bedtime!
Hint: Where do you go to find something to read?
```

`Subtitle:` is optional: without it, the clue gets its built-in line. An optional `Secret word:` line sets the word for the tag. Numbered lists and tables with Place, Riddle and Hint columns work too. You see what was found before anything changes. Files are read on your device and never uploaded.

## Put it on a phone or tablet

In the GitHub repo, go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`. The page appears at `https://YOUR-NAME.github.io/scavenger-hunt/`. (On a free GitHub plan the repo must be public.)

If you copied this repo, put your own address in the `canonical` line of `index.html`.

Set up on one device, then use **Copy link for another device** to move the hunt over. Names, places and custom riddles are saved in the browser and in that link. They are never added to this repo.

## Make it your own

- `data/events.js`: occasions, with their colors, wording and stops. Copy a block to add one.
- `data/spots.js`: the ready-made ideas, each with easy, medium and hard riddles.
- `tags.js`: the printed tags' colors, borders and pictures. Grown-ups can change them, and add shared photos, under **Tag style**, or give a single clue its own photo under **Your clues**. Photos are saved only on that device and are not part of the share link.
- `import.js`: turns text and Word files into clues.
- `app.js`, `styles.css`: the game itself.

After changing a file, raise its `?v=` number in `index.html` so devices fetch the new copy.
