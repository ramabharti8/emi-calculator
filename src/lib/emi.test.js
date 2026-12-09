import { describe, expect, it } from 'vitest';
import { calculateEmi, yearlySchedule } from './emi.js';

describe('calculateEmi', () => {
  it('matches the standard reducing-balance result', () => {
    // 10,00,000 at 10% p.a. for 20 years -> 9,650.22 (published bank tables)
    const { emi, totalInterest, totalPayment } = calculateEmi({
      principal: 1_000_000,
      annualRate: 10,
      tenureMonths: 240,
    });
    expect(emi).toBeCloseTo(9650.22, 2);
    expect(totalPayment).toBeCloseTo(emi * 240, 6);
    expect(totalInterest).toBeCloseTo(totalPayment - 1_000_000, 6);
  });

  it('handles a zero interest rate', () => {
    const { emi, totalInterest } = calculateEmi({ principal: 120_000, annualRate: 0, tenureMonths: 12 });
    expect(emi).toBe(10_000);
    expect(totalInterest).toBe(0);
  });

  it('rejects invalid input', () => {
    expect(() => calculateEmi({ principal: 0, annualRate: 8, tenureMonths: 12 })).toThrow(RangeError);
    expect(() => calculateEmi({ principal: 1000, annualRate: -1, tenureMonths: 12 })).toThrow(RangeError);
    expect(() => calculateEmi({ principal: 1000, annualRate: 8, tenureMonths: 0 })).toThrow(RangeError);
  });
});

describe('yearlySchedule', () => {
  it('fully repays the loan and sums to the totals', () => {
    const input = { principal: 500_000, annualRate: 8.5, tenureMonths: 30 };
    const rows = yearlySchedule(input);
    const { totalInterest } = calculateEmi(input);

    expect(rows).toHaveLength(3); // 12 + 12 + 6 months
    expect(rows.at(-1).balance).toBeCloseTo(0, 4);
    expect(rows.reduce((s, r) => s + r.principalPaid, 0)).toBeCloseTo(500_000, 4);
    expect(rows.reduce((s, r) => s + r.interestPaid, 0)).toBeCloseTo(totalInterest, 4);
  });
});
