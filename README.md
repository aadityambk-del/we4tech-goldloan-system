<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/banner-light.svg">
  <img src="docs/banner-dark.svg" width="100%" alt="Taraju. Know before your gold is at risk. A chart draws a ₹95,000 loan against 9 grams of gold: Taraju warns 49 days before the gold stops covering the loan.">
</picture>

Families pledge gold for a loan. If the gold price falls far enough, the bank can ask for more money or sell the gold, even when every payment was made on time. Most people find out from a letter.

**Taraju** (तराजू, a weighing scale) checks the loan against the gold price every day, says **Safe**, **Careful** or **Act now** in plain words, and shows how much to pay. It works in English, Hindi, Marathi and Gujarati, and can read the page aloud.

**Live site: [taraju-five.vercel.app](https://taraju-five.vercel.app)**. The landing page and live gold prices work there. Sign-in and accounts are not connected online yet, so [run it on your computer](#run-it) to try those.

[See it](#a-scale-you-can-drag) | [Run it](#run-it) | [How the check works](#how-the-check-works) | [Bank and government side](#bank-and-government-side) | [Privacy](#accounts-and-privacy) | [Limits](#what-it-does-not-do)

## A scale you can drag

The first screen is a weighing scale. One side is the loan your gold can cover, the other is the loan itself. The heavier side sinks and its figures get bolder, so the answer is clear before anyone reads a word. Drag through the past year of real gold prices to see it tip, or type in your own gold and loan.

<img src="docs/scale.gif" width="100%" alt="Recording of the first screen in dark mode. A pointer drags back through a year of gold prices, and a beam tips between what the gold can cover and an ₹84,500 loan.">

Everything on the first screen follows the same day. Drag the copper chart, and the scale tips, the rings turn and the calendar moves with it.

- **The copper chart** shows how far gold has fallen from the year's high.
- **The rings** show how much of the loan limit is used, how the price compares with the year's high, and how many days the loan was safe.
- **The calendar** colours each trading day by what that day's price meant for the loan. Press a day to weigh the loan on it.

The scale, rings and calendar are also on the **My gold** page, for your own loan.

## The problem in one scroll

Below the scale, a chart moves as you scroll: someone borrows, gold falls, the gold stops covering the loan, and an early warning changes the ending. The loan is an example. The gold prices are real, from August to December 2026.

<img src="docs/story.gif" width="100%" alt="Recording of the landing page. As the page scrolls, the gold line falls towards the loan line, crosses it, and then three payments keep the loan within the limit.">

## For the person with the loan

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/languages-light.png">
  <img src="docs/languages-dark.png" width="100%" alt="The same loan on four phones, in English, Hindi, Marathi and Gujarati, each saying the gold is safe at this price.">
</picture>

| When | What Taraju does |
| --- | --- |
| **Before the loan** | Shows what the gold is worth, a safer amount to borrow, and which of three offers costs least |
| **During the loan** | Checks the loan against the gold price, tests a price fall with a slider, and plans small payments |
| **If a letter comes** | Reads a photo of the letter, compares the bank's figure with its own, and writes a reply |
| **After repaying** | Compares each piece's weight with the saved weight, and works out what a late return or a sale should pay |

Loan slips can be photographed instead of typed. You check every number before it is used.

### A report to take to the bank

One press makes a dated, numbered report from the saved loan. It has a short part for the customer and a detailed part for the officer, with charts. Print it, save it as a PDF, or share it.

<p align="center"><img src="docs/report.png" width="640" alt="First page of a Taraju report, with the customer's summary, the loan figures and a chart."></p>

## Bank and government side

An officer sees which shared loans are past the limit, tests what a price fall would do, and warns each customer in the customer's own language. The message appears on the customer's screen within a few seconds.

<img src="docs/warning.gif" width="100%" alt="Recording of two screens. On the left, a bank officer warns a customer whose loan is past the limit. On the right, it appears on the customer's phone.">

- **Banks** see only the loans customers choose to share with them. They send warnings and agree to payment plans.
- **Government staff** see complaints people send, and loan totals by district without names.

In the officer's view, every loan is one dot. Moving the price slider shows which dots cross the limit. The page also explains what each side gets, and lists what is still needed before real use.

The people and banks in these pictures are test accounts.

## How the check works

There is no AI in the money maths. It is fixed arithmetic, covered by tests:

```text
gold value   = grams × (karat ÷ 24) × price of 24K gold
loan limit   = gold value × 85%, 80% or 75%, depending on the loan
to pay now   = loan − loan limit, when the loan is larger
```

| Status | Meaning |
| --- | --- |
| **Safe** | Gold can fall 10% or more before the limit |
| **Careful** | Less than 10% of room is left |
| **Act now** | The loan is past the limit, and the bank may ask for money |

- **Rules.** The limits follow the [RBI rules on lending against gold, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12859): 85% up to ₹2.5 lakh, 80% up to ₹5 lakh, 75% above. Older loans, and loans with no date, use 75%. Business loans follow the lender's own policy, so 75% is assumed.
- **Which price.** As in the RBI rules, the check uses the lower of the last daily price and the 30-day average.
- **Where prices come from.** The live price is from [gold-api.com](https://gold-api.com) and past days are from [currency-api](https://github.com/fawazahmed0/exchange-api). Both are world prices with India's import duty added and no GST, so a jeweller's rate will differ. You can type in your bank's price instead.

## Run it

You need a recent [Node.js](https://nodejs.org). It was built and tested on version 26. No database or keys to set up.

```bash
git clone https://github.com/aadityambk-del/we4tech-goldloan-system.git
cd we4tech-goldloan-system
npm install
npm run dev
```

Open <http://localhost:5180>.

**Try the whole loop**

1. Open **For banks and government**, choose **I am new here**, and make a bank account. The staff code is in `.data/staff-code.txt`, created the first time the app runs.
2. In a private window, make a customer account and add a loan.
3. On **My gold**, share the loan with your bank.
4. Back in the bank window, move the price slider to see who would be affected, and press **Warn**.

| Command | What it does |
| --- | --- |
| `npm start` | Builds the app and serves the finished version |
| `npm test` | Runs the unit tests: loan maths, prices, slip reading, reports, accounts |
| `npm run prices` | Refreshes the saved year of gold prices |
| `npm run reset-pin -- <mobile> <new PIN>` | Gives someone a new PIN |

**Put it online**

`vercel.json` and `api/` are set up for Vercel. Accounts need a [Turso](https://turso.tech) database there, with three settings: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `TARAJU_STAFF_CODE`.

## Accounts and privacy

- People sign in with a mobile number and a 6 digit PIN. PINs are stored only as salted hashes, and five wrong tries lock the account for 15 minutes.
- On your computer, accounts live in one SQLite file in `.data`, which is never committed.
- Photos of slips and letters are read on the device and are not uploaded. Photos you attach to a payment or a gold piece are saved in your account.
- Anyone can delete their account, with everything in it.

## Built with

React, TypeScript and Vite, with the [Astryx](https://www.npmjs.com/package/@astryxdesign/core) components. Charts use TradingView Lightweight Charts, Recharts and a hand-drawn canvas for the landing story. The scale is plain HTML and CSS moved by a small spring. Tesseract.js reads the photos. The server is plain Node.js with SQLite, through libSQL.

```text
server/         accounts, sessions and saved loans
api/            the same server, for Vercel
src/landing/    the first screen and the scrolling story
src/market/     the scale, the year of prices and the charts
src/borrower/   the customer's pages
src/office/     the bank and government pages
src/report/     the bank report
src/lib/        loan maths, prices, languages, slip reading
tools/          browser tests, price refresh, README pictures
```

## Design

- **Colour has a job.** Copper is danger, yellow is gold or a warning, and green is safe or better.
- **Dark and light.** The site opens in black. One press switches it to light.
- **Type.** [Archivo](https://fonts.google.com/specimen/Archivo) for English and figures, Noto Sans for Hindi, Marathi and Gujarati.
- **Motion.** It follows real prices or your own hand, and switches off for people who ask their device for less movement.
- **Photograph.** The goldsmith on the landing page is a public domain picture from Wikimedia Commons, credited in the site footer.

## What it does not do

- It is a student prototype for the We4Tech 6.5 hackathon, not a bank or government website, and it is not connected to either.
- It does not check by SMS that a mobile number belongs to the person.
- Its figures are estimates. The lender's own calculation decides what is owed.
- The Hindi, Marathi and Gujarati have not yet been checked by native speakers.
