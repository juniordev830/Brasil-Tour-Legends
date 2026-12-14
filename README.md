# Francis Tour Legends

Francis Tour Legends is a small, independent browser game about racing a 21-stage Grand Tour. The 2026 edition's stage start and finish towns provide the route framework; distances and terrain profiles are simplified for gameplay. The game is not affiliated with the official Tour de France organization.

## Play

Open `index.html` in a modern browser. No installation, build step, or server is required. Progress is saved in the browser's local storage.

At each of the four sectors in a stage, choose to **save energy**, **hold a steady pace**, or **attack**. Your decisions affect stage time, energy, and fatigue. Energy carries between stages, with additional recovery after the two rest days. Finish all 21 stages to see your final general classification.

## Stages

The route follows the 2026 edition's start and finish towns, from Barcelona to Paris. The stage distances and profiles shown in the game are simplified gameplay values and are not an official route guide.

## Project status

This repository contains the first playable browser prototype. It is built with plain HTML, CSS, and JavaScript.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

## Sporting rules (2026)

The [2026 ASO regulations](https://storage-aso.lequipe.fr/ASO/cycling_tdf/tdf26-reglement.pdf), articles 22–26, guide this prototype: official stage coefficients, finish bonuses, finish and intermediate points scales, climbing points, time cuts, youth eligibility (fictional rider birth years), and the three-best-times team standings. Two fictional teams of three riders are simulated. The opening team time trial uses individual sector scores and provisional jersey leaders; the team riding dynamics are not modeled. Road races use one representative sprint and at most one representative climb per stage, rather than actual checkpoint locations. Commissaire exceptions, exact photo-finish ties, full peloton, jersey wearing priority, combativity and penalties are not yet modeled. The first stage is a team time trial and the sixteenth an individual time trial. The updated save key starts a new competition without overwriting the original save.

Run the rules tests with `node rules.test.js`. No dependencies required.

## UCI Copa — Brasil MTB

Open `copa.html` for the independent fictional national MTB championship inspired by [Brasil Ride](https://www.brasilride.com.br/conheca-a-brasil-ride/). It includes 27 UFs, seven stages per event, solo and duo categories, energy/fatigue, cumulative times, recovery, and a local championship points table. Locations are geographic inspiration, not official trails or licensed events; distances, elevation, riders and points are invented. World expansion remains planned. Original road-race game and its visuals are preserved. Run `node mtb.test.js` for engine tests.
