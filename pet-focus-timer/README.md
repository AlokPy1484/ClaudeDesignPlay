# Pet focus timer

Design source for a Forest-style focus app where study time cooks meals for a pet, and the pet grows with total focus hours.

Every screen comes in three sizes: mobile (390 x 844), iPad portrait (834 x 1194, files ending in `Pad`) and laptop (1440 x 900, files ending in `Lap`).

## project/

One `.dc.html` file per screen, plus `canvas.json`, which lays them out on the design canvas. The files run inside that canvas and don't open on their own in a browser.

- `Timer`: the timer page, with the circular dial and the 3D pet. `TimerRun` shows it mid-session
- `Main`: playable prototype that joins the screens
- `Choose`, `Fed`, `GaveUp`, `Growth`, `Stats`: the other screens
- `Lineup`: every pet at every growth stage
- `Pet`, `PetFlat`, `Food`, `Nav`, `NavSide`: shared parts. `PetFlat` shows when 3D isn't available
- `pet3d.js`: the 3D pets, built from `source/pet3d.src.js` with three.js (MIT)

Hours and session numbers in the screens are sample data.

## source/

`pet3d.src.js` holds the 3D pets and their movements. `gen.py` writes the screens, reusing some parts of `gen_v1.py`. To rebuild `project/`:

    cd source && npm install && npm run build
