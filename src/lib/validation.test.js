import { describe, expect, it } from 'vitest';
import { validateLoanInputs } from './validation.js';

const valid = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' };

describe('validateLoanInputs', () => {
  it('returns parsed values for valid input', () => {
    const { errors, values } = validateLoanInputs(valid);
    expect(errors).toEqual({});
    expect(values).toEqual({ principal: 500000, annualRate: 8.5, tenureMonths: 60 });
  });

  it('accepts comma-grouped amounts and month tenure', () => {
    const { values } = validateLoanInputs({ ...valid, amount: '5,00,000', tenure: '18', tenureUnit: 'months' });
    expect(values).toEqual({ principal: 500000, annualRate: 8.5, tenureMonths: 18 });
  });

  it('flags required fields', () => {
    const { errors, values } = validateLoanInputs({ amount: '', rate: ' ', tenure: '', tenureUnit: 'years' });
    expect(values).toBeNull();
    expect(Object.keys(errors).sort()).toEqual(['amount', 'rate', 'tenure']);
  });

  it.each([
    ['amount', 'abc', /valid positive number/],
    ['amount', '-5000', /valid positive number/],
    ['amount', '500', /between/],
    ['rate', '75', /between 0% and 50%/],
    ['tenure', '2.5', /whole number/],
    ['tenure', '41', /between 1 and 40 years/],
  ])('rejects %s = %s', (field, input, message) => {
    const { errors } = validateLoanInputs({ ...valid, [field]: input });
    expect(errors[field]).toMatch(message);
  });

  it('allows a 0% rate', () => {
    expect(validateLoanInputs({ ...valid, rate: '0' }).errors).toEqual({});
  });
});
