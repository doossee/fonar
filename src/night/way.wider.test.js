// The whole way with another table of widths: every place has to start, to be played and to end as it does with the real one.
globalThis.longerWay = { start: 37, meet: 9.3, forest: 4.1, haul: 21.7, sling: 0.45, clock: 13, beam: 6.6, couple: 17.25 }
for (const name of ['way', 'sim', 'nights', 'places/meet', 'places/cart', 'places/drop', 'places/weight', 'places/haul', 'places/winch', 'places/push', 'places/throw', 'places/sling', 'places/slope', 'places/clock', 'places/wheel', 'places/beam', 'places/star', 'places/couple', 'places/drum']) await import(`./${name}.test.js`)
