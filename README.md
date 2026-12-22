# Wortschild

A web app for learning German words. It opens from a link, works offline after the first visit, and needs no login. "Wortschild" (word sign) is a working title.

This is Phase 0: 100 A1 words, five words a day and a searchable word list. Flashcards with spaced repetition and saved progress come in Phase 1.

## Put it online

1. On GitHub, create a **public** repository, for example `german-app`. The free plan publishes websites from public repositories only.
2. Upload every file in this folder to the `main` branch, including the `.github` folder.
3. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
4. Open **Actions > Publish the app > Run workflow**.

The app is then at `https://YOUR-USERNAME.github.io/german-app/`. After that, every change to `main` is tested and published automatically.

## Run it on a computer

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

`npm test` checks the app rules, and `npm run build` makes the published version.

## Change the words

Edit `pipeline/a1_seed.csv`, then rebuild the lesson file. Needs Python 3.10 or newer.

```
pip install pytest
pip install --no-deps german-nouns==1.2.5
python pipeline/build_content.py
python -m pytest pipeline
```

The list holds each word, its meaning and its topic. Articles and plurals come from the open data, and the build stops if they are unclear.

## Where things are

| Folder | Contents |
|---|---|
| `src/screens` | Today, Words and Settings |
| `src/words.ts` | Rules for choosing and finding words |
| `src/content.ts` | Loads and checks the lesson file |
| `pipeline` | Python that builds the lesson file |
| `public/content` | The lesson file the app downloads |
| `.github/workflows` | Automatic testing and publishing |

## Credits

- Articles and plurals: [german-nouns](https://github.com/gambolputty/german-nouns) by Gregor Weichbrodt, from Wiktionary, CC BY-SA 4.0. The lesson file `public/content/a1.json` is therefore shared under CC BY-SA 4.0 too.
- Typeface: [Barlow](https://github.com/jpt/barlow) by Jeremy Tribby, SIL Open Font License 1.1.
