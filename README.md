# Francis Tour Legends

Francis Tour Legends is a small, independent browser game about racing a 21-stage Grand Tour. The 2026 edition's stage start and finish towns provide the route framework; distances and terrain profiles are simplified for gameplay. The game is not affiliated with the official Tour de France organization.

## Play

Open `index.html` in a modern browser with WebGL 2 support to see the animated 3D race scene. No installation, build step, or external library is required. If WebGL 2 is unavailable, the strategy game remains playable without the 3D view. Progress is saved in the browser's local storage.

At each of the four sectors in a stage, choose to **save energy**, **hold a steady pace**, or **attack**. Tactical bonuses and energy recovery respond to the local terrain, and the route profile marks your current position. Intermediate sprints and climbs award points toward the green and polka-dot jerseys; stage finishes also affect the points classification. Your decisions affect stage time, energy, and fatigue. Energy carries between stages, with additional recovery after the two rest days. Finish all 21 stages to see your final general classification.

Older saves without jersey points retain their stage progress and general
classification. If a race was already underway, its jersey standings are
marked as partial. A new Tour starts with complete standings.

## Stages

The route follows the 2026 edition's start and finish towns, from Barcelona to Paris. The stage distances and profiles shown in the game are simplified gameplay values and are not an official route guide.

The peloton includes names of well-known professional cyclists as fictional game characters. Their in-game roles, attributes, and results are simulated and do not represent official performance or endorsement.

## Project status

This repository contains the first playable browser prototype. It is built with plain HTML, CSS, and JavaScript.

## Source layout

- `data/stages.js` contains the 21-stage route and terrain profiles.
- `data/riders.js` contains the simulated rider roster and attributes.
- `game.js` handles race decisions, scoring, saves, and classifications.
- `scene.js` renders the procedural WebGL 2 race scene, expanding the road and landscape ahead as the rider advances.
- `tests/data.test.js` checks the route and rider data contracts.

Run the data checks with `node --test tests/data.test.js`.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
