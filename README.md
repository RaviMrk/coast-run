# Coast Run

A small downhill longboard race that runs in the browser (Three.js). Start it from this folder:

    python3 -m http.server 5180

then open http://localhost:5180.

| Key | Does |
|---|---|
| ← → (or A D) | steer |
| ↑ (or W) | push when slow, tuck when fast |
| ↓ (or S) | foot brake |
| Space | slide: turns much tighter, burns speed, scores |
| R / P / M / G | restart / pause / sound / ghost |

Tucking is fastest but turns worst, so stand up or slide for the marked bends. 

- **Rivals:** five other skaters ride the same physics. Tuck in behind one to fill the slipstream bar, then pull out for a boost.
- **Combos:** slides, close passes and overtakes each add points to a pot and one to the multiplier (up to ×8). It pays out when you stop linking tricks for 4.5 seconds. A crash loses it.
- **Ghost:** your fastest finished run is saved in the browser and rides with you next time.

## On a phone

Touch buttons appear by themselves: arrows on the left, Brake, Tuck and Slide on the right, pause at the top. The rider pushes off alone. Phones get a lighter picture (smaller shadows, less grass), and `tune()` in `src/main.js` lowers the resolution if the game runs slowly. The code is in `src/touch.js`.

## Publish

`./deploy.sh` puts the game live at https://coast-run-longboard.netlify.app (needs the Netlify CLI, signed in). The score sits above the bottom corner to leave room for Netlify's badge.

## Where things are

- `src/track.js`: the road, the land and where every prop goes. Edit `SEGMENTS` to change the course.
- `src/physics.js`: the ride. Every tuning number is in `P` at the top.
- `src/race.js`: rivals (`FIELD` sets how good each one is), slipstream, overtakes. `src/ghost.js`: recording and replaying a run.
- `src/rider.js`: poses the rider from the ride state (`POSES`).
- `src/world.js`: sky, sea, land, plants, signs, cars. `src/main.js`: loop, camera, input, score.
- `blender/build_assets.py`: builds every model from code. To rebuild one:
  `blender -b --factory-startup --python blender/build_assets.py -- rider assets` (or board, wagon, oaks, rocks)

## Checks

- `node --test test/game.test.mjs`: road, props and physics rules
- `node test/drive.mjs`: full autopilot races, printing where and why riders crash
- `node test/shoot.mjs <out dir>`: plays the game in headless Chrome and saves pictures (server must be running)
- `http://localhost:5180/?auto=1`: watch the autopilot

Three.js is in `vendor/` under its MIT licence. Models, textures and sounds are all generated here.
