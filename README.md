# Loan EMI Calculator

A self-contained React component that calculates the monthly EMI (Equated Monthly Instalment), total interest and total payable amount for a loan.

**Live demo:** https://ramabharti8.github.io/emi-calculator/

![EMI calculator screenshot](docs/screenshot.png)

## Features

- **Inputs:** loan amount, annual interest rate and tenure, each with a text field and a synced slider. Tenure switches between years and months, and the value is converted when you switch.
- **Validation:** required fields, numeric format, sensible ranges, whole-number tenure. Errors are shown inline once a field has been visited, so users aren't interrupted mid-typing.
- **Outputs:** monthly EMI, total interest, total payable, a 3D principal-vs-interest donut chart, and an optional year-by-year amortisation table.
- **Readable numbers:** the loan amount is shown with digit grouping (e.g. 5,00,000) once you leave the field.
- **Live results:** values update as you type; no submit button needed.
- **Accessible:** labelled inputs, `aria-invalid` / `aria-describedby` for errors, a polite live region for results, keyboard-friendly controls.
- **Clean, modern look:** a single card split into inputs and results, thin dividers instead of boxes, an extruded 3D donut chart, raised slider handles and button, over an animated perspective-grid background. Built with plain CSS 3D transforms (no 3D library); motion is switched off for users who prefer reduced motion.
- **Responsive** down to 320 px wide, styled with scoped CSS variables so it can be re-themed.
- **Tested:** unit tests for the maths and validation, plus component tests with Testing Library.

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
  onCalculate={(result) => console.log(result)} // { principal, annualRate, tenureMonths, emi, totalInterest, totalPayment } or null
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
│   ├── EmiCalculator.jsx       # UI component
│   ├── EmiCalculator.css       # Scoped styles (CSS variables, dark mode)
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
- **Errors appear on blur, results update live.** Showing "minimum 1,000" while someone is still typing the first digit is noisy, so errors wait until the field is left, while valid results appear immediately.
- **3D effects use CSS only.** Transforms, layered SVG and shadows give depth without pulling in a WebGL library, keeping the bundle small (about 50 KB gzipped).
- **Formatting is locale-aware** through `Intl.NumberFormat`, so switching currency or locale is a prop change.

## Tech stack

React 18 · Vite · Vitest · React Testing Library
