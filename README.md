# Actual Gameplay

A 3D game made of the games from fake mobile ads. You know the ones: you install the app and it's a city builder with a six-day sawmill timer. This one is the game from the ad.

**Play:** open `index.html` in a browser. There is nothing to build or install.

| Game | The ad it comes from |
| --- | --- |
| Gate Rush | Army runs through +8 / ×2 / ÷3 gates, picks up recruits and coins, dodges boulders, spikes, saws and cannons, and fights a mini boss and one of four big bosses. Endless levels, five worlds |
| Pull the Pin | Get gold to the king without lava, goblins, ogres or bombs getting there first. 42 rooms, up to three per level |
| Number Tower | Your knight's number has to beat theirs. Keys, chests, shields, potions and traps; clear every room, and order matters. Endless levels |
| The king's house | Spend coins on repairs. There is always a sillier option |

Every few levels a pretend ad for a boring game interrupts you. Its X moves.

**Controls:** touch or mouse. Gate Rush also takes the arrow keys or A/D. Esc goes back.

## Code

Plain scripts and [three.js](https://threejs.org) r160 (bundled in `vendor/`). Fonts come from Google Fonts, with a fallback offline. All sound is synthesised.

- `js/core.js`: renderer, models, labels, particles, sound, save data
- `js/models.js`: every character
- `js/runner.js`, `js/pins.js`, `js/tower.js`, `js/house.js`: the four scenes
- `js/track.js`, `js/pins-sim.js`, `js/tower-gen.js`: levels and rules, with no rendering. **Add pin puzzles in `pins-sim.js`.**
- `js/pins-rooms.js`: generated puzzles. `node tools/make-rooms.js 50 34` invents a new set and keeps only solvable ones
- `js/main.js`: menus and game loop

## Tests

```
node tests/pins.test.js    # every pin order of every level (or: pins.test.js 3 7)
node tests/tower.test.js   # 200 tower levels are beatable
node tests/browser.js ui   # needs Playwright; also pins, tower, obstacles, runner-lazy, runner-smart (add :1-10 for some levels)
```
