/**
 * Core EMI maths. Kept free of React so it can be unit-tested and reused.
 *
 * Standard reducing-balance formula:
 *   EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * where
 *   P = principal, r = monthly interest rate (annual % / 12 / 100), n = tenure in months.
 * When r = 0 the formula degenerates to P / n.
 */

/**
 * @param {{ principal: number, annualRate: number, tenureMonths: number }} input
 * @returns {{ emi: number, totalPayment: number, totalInterest: number }}
 */
export function calculateEmi({ principal, annualRate, tenureMonths }) {
  if (!(principal > 0) || !(tenureMonths > 0) || !(annualRate >= 0)) {
    throw new RangeError('principal and tenure must be positive and rate non-negative');
  }

  const r = annualRate / 12 / 100;
  const n = tenureMonths;

  const emi = r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);

  const totalPayment = emi * n;
  const totalInterest = totalPayment - principal;

  return { emi, totalPayment, totalInterest };
}

/**
 * Year-by-year amortisation summary (principal and interest paid each year,
 * plus closing balance). The final year may be partial.
 *
 * @returns {Array<{ year: number, principalPaid: number, interestPaid: number, balance: number }>}
 */
export function yearlySchedule({ principal, annualRate, tenureMonths }) {
  const { emi } = calculateEmi({ principal, annualRate, tenureMonths });
  const r = annualRate / 12 / 100;

  const rows = [];
  let balance = principal;

  for (let month = 1; month <= tenureMonths; month += 1) {
    const interest = balance * r;
    const principalPart = emi - interest;
    balance = Math.max(balance - principalPart, 0);

    const yearIndex = Math.ceil(month / 12) - 1;
    if (!rows[yearIndex]) {
      rows[yearIndex] = { year: yearIndex + 1, principalPaid: 0, interestPaid: 0, balance: 0 };
    }
    rows[yearIndex].principalPaid += principalPart;
    rows[yearIndex].interestPaid += interest;
    rows[yearIndex].balance = balance;
  }

  return rows;
}
