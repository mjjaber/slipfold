# Slipfold

**Play it:** https://mjjaber.github.io/slipfold/

A momentum time trial in floating dark space, for phones, computers and gamepads. It runs in the browser and needs no installation and no build step.

**The goal:** light all 38 lights in 11 regions, then fly through the turning cube at the far end, as fast as you can. Reaching the end is easy. Lighting everything, quickly, is not.

## How it flies

- **Fly.** In the air you steer across your flight. Speed along it comes from slopes, walls and gates, and nothing caps it but thin air.
- **Kick.** Pushes you off whatever you touch. Right on the hit, it gives back the speed the hit would take.
- **Heavy.** Half as heavy again while you hold it. Hold it downhill, let go uphill.
- **Slip.** Moves you along W, the fourth axis, to the other side. Every solid has a stretch along W, and only collides with you while you are inside it. An outline means it is over there. Gravity is weaker on the far side.

| Gate | What it does |
| --- | --- |
| Cyan, turn | Your flight turns with the gate: angle in, angle out |
| Violet, slip | Same place, same speed, other side |
| Orange, convert | Falling becomes forward, forward becomes rising |
| Gold, keep | All your speed, in the direction you look |
| Green, gravity | Changes what is down, or takes it away |
| Pink, invert | Falling becomes rising |

## Controls

| | Touch | Keyboard and mouse | Gamepad |
| --- | --- | --- | --- |
| Fly | left thumb | W A S D | left stick |
| Look | drag on the right | mouse | right stick |
| Kick, rise without gravity | Kick | Space or left button | A |
| Heavy, sink without gravity | Heavy | Left Shift | trigger |
| Slip | Slip | F or right button | X or B |
| Roll without gravity | round arrows | Q and E | bumpers |
| Back to checkpoint | round arrow at the top | R | Back |

Keys, camera, touch layout, look speed, effects and sound can all be changed in the settings.

## How it is built

The simulation knows nothing about the screen. It runs at a fixed 120 steps a second, and the same inputs always give the same flight.

| File | Job |
| --- | --- |
| `site/js/sim.js` | Movement, gravity, gates. All tuning values are in `TUNE`, all gate types in `GATES` |
| `site/js/shapes.js` | The solids, as exact distance functions with a stretch along W |
| `site/js/run.js` | One attempt: clock, lights, checkpoints, finish |
| `site/js/build.js`, `site/js/maps/` | Tools for making maps, and the maps |
| `site/js/view.js`, `mesh.js` | Everything seen |
| `site/js/input.js`, `audio.js`, `menu.js`, `main.js` | Controls, sound, screens, and the loop that joins them |

Start it with any static server, for example `python3 -m http.server 8140 -d site`.

## Tests

`tools/all.sh` runs every test of the simulation in a few seconds. A test pilot, which only has the player's own controls, flies each stretch, the plain way to the finish, and a run with all 38 lights. A second one plays like a beginner with one thumb who never touches the camera. `tools/play.cjs` plays in a real browser with real touches.

## Made with

[three.js](https://threejs.org) (MIT), the fonts Martian Mono and Instrument Sans (SIL Open Font License, see `site/licenses`). Graphics, music and sounds are made by the code.
