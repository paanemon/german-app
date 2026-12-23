# Wortschild

A web app for learning German from A1 to B1. It opens from a link, works offline after the first visit, and needs no login. "Wortschild" (word sign) is a working title.

**Open it:** https://paanemon.github.io/german-app/

## What is in it

- 24 modules, eight each for A1, A2 and B1. Every module has grammar, words, practice, reading and writing.
- 454 words. Articles and plurals come from open Wiktionary data.
- Progress, writing drafts and backups, all kept in your own browser.

The lessons were written with AI and have not been checked by a German teacher.

## Publish changes

Every change to the `main` branch is tested and published automatically. Progress is under **Actions**.

## Run it on a computer

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

`npm test` checks the app rules, and `npm run build` makes the published version.

## Change the lessons

Edit the files in `pipeline/modules`, then rebuild. Needs Python 3.10 or newer.

```
pip install pytest pyyaml
pip install --no-deps german-nouns==1.2.5
python pipeline/build_content.py
python -m pytest pipeline
```

In the lesson files, `of:` lists the options with the right answer first. The app shuffles them. The build stops if an article is unclear, a word appears twice or an exercise is incomplete.

## Where things are

| Folder | Contents |
|---|---|
| `src/screens` | Today, Learn, the five lesson parts, Words and Settings |
| `src/practice.ts` | Builds the questions and checks answers |
| `src/progress.ts` | Saves progress in the browser |
| `src/content.ts` | Loads and checks the lesson files |
| `pipeline/modules` | The lessons, one file per level |
| `public/content` | The lesson files the app downloads |
| `.github/workflows` | Automatic testing and publishing |

## Design

Theme: a train route. Levels are lines and modules are stops, because the main thing to see is how far you have come. Yellow marks only where you are and the next step. German text sits on white panels, which are easier to read.

## Credits

- Articles and plurals: [german-nouns](https://github.com/gambolputty/german-nouns) by Gregor Weichbrodt, from Wiktionary, CC BY-SA 4.0. The lesson files in `public/content` are therefore shared under CC BY-SA 4.0 too.
- Typefaces: [Archivo](https://github.com/Omnibus-Type/Archivo) by Omnibus-Type, SIL Open Font License 1.1.
