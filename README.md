# Actual Gameplay

A 3D game made of the games from fake mobile ads. You know the ones: you install the app and it's a city builder with a six-day sawmill timer. This one is the game from the ad.

**Play:** open `index.html` in a browser. There is nothing to build or install.

| Game | The ad it comes from |
| --- | --- |
| Gate Rush | Army runs through +8 / ×2 / ÷3 gates, shoots hordes and barrels, fights a giant boss |
| Pull the Pin | Get gold to the king without the lava or the goblin getting there first |
| Number Tower | Your knight's number has to beat theirs. Clear every room; order matters |
| The king's house | Spend coins on repairs. There is always a sillier option |

Every few levels a pretend ad for a boring game interrupts you. Its X moves.

**Controls:** touch or mouse. Gate Rush also takes the arrow keys or A/D. Esc goes back.

## Code

Plain scripts and [three.js](https://threejs.org) r160 (bundled in `vendor/`). Fonts come from Google Fonts, with a fallback offline. All sound is synthesised.

- `js/core.js`: renderer, models, labels, particles, sound, save data
- `js/runner.js`, `js/pins.js`, `js/tower.js`, `js/house.js`: the four scenes
- `js/track.js`, `js/pins-sim.js`, `js/tower-gen.js`: levels and rules, with no rendering. **Add pin puzzles in `pins-sim.js`.**
- `js/main.js`: menus and game loop

## Tests

```
node tests/pins.test.js    # every pin order of every level (or: pins.test.js 3 7)
node tests/tower.test.js   # 200 tower levels are beatable
node tests/browser.js ui   # needs Playwright; also runner-smart, runner-lazy, pins, tower
```
