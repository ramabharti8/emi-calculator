# Loan EMI Calculator

A small, self-contained React component that calculates the monthly EMI (Equated Monthly Instalment), total interest and total payable amount for a loan.

## Features

- **Inputs:** loan amount, annual interest rate and tenure (switchable between years and months; the value is converted when you switch).
- **Validation:** required fields, numeric format, sensible ranges, whole-number tenure. Errors are shown inline once a field has been visited, so users aren't interrupted mid-typing.
- **Outputs:** monthly EMI, total interest, total payable, a principal-vs-interest split bar, and an optional year-by-year amortisation table.
- **Live results:** values update as you type; no submit button needed.
- **Accessible:** labelled inputs, `aria-invalid` / `aria-describedby` for errors, a polite live region for results, keyboard-friendly controls.
- **Responsive with dark mode**, styled with scoped CSS variables so it drops into any page.
- **Tested:** unit tests for the maths and validation, plus component tests with Testing Library.

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm test         # run the test suite
npm run build    # production build in dist/
```

Requires Node.js 18 or later.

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
├── App.jsx                     # Demo page
└── main.jsx
```

## Design decisions

- **Logic is separated from UI.** `emi.js` and `validation.js` are plain functions with no React dependency, which keeps them easy to test and reuse (for example on a server or in another framework).
- **Inputs are kept as strings.** This lets the form tell apart "empty", "not a number" and "out of range", and lets users clear a field without it snapping back to `0`.
- **Errors appear on blur, results update live.** Showing "minimum 1,000" while someone is still typing the first digit is noisy, so errors wait until the field is left, while valid results appear immediately.
- **Formatting is locale-aware** through `Intl.NumberFormat`, so switching currency or locale is a prop change.

## Tech stack

React 18 · Vite · Vitest · React Testing Library
