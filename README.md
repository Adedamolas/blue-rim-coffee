# Blue Rim Coffee

A one-page site for a made-up coffee shop: a living street scene you can walk up to, a coffee machine you order from, a contact scene, and a balloon-letter footer. Plain HTML, CSS and JavaScript. There is nothing to install.

## Open it

Open `index.html` in a browser.

## Change it

| File | What it does |
|---|---|
| `tools/build.py` | **Writes `index.html`**: the shop drawing and all the markup. Change it here, never in `index.html` |
| `style.css` | Colours, layout, seasons, clothes |
| `script.js` | The world (time, season, weather), the zoom, opening hours, the order and the ticket |
| `rig.js` | The puppet skeleton for people and cats |
| `street.js` | Everything alive: the barista's actions, cats, passers-by, traffic, weather |
| `panel.js` | The "Change the street" panel |
| `liquid.js` | The coffee in the mug (WebGL) |
| `balloon.js` | The balloon letters in the footer (WebGL 2) |

```
python3 tools/build.py    # rewrite index.html
node tools/look.mjs       # pictures of every scene, saved to shots/
```

The second needs Node 22 or later and Chrome.

The shop, address, email, menu and prices are invented. Replace them before using this for a real business.

Fonts: Bowlby One, Hanken Grotesk and Sniglet, cut down to the characters used here.

Taking this over? Start with [the handover skill](.claude/skills/blue-rim-coffee/SKILL.md).
