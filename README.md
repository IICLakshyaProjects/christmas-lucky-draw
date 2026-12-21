# 🎄 Christmas Lucky Draw

A digital lucky draw for the Christmas celebration on **22 December 2026**, built with Next.js. It runs fully in the browser: no database, no backend and no internet needed once it's running.

## Run it

```bash
npm install
npm run build
npm start          # → http://localhost:3000
```

(`npm run dev` works for development.)

## Two screens

| URL | What it is |
|---|---|
| `/` | **Draw screen** for the projector. It shows only the lucky draw and the winner announcement. |
| `/admin` | **Admin panel** for adding employees, draw settings (title, winners per draw, repeat winners, sound) and the winners log. |

Open both in the same browser, for example the admin panel on the laptop and the draw screen in a second window on the projector. Changes made in the admin panel appear on the draw screen right away.

## Features (mapped to the request)

| Requirement | How it's handled |
|---|---|
| 1. Participant list | Upload a CSV, paste rows straight from Excel/Google Sheets, or add names one by one. Duplicates (same Employee ID, or same name when there's no ID) are skipped. You can search and remove rows. |
| 2. Digital draw | An animated Santa stands next to his sack of gifts (names are not shown on screen). On **Start**, he digs around in the sack, pulls out a gift, and the gift flies to the centre of the screen. |
| 3. Winner selection | Choose **1 or 2 winners** per draw in the admin panel. |
| 4. Announcement | The gift shakes, the lid pops off, and the winner's card rises out of it: a full-screen "Congratulations!" card with the winner's **Name, Employee ID and Business Unit**, plus confetti and a fanfare. |
| 5. Fair selection | Winners are picked with `crypto.getRandomValues` (a cryptographically secure generator), using unbiased rejection sampling and a Fisher–Yates shuffle (`lib/random.ts`). The winner is fixed the moment **Start** is pressed. The animation is only for show and has no effect on the result. |

Extras:
- **Previous winners can't win again** (on by default; you can turn it off).
- **One winner per business unit** (on by default): once someone wins, nobody else from their business unit can be drawn, and a 2-winner draw always picks from two different units. Employees with no business unit are not restricted.
- **Winners log** with time and pool size for every round, exportable to CSV.
- Data is saved in the browser, so an accidental refresh mid-event loses nothing.
- Sound effects are generated in code, so there are no audio files. They can be muted.

## CSV format

```
Name,Employee ID,Business Unit
Anjali Menon,EMP1001,Finance
```
The header row is optional. Common header variants are recognised (`Emp ID`, `Employee Code`, `BU`, `Department`, …), and the columns can be in any order when a header is present. To use an `.xlsx` file, save it as CSV, or copy the cells and paste them into the box. A sample file is in `public/sample-participants.csv`.

## Keyboard shortcuts (draw screen)

| Key | Action |
|---|---|
| **Space / Enter** | Start the draw → next draw |
| **F** | Toggle fullscreen |

## Event-day checklist

1. Run the app on the laptop that will drive the event screen, and use **the same browser** for rehearsal and the live event (data is stored per browser).
2. Load the final participant list and check the count.
3. Rehearse a couple of draws on the projector, at full screen and with sound through the venue speakers.
4. **Admin → Reset winners** to clear the rehearsal results.
5. Live: open `/` on the projector → **F** for fullscreen → **Space** to draw.
6. After the event: **Export CSV** from the winners log for records.
# christmas-lucky-draw
