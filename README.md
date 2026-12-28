# Rackadabra

Your letters go in, words come out. A small Chrome extension that finds words for Scrabble® and other tile games, in a side panel.

![Rackadabra showing words that build on letters already on the board](docs/store/2-board.png)

- Blanks score 0 and are highlighted in each word.
- Filter letters are **on the board** (green) or **from your letters** (tan). Click one to switch.
- Starts, ends, contains and length. Advanced adds several parts, either/or (`AT/ET/OT`), exact positions and ranges.
- DL and TL squares, the 7-letter bonus, and 8-letter words that need one tile from the board.
- Definitions when you rest the pointer on a word.
- **Read from game** copies your letters from an open playscrabble.com tab, only when you click it.

It works offline, has no tracking and has no access to any site except playscrabble.com. See the [privacy policy](PRIVACY.md).

> **Read from game is unofficial.** The game's terms of service restrict third-party tools and reading data from the game,
> so using it could put a game account at risk. That's your choice: typing your letters works just as well.

## Build it

You need Node.js and the word list, which isn't included: see [data/README.md](data/README.md).

```bash
npm install && npm run build
```

Then open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `release/rackadabra`.

`npm test` runs the tests. Those that need the word list are skipped without it.

## How it works

- `src/engine`: search, scoring and sorting, with no UI. `tests/property.test.ts` checks it against a naive solver.
- `src/form.ts`: input behaviour. `src/sync.ts`: reads the rack. `src/ui`: components.

**Scores** leave out word multipliers and crossing words. Letters already on the board count at face value.

## Licence and credits

The code is under the [MIT licence](LICENSE). That does not cover the word list or its definitions.
The font is [Rubik](https://github.com/googlefonts/rubik), under the [SIL Open Font License](extension/licenses/Rubik-OFL.txt).

Words and definitions: [NASPA Word List 2023](https://scrabbleplayers.org/w/NWL2023), © NASPA.
SCRABBLE® is a trademark of Hasbro, Inc. in the USA and Canada, and of Mattel elsewhere.
Rackadabra is not affiliated with or endorsed by Hasbro, Mattel, NASPA or any game publisher.
