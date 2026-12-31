# france-trip

A phone travel plan that works offline once it has been opened.

The plan itself is locked: `trip.bin` is encrypted and only opens with the trip code. Everything else here is the empty shell, fonts and maps.

## Updating it

1. Edit the private app (the "France trip" page in Claude). It is the only readable copy. Never add it, or the trip code, to this repository.
2. Run `node tools/build.js <private app folder> <file holding the trip code>`. Always use the same code, or phones that already have the app will be locked out. The build stops if anything private is readable.
3. Commit to `main`, then push it to both branches: `git push origin main main:gh-pages`. GitHub Pages serves `gh-pages`, and phones get the change the next time the app opens online.

Map data © OpenStreetMap contributors, Overture Maps, Natural Earth.
