# Musings

Make a hip hop beat, play piano or guitar chords over it, and freestyle with Hinglish rhyme suggestions.

    npm install
    npm run dev      # try it locally
    npm test
    npm run build    # writes dist/, which any static host can serve

- Ready beats are in `src/music/readyBeats.ts`. To drop one, delete its entry.
- Sounds are in `public/sounds/`: `core.json` loads first, `keys.json` holds the instruments for Keys. Credits are in `CREDITS.md`.
- Rhymes are in `src/domain/hinglish/`. `npm run lab` builds a small page for trying them alone.
- Screens are laid out for a phone below the width set in `src/App.tsx`: Rap, Beats and Jam. Laptops also get the studio.
