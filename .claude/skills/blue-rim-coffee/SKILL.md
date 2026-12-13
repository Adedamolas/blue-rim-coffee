---
name: blue-rim-coffee
description: How to carry on the Blue Rim Coffee site - what the owner asked for, what they rejected and why, how the scene, puppet rig and weather work, and how to check a change. Use before changing anything in this repo - the drawing, characters, cats, traffic, seasons, layout, ordering, words or panel.
---

# Blue Rim Coffee: handover

Taken from the owner's larp book (their saved rules and reactions) and from building the site. Quotes are their exact words, typos included. Lines without a quote are working notes, not their taste.

## What it is

A made-up coffee shop in plain HTML, CSS and JavaScript. The order is the owner's: street scene, zoom to the shop with name and details under it, ordering, contact, balloon-letter footer. "make sure every section is interactvie with one another": the drink you make colours the balloon letters and fills the ticket, and the time you pick changes the sky everywhere.

## Before you show a change

1. Drawing or markup: edit `tools/build.py`, then `python3 tools/build.py`. **Never edit `index.html`**: the next build erases it.
2. Run `node tools/look.mjs` and open every picture in `shots/`: phone and desktop, light and dark, every season.
3. Zoom in on characters and props. "be very acute to details"
4. Look at them moving too. Most rejections were about motion.

If this computer has the owner's larp book, run `larp brief "<the task>"` first and save their reactions with `larp capture`. If not, keep their exact words and the date so they can be added later.

## What the owner has taught

### The scene must obey the real world
- Size things against each other. A vehicle is judged against the door: "ther eis not way that vehicle is small in comapre to a door". Trees reach the poles: "trees are as tall as pole".
- Everything stands on something. "root the shop in"; "wow a humna floating" (a passer-by where the hill falls away).
- Wires hang from real poles, not trees: "use actaul pole".
- Snow settles on top edges only: "no way snows fall at the middle".
- Smoke moves: "it should not be still".
- One place, one sky. Top and bottom share the time, season and weather.
- No unexplained marks ("what is this spot") and no plain props ("lack of details here is amusing").
- The opening shop sits at the bottom, big and detailed, with no moon in that scene.

### Characters are puppets, not wobble
- "you make every accument point of a body and attach each pecies one after the other ... not randomization method". Every joint is a point; each piece hangs from the one before.
- Pose actions in sequence, with a reason. Do not pick at random or drive a body with sine waves.
- Several actions each: "not just one action".
- Turn the body when it walks sideways. The far arm goes behind it.
- Wrists, fingers, visible feet, "but shoes on". Knitted gloves in the cold.
- Cats have a cat's anatomy and walk on four legs. Rejected: "did i jsut see the cat upstairs walk like a human".
- People come in from the edge of the screen, also after a resize.

### Layout, controls and words
- Equal space above and below content in a band, measured from visible edges, shadows included. Work it out from the content's size. This is an approved rule: "ingrain this".
- Parts of one machine share a centre line (lights, spout and mug are at x=350).
- A picked button must be obvious. Sinking 8px with an underline was rejected as too subtle.
- The mug is seen from the front, not straight above: "the top view makes it look weird". Its rim and the coffee must read as separate things.
- Sugar is cubes that fall into the coffee.
- Avoiding coffee clichés is not enough; the page must say "shop" at once.
- "i do like the font" (Bowlby One and Hanken Grotesk). Which of the two was never said.
- Never name a city unless the owner does: "never geo lock me". This is still a draft in their book, but follow it.
- No "this shop is made up" note on the page: "uneeded".
- No em dashes, all-caps labels above headings, gradient decoration or identical card grids.
- Build for a mid-range Android on costly data, with visible focus, labels and reduced motion.

## How it works

Scripts are classic, not modules, so the page opens straight from a file. They share globals, so **load order matters**: script, rig, street, panel.

| To change | Go to |
|---|---|
| Default time, season, weather, outfit | `WORLD` in `script.js`. `hour: null` means the visitor's clock, or 9pm in dark mode |
| Sky and hill colours | `SKY`, `HILL`, `paintWorld()` in `script.js` |
| Drinks and prices | `DRINKS` in `script.js`, and the keys in `tools/build.py` |
| Opening hours | `#hours` in `tools/build.py` |
| Ready-made looks | `LOOKS` in `panel.js`, and the buttons in `tools/build.py` |
| Clothes | `OUTFITS` and `PIECES` in `rig.js`, the `fit-` rules in `style.css` |
| Barista actions | `ACTS` in `street.js`; their order is `INSIDE` and `nextAct()` |
| Bench cat's routine | `ROUND` in `street.js`; its body poses are `CAT` in `rig.js` |
| Passers-by, vehicles | `NEIGHBOURS`, `CARS` in `street.js` |
| How often they pass | `timers` and `live()` in `street.js` |

**Coordinates.** The shop is drawn in a 1000 x 760 space; y=760 is the ground. Hands are placed from the hip joint, so up is negative. `TOP` is the counter.

**Rig.** `JOINTS` names each joint, its parent and where it is pinned. Place a hand or foot and `ik()` finds the two joints above it. Targets are eased, never reset. Planted feet stay put, so walking speed and steps must match.

**A new action.** Add tracks to `ACTS`: `hR: [[time, x, y], ...]`, with `'R'` for at rest. Start and end at rest. Add a button with `data-do` in `tools/build.py`.

**One drawing, two scenes.** The same shop node moves between the top and contact scenes (`enter()` in `street.js`). Do not copy it. Traffic runs only at the top, and stops by itself up close so it does not hide the window.

**Edges.** `view.x0` to `x1` is what is visible now; `e0` to `e1` is the widest the street gets. People and cars start and leave past `e0` and `e1`.

**Contact hill.** `slope()` repeats the curve drawn in `tools/build.py`. Change both together.

**Speed.** The street runs only while on screen, at about 30 frames a second on touch devices. Do not read layout inside `live()`.

**Reduced motion.** `settle()` shows everyone still. New movement must work there too.

## Where it stands (13 December 2026)

- Checked in Chrome at 1440x900 and 390x844, light and dark, with no errors or sideways scrolling. Resizing from 700 to 1900 wide was checked too.
- About 44 frames a second on an Intel UHD 620 laptop, 30 with snow and a bus.
- **Not checked:** a real phone, Firefox, Safari, or the whole page by keyboard alone.
- The ticket opens the visitor's mail app with an invented address. There is no payment and no server.
- The shop, address, email, menu and prices are invented. Replace them before any real use.
- The barista, cats and weather have had several rounds of feedback. The owner has not yet reacted to the latest version, so do not treat it as approved.
