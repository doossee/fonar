// See way.wider.test.js. Here everything begins far to the left, and places with a plain end get longer too.
globalThis.longerWay = { start: -61.3, belts: 2.35, forest: 5.6, winch: 8.9, push: 3.3, slope: 7.7, swing: 1.85, beam: 12, couple: 0.7 }
for (const name of ['way', 'sim', 'nights', 'places/meet', 'places/cart', 'places/drop', 'places/weight', 'places/haul', 'places/winch', 'places/push', 'places/throw', 'places/sling', 'places/slope', 'places/clock', 'places/wheel', 'places/beam', 'places/star', 'places/couple', 'places/drum']) await import(`./${name}.test.js`)
