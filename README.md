# Loan EMI Calculator

[![Test and deploy](https://github.com/ramabharti8/emi-calculator/actions/workflows/deploy.yml/badge.svg)](https://github.com/ramabharti8/emi-calculator/actions/workflows/deploy.yml)

A loan EMI calculator built as a reusable **React** component. It looks and works like a handheld calculator: enter the loan amount, interest rate and tenure on the keypad, press **=**, and it shows your **monthly EMI**, **total interest** and **total payable**. A side panel shows the working step by step, using your own numbers.

### ▶ Live demo: **https://ramabharti8.github.io/emi-calculator/**

![EMI calculator screenshot](docs/screenshot.png)

---

## Contents

1. [What is an EMI?](#1-what-is-an-emi)
2. [Try it yourself: step by step](#2-try-it-yourself-step-by-step)
3. [Keypad and keyboard reference](#3-keypad-and-keyboard-reference)
4. [Example calculations to try](#4-example-calculations-to-try)
5. [How the EMI is calculated](#5-how-the-emi-is-calculated)
6. [Worked example by hand](#6-worked-example-by-hand)
7. [How the yearly breakdown works](#7-how-the-yearly-breakdown-works)
8. [Check the result yourself in Excel or Google Sheets](#8-check-the-result-yourself-in-excel-or-google-sheets)
9. [Input validation](#9-input-validation)
10. [Run the project locally](#10-run-the-project-locally)
11. [Use the component in your own app](#11-use-the-component-in-your-own-app)
12. [Project structure](#12-project-structure)
13. [Design decisions](#13-design-decisions)
14. [Testing and deployment](#14-testing-and-deployment)

---

## 1. What is an EMI?

**EMI (Equated Monthly Instalment)** is the fixed amount you pay the lender every month until the loan is fully repaid. Each EMI has two parts:

- **Interest:** the lender's charge for the money you still owe.
- **Principal:** the part that actually reduces your loan.

Early in the loan most of the EMI goes to interest. As the balance falls, more of each payment goes to principal. The EMI itself stays the same every month.

---

## 2. Try it yourself: step by step

Open the **[live demo](https://ramabharti8.github.io/emi-calculator/)**. It works on desktop and mobile, with nothing to install.

The calculator starts with an example (₹5,00,000 at 8.5% for 5 years) so you can see a result straight away. To enter your own loan:

| Step | What to do | What you'll see |
|:---:|---|---|
| **1** | Press the **AMOUNT** key, or tap the *Loan amount* row on the display. | The row is highlighted and a blinking ▸ marks it as active. |
| **2** | Press **C** to clear it, then type your amount, e.g. `1` `0` `00` `00` `0` for 10,00,000. | The display shows `10,00,000` with digit grouping. |
| **3** | Press **RATE**, then **C**, then type the annual rate, e.g. `1` `0`. | The rate row shows `10 %`. |
| **4** | Press **TENURE**, then **C**, then type the tenure, e.g. `2` `0`. Use **YR / MO** to switch between years and months. | The tenure row shows `20 yr`. |
| **5** | Press the tall **=** key. | The display shows **EMI / month**, **Total interest** and **Total payable**. |
| **6** | Read the **"How your EMI is worked out"** panel. | A 3D chart of principal vs interest, and the formula with your numbers filled in. |
| **7** | *(Optional)* Click **Show yearly breakdown**. | A year-by-year table of principal paid, interest paid and remaining balance. |

> **Good to know**
> - If you change a value, the old result dims and the display says **"Press = to update"**. Results only change when you press **=**, so cause and effect are easy to follow.
> - If a value is missing or out of range, that row turns **red** and explains what's wrong. The last valid result stays on screen.
> - **AC** (red button, top right) resets everything to the starting example.

For the values above (₹10,00,000 at 10% for 20 years), the calculator shows **EMI ₹9,650.22**, **total interest ₹13,16,052** and **total payable ₹23,16,052**.

---

## 3. Keypad and keyboard reference

### Keypad

| Key | Action |
|---|---|
| **AMOUNT / RATE / TENURE** | Choose which field you are editing (the active key glows). |
| **YR / MO** | Switch tenure between years and months. The value is converted (5 yr → 60 mo). |
| **0 – 9** | Type a digit. |
| **00** | Type two zeros at once, which is handy for large amounts. |
| **.** | Decimal point, for amount and rate. Disabled for tenure, which must be a whole number. |
| **⌫** | Delete the last digit. |
| **C** | Clear the active field. |
| **=** | Validate and calculate. |
| **AC** | Reset everything to the starting example. |

### Physical keyboard

| Key | Action |
|---|---|
| Click a display row, then type | Edit that field directly. |
| **Enter** | Calculate (same as **=**). |
| **↑ / ↓** | Move to the previous or next field. |
| **0–9**, **.**, **Backspace**, **Delete**, **Esc** | Digit, decimal, delete, clear field, reset all (when a keypad button has focus). |

---

## 4. Example calculations to try

Enter any of these in the demo and compare your result. Each row was produced by the same functions the app uses.

| Loan amount | Rate (p.a.) | Tenure | **Monthly EMI** | **Total interest** | **Total payable** |
|---:|---:|---:|---:|---:|---:|
| ₹1,20,000 | 0% | 1 yr (12 mo) | ₹10,000.00 | ₹0 | ₹1,20,000 |
| ₹3,00,000 | 12% | 3 yr (36 mo) | ₹9,964.29 | ₹58,715 | ₹3,58,715 |
| ₹5,00,000 | 8.5% | 5 yr (60 mo) | ₹10,258.27 | ₹1,15,496 | ₹6,15,496 |
| ₹8,00,000 | 11% | 7 yr (84 mo) | ₹13,697.95 | ₹3,50,628 | ₹11,50,628 |
| ₹10,00,000 | 10% | 20 yr (240 mo) | ₹9,650.22 | ₹13,16,052 | ₹23,16,052 |
| ₹25,00,000 | 9% | 30 yr (360 mo) | ₹20,115.57 | ₹47,41,604 | ₹72,41,604 |

**Things to notice while experimenting:**

- **A longer tenure means a lower EMI but much more interest.** On the ₹25 lakh home loan, the total interest is almost **twice the amount borrowed**.
- **At 0% interest** the EMI is simply the amount divided by the number of months.
- **A small rate change matters on long loans.** Try ₹25,00,000 for 30 years at 9%, then at 8%, and compare the total interest.

---

## 5. How the EMI is calculated

The calculator uses the standard **reducing-balance** formula that banks use for home, car and personal loans:

```
            P × r × (1 + r)ⁿ
   EMI  =  ───────────────────
              (1 + r)ⁿ − 1
```

| Symbol | Meaning | How it's derived |
|:---:|---|---|
| **P** | Principal: the loan amount | Entered by you |
| **r** | Monthly interest rate (as a decimal) | annual rate ÷ 12 ÷ 100 |
| **n** | Number of monthly instalments | tenure in years × 12, or the months you entered |

From the EMI:

```
Total payable  = EMI × n
Total interest = Total payable − P
```

**Special case:** when the rate is **0%**, the formula would divide by zero, so the calculator uses `EMI = P ÷ n`.

**Precision:** all maths runs at full precision. Values are rounded only for display (EMI to 2 decimals, totals to whole rupees). Lenders usually round the EMI to the nearest rupee and adjust the last instalment, so a bank statement can differ from this by a few rupees.

The code is in [`src/lib/emi.js`](src/lib/emi.js). It's a small pure function with no UI dependency:

```js
const r = annualRate / 12 / 100;
const emi = r === 0
  ? principal / n
  : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
```

---

## 6. Worked example by hand

**Loan:** ₹5,00,000 at 8.5% per year for 5 years.

| Step | Calculation | Result |
|---|---|---:|
| 1. Principal | P | **5,00,000** |
| 2. Monthly rate | r = 8.5 ÷ 12 ÷ 100 | **0.00708333** |
| 3. Instalments | n = 5 × 12 | **60** |
| 4. Growth factor | (1 + r)ⁿ = 1.00708333⁶⁰ | **1.527301** |
| 5. Numerator | P × r × (1 + r)ⁿ = 5,00,000 × 0.00708333 × 1.527301 | **5,409.19** |
| 6. Denominator | (1 + r)ⁿ − 1 = 1.527301 − 1 | **0.527301** |
| 7. **EMI** | 5,409.19 ÷ 0.527301 | **₹10,258.27** |
| 8. Total payable | 10,258.27 × 60 | **₹6,15,496** |
| 9. **Total interest** | 6,15,496 − 5,00,000 | **₹1,15,496** |

These numbers match what the calculator shows, and the side panel repeats steps 2, 3, 7 and 9 with whatever values you enter.

---

## 7. How the yearly breakdown works

Every month:

```
Interest for the month  = Outstanding balance × r
Principal for the month = EMI − Interest for the month
New balance             = Outstanding balance − Principal for the month
```

**First two months of the ₹5,00,000 / 8.5% / 5-year loan:**

| Month | Opening balance | Interest (balance × r) | Principal (EMI − interest) | Closing balance |
|:---:|---:|---:|---:|---:|
| 1 | ₹5,00,000.00 | ₹3,541.67 | ₹6,716.60 | ₹4,93,283.40 |
| 2 | ₹4,93,283.40 | ₹3,494.09 | ₹6,764.17 | ₹4,86,519.23 |

The interest falls a little each month, so more of the same EMI goes to principal. The app adds these monthly figures into yearly totals:

| Year | Principal paid | Interest paid | Closing balance |
|:---:|---:|---:|---:|
| 1 | ₹83,815 | ₹39,285 | ₹4,16,185 |
| 2 | ₹91,223 | ₹31,876 | ₹3,24,962 |
| 3 | ₹99,286 | ₹23,813 | ₹2,25,676 |
| 4 | ₹1,08,062 | ₹15,037 | ₹1,17,614 |
| 5 | ₹1,17,614 | ₹5,485 | ₹0 |

The principal column adds up to exactly ₹5,00,000 and the interest column to ₹1,15,496. The tests check both of these.

---

## 8. Check the result yourself in Excel or Google Sheets

Spreadsheets have a built-in loan-payment function. Paste this into any cell:

```
=PMT(8.5%/12, 60, -500000)
```

It returns **10,258.27**, the same as the calculator. Change the three values (rate, months, amount) to check any of your own loans.

| PMT argument | Meaning | Example |
|---|---|---|
| `rate` | Monthly rate | `8.5%/12` |
| `nper` | Number of months | `60` |
| `pv` | Loan amount, entered as a **negative** number (money received) | `-500000` |

---

## 9. Input validation

Values are checked when you press **=** (or Enter). Each problem is shown in red under the field on the display.

| Field | Rule | Example message |
|---|---|---|
| Loan amount | Required · positive number · ₹1,000 to ₹10,00,00,000 · commas allowed | "Amount must be between 1,000 and 10,00,00,000." |
| Interest rate | Required · 0% to 50% per year · decimals allowed | "Rate must be between 0% and 50%." |
| Tenure | Required · whole number · 1 to 40 years, or 1 to 480 months | "Tenure must be a whole number of years." |

Text such as `abc` or `-5000` gets "Enter a valid positive number." While any field is invalid, the last valid result stays visible, so the display never shows a wrong number.

The rules are in [`src/lib/validation.js`](src/lib/validation.js), separate from the UI.

---

## 10. Run the project locally

**Requirements:** [Node.js](https://nodejs.org/) 18 or later.

```bash
git clone https://github.com/ramabharti8/emi-calculator.git
cd emi-calculator
npm install
npm run dev        # open the URL it prints, e.g. http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server with hot reload |
| `npm test` | Run all unit and component tests once |
| `npm run test:watch` | Re-run tests on every change |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

---

## 11. Use the component in your own app

```jsx
import EmiCalculator from './components/EmiCalculator.jsx';

export default function Page() {
  return (
    <EmiCalculator
      currency="INR"            // any ISO 4217 code, e.g. "USD", "EUR"
      locale="en-IN"            // controls number formatting (5,00,000 vs 500,000)
      defaultValues={{ amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' }}
      onCalculate={(result) => console.log(result)}
    />
  );
}
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `currency` | string | `"INR"` | Currency used for formatting |
| `locale` | string | `"en-IN"` | Locale used for digit grouping |
| `defaultValues` | object | ₹5,00,000 · 8.5% · 5 yr | Starting values (strings) and `tenureUnit` (`"years"` or `"months"`) |
| `onCalculate` | function | none | Called on **=** with `{ principal, annualRate, tenureMonths, emi, totalInterest, totalPayment }`, or `null` if inputs are invalid |

The maths can also be used on its own, without React:

```js
import { calculateEmi, yearlySchedule } from './lib/emi.js';

calculateEmi({ principal: 500000, annualRate: 8.5, tenureMonths: 60 });
// → { emi: 10258.27…, totalPayment: 615496.2…, totalInterest: 115496.2… }
```

---

## 12. Project structure

```
emi-calculator/
├── .github/workflows/deploy.yml   # CI: test → build → deploy to GitHub Pages
├── docs/screenshot.png            # Image used in this README
├── index.html                     # HTML entry, fonts
├── src/
│   ├── components/
│   │   ├── EmiCalculator.jsx      # Calculator device, keypad, explanation panel
│   │   ├── EmiCalculator.css      # Scoped styles (CSS variables, CSS 3D)
│   │   └── EmiCalculator.test.jsx # Component + keypad tests
│   ├── lib/
│   │   ├── emi.js                 # EMI formula + yearly amortisation (pure functions)
│   │   ├── emi.test.js
│   │   ├── validation.js          # Input rules and error messages (pure functions)
│   │   └── validation.test.js
│   ├── App.jsx                    # Demo page: heading, 3 steps, animated background
│   ├── index.css                  # Page background and layout
│   └── main.jsx                   # React entry point
├── package.json
└── vite.config.js                 # Vite + Vitest configuration
```

---

## 13. Design decisions

- **A calculator metaphor for clarity.** Everyone knows how a calculator works, so the UI follows that model: choose a field, type, press **=**. Results only change on **=**, which makes cause and effect obvious, and the "Press = to update" hint covers the in-between state.
- **Show the working.** The explanation panel puts the user's own numbers into the formula, so anyone can check the result by hand or in a spreadsheet.
- **Logic is separate from the UI.** `emi.js`, `validation.js` and the keypad's `applyKey()` are plain functions, which makes them easy to test and reuse elsewhere.
- **Inputs are stored as strings.** This lets validation tell "empty", "not a number" and "out of range" apart, and lets a field be cleared without snapping back to 0.
- **Keypad updates use the latest state.** Each key press updates state with a function of the previous value, so fast tapping never reads an outdated number.
- **Accessible by default.** The display rows are real labelled `<input>`s, errors are linked with `aria-describedby`, results are in a live region, and every keypad button has a name.
- **3D with CSS only.** Transforms, layered SVG and shadows create the depth without a WebGL library, keeping the bundle around 50 KB gzipped. Motion is turned off for users who prefer reduced motion.
- **Locale-aware formatting** through `Intl.NumberFormat`, so changing currency or number style is a single prop.

---

## 14. Testing and deployment

**Tests** (Vitest + React Testing Library): 38 tests covering

- the EMI formula against known bank values, the 0% case and invalid input;
- the yearly schedule, which must repay the loan exactly and match the totals;
- every validation rule;
- keypad behaviour: digits, `00`, `.`, delete, clear, AC, unit switch, Enter, error display, and "Press = to update".

**Deployment:** every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which installs dependencies, runs the tests, builds, and publishes to GitHub Pages. A failing test stops the deploy.

---

**Tech stack:** React 18 · Vite · Vitest · React Testing Library · GitHub Actions · GitHub Pages
