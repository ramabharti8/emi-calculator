# Loan EMI Calculator

A self-contained React component that calculates the monthly EMI (Equated Monthly Instalment), total interest and total payable amount for a loan.

**Live demo:** https://ramabharti8.github.io/emi-calculator/

![EMI calculator screenshot](docs/screenshot.png)

## Features

- **Looks and works like a real calculator.** A 3D handheld device with a glowing LCD display and a number keypad, so it's obvious how to use it at a glance.
- **Three simple steps:** pick a field (tap its row on the display, or the Amount / Rate / Tenure key), enter digits on the keypad, press **=**.
- **Keypad:** digits, `00`, `.`, `⌫` (delete last digit), `C` (clear field), `AC` (reset all), `Yr/Mo` (switch tenure unit and convert the value), and a tall `=` key.
- **Keyboard friendly:** you can also type straight into the display, press Enter to calculate, and use ↑ / ↓ to move between fields.
- **Validation:** required fields, numeric format, sensible ranges and whole-number tenure. Errors appear on the display in red when you press **=**, and the last valid result stays visible.
- **Outputs:** monthly EMI, total interest and total payable on the display. When you change a value, the result dims and shows *"Press = to update"* until you recalculate.
- **"How your EMI is worked out" panel:** a 3D principal-vs-interest donut, the formula with your own numbers plugged in (P, r, n), and an optional year-by-year repayment table.
- **Readable numbers:** amounts use digit grouping (5,00,000) via `Intl.NumberFormat`.
- **Accessible:** real labelled inputs, `aria-invalid` / `aria-describedby` for errors, a live region for results and named keypad buttons.
- **Responsive** down to 320 px wide. All 3D effects are plain CSS (no 3D library), and motion is turned off for users who prefer reduced motion.
- **Tested:** unit tests for the maths, validation and keypad logic, plus component tests with Testing Library.

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm test         # run the test suite
npm run build    # production build in dist/
```

Requires Node.js 18 or later.

## Deployment

Every push to `main` runs the tests, builds the app and publishes it to GitHub Pages through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). A failing test stops the deploy.

## Usage

```jsx
import EmiCalculator from './components/EmiCalculator.jsx';

<EmiCalculator
  currency="INR"                 // any ISO 4217 code, e.g. "USD"
  locale="en-IN"                 // used for number formatting
  defaultValues={{ amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' }}
  onCalculate={(result) => console.log(result)} // fired on "=": { principal, annualRate, tenureMonths, emi, totalInterest, totalPayment } or null
/>
```

All props are optional.

## How the EMI is calculated

The standard reducing-balance formula:

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
```

| Symbol | Meaning |
| ------ | ------- |
| `P` | Principal (loan amount) |
| `r` | Monthly interest rate = annual rate ÷ 12 ÷ 100 |
| `n` | Tenure in months |

When the rate is 0%, the EMI is simply `P / n`.

- **Total payable** = EMI × n
- **Total interest** = Total payable − P

Calculations use full precision; rounding happens only when values are displayed. Lenders typically round the EMI to the nearest rupee and adjust the final instalment, so real statements can differ by a few rupees.

## Validation rules

| Field | Rule |
| ----- | ---- |
| Loan amount | Required, positive number, 1,000 – 10,00,00,000 (commas allowed) |
| Interest rate | Required, 0 – 50 % p.a. (decimals allowed) |
| Tenure | Required, whole number, 1 – 40 years or 1 – 480 months |

## Project structure

```
src/
├── components/
│   ├── EmiCalculator.jsx       # Calculator device + explanation panel
│   ├── EmiCalculator.css       # Scoped styles (CSS variables, CSS 3D)
│   └── EmiCalculator.test.jsx  # Component tests
├── lib/
│   ├── emi.js                  # Pure EMI + amortisation functions
│   ├── emi.test.js
│   ├── validation.js           # Pure input validation
│   └── validation.test.js
├── App.jsx                     # Demo page (hero + animated 3D background)
└── main.jsx
```

## Design decisions

- **Logic is separated from UI.** `emi.js` and `validation.js` are plain functions with no React dependency, which keeps them easy to test and reuse (for example on a server or in another framework).
- **Inputs are kept as strings.** This lets the form tell apart "empty", "not a number" and "out of range", and lets users clear a field without it snapping back to `0`.
- **A calculator metaphor for clarity.** Everyone knows how a calculator works, so the UI borrows that model: choose, type, press **=**. Results only change on **=**, which makes cause and effect obvious, and a "Press = to update" hint covers the in-between state.
- **Show the working.** The explanation panel plugs the user's own numbers into the formula, so a reviewer can verify the result by hand.
- **Keypad edits are pure functions.** `applyKey()` decides what each key does to a value and is unit-tested on its own; state updates are functional, so fast taps never read an outdated value.
- **3D effects use CSS only.** Transforms, layered SVG and shadows give depth without pulling in a WebGL library, keeping the bundle small (about 50 KB gzipped).
- **Formatting is locale-aware** through `Intl.NumberFormat`, so switching currency or locale is a prop change.

## Tech stack

React 18 · Vite · Vitest · React Testing Library
