# Hifz Progress Calculator

A single-page Qur’an memorisation (hifz) calculator that estimates remaining pages, completion date, and daily time for new memorisation and revision. No build step—runs in the browser.

## Features

- **Configurable inputs:** Total pages (default 604), pages already memorised, pages per day, time per page for memorisation and revision, start date
- **Live calculations:** Remaining pages, days to finish, completion date, daily memorisation time, daily revision time, total daily time
- **Progress bar:** Percentage memorised vs remaining
- **Line chart:** Cumulative pages memorised over days (Chart.js)
- **Summary cards:** All key metrics in one place
- **Validation:** No negative values; error when pages per day is 0; warning when daily time exceeds 6 hours
- **Motivational message:** “You will complete the Qur’an in X months and Y days”
- **Time display toggle:** Show times as “Hours & minutes” or “Minutes only”

## How to run

Open `index.html` in a browser (double-click or `open index.html`). No server or build step required. Chart.js is loaded from a CDN, so an internet connection is needed on first load.

## Tech stack

- Vanilla HTML, CSS, and JavaScript (no React, Vue, or Tailwind)
- [Chart.js](https://www.chartjs.org/) (via CDN) for the line chart

## Files

| File        | Purpose                                                |
| ----------- | ------------------------------------------------------ |
| `index.html` | Structure, form inputs, summary cards, progress bar, chart canvas |
| `styles.css` | Layout, deep green / beige / white palette, responsive rules |
| `script.js`  | State, validation, calculations, DOM updates, Chart.js |

## License

Use and modify as you like.
