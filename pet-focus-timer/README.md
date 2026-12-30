# Pet focus timer

Design source for a Forest-style focus app where study time cooks meals for a pet, and the pet grows with total focus hours.

`project/` holds one `.dc.html` file per screen, plus `canvas.json`, which lays them out on the design canvas. The files run inside that canvas and don't open on their own in a browser.

- `Main`: playable prototype that joins the screens
- `Choose`, `Home`, `Focus`, `Fed`, `GaveUp`, `Growth`, `Stats`: the screens
- `Lineup`: every pet at every growth stage
- `Pet`, `Food`, `Bowl`, `Nav`: shared parts

Hours and session numbers in the screens are sample data.
