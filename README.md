# Фонарь

A browser game that teaches physics in the order of the open textbook OpenStax Physics: a child with a lantern, a night
forest, and puzzles that only physics solves. It is played at https://doossee.github.io/fonar/.

```bash
npm install
npm run dev      # http://localhost:5180
npm test
./publish.sh     # tests, builds and publishes the present commit
```

- `src/night/` is the game: the physics of each task next to its test, `look/` draws it.
- `src/bring.js` loads the game in the built page while the lantern on it burns brighter.
- `public/licences.txt` holds the licences of the engine and the typefaces, `public/card.jpg` is the picture of the link.
- `chapters.html` and `src/chapters/` are the first version in 3D. It is not published.

The page is the branch `gh-pages` of this private repository (Settings, Pages), which needs GitHub Pro. `noindex` in the
head of `index.html` keeps the page out of the search engines; take it out when everybody may find the game.

To put an earlier version back: `git checkout <commit>`, `npm ci`, `./publish.sh`, then `git checkout main`, `npm ci`.
