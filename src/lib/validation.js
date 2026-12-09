/**
 * Input validation for the EMI calculator. Values arrive as raw strings from
 * the form so we can distinguish "empty" from "not a number" from "out of range".
 */

export const LIMITS = {
  amount: { min: 1_000, max: 100_000_000 },
  rate: { min: 0, max: 50 },
  tenureYears: { min: 1, max: 40 },
  tenureMonths: { min: 1, max: 480 },
};

const NUMBER_PATTERN = /^\d+(\.\d+)?$/;

function parse(raw) {
  const value = String(raw ?? '').replace(/,/g, '').trim();
  if (value === '') return { empty: true };
  if (!NUMBER_PATTERN.test(value)) return { invalid: true };
  return { value: Number(value) };
}

const fmt = (n) => n.toLocaleString('en-IN');

/**
 * @param {{ amount: string, rate: string, tenure: string, tenureUnit: 'years'|'months' }} form
 * @returns {{ errors: Record<string, string>, values: { principal: number, annualRate: number, tenureMonths: number } | null }}
 */
export function validateLoanInputs({ amount, rate, tenure, tenureUnit }) {
  const errors = {};

  const a = parse(amount);
  if (a.empty) errors.amount = 'Loan amount is required.';
  else if (a.invalid) errors.amount = 'Enter a valid positive number.';
  else if (a.value < LIMITS.amount.min || a.value > LIMITS.amount.max) {
    errors.amount = `Amount must be between ${fmt(LIMITS.amount.min)} and ${fmt(LIMITS.amount.max)}.`;
  }

  const r = parse(rate);
  if (r.empty) errors.rate = 'Interest rate is required.';
  else if (r.invalid) errors.rate = 'Enter a valid rate, e.g. 8.5.';
  else if (r.value < LIMITS.rate.min || r.value > LIMITS.rate.max) {
    errors.rate = `Rate must be between ${LIMITS.rate.min}% and ${LIMITS.rate.max}%.`;
  }

  const t = parse(tenure);
  const tLimits = tenureUnit === 'months' ? LIMITS.tenureMonths : LIMITS.tenureYears;
  if (t.empty) errors.tenure = 'Tenure is required.';
  else if (t.invalid) errors.tenure = 'Enter a valid tenure.';
  else if (!Number.isInteger(t.value)) errors.tenure = `Tenure must be a whole number of ${tenureUnit}.`;
  else if (t.value < tLimits.min || t.value > tLimits.max) {
    errors.tenure = `Tenure must be between ${tLimits.min} and ${tLimits.max} ${tenureUnit}.`;
  }

  if (Object.keys(errors).length > 0) return { errors, values: null };

  return {
    errors,
    values: {
      principal: a.value,
      annualRate: r.value,
      tenureMonths: tenureUnit === 'months' ? t.value : t.value * 12,
    },
  };
}
