import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import EmiCalculator, { applyKey, groupDigits } from './EmiCalculator.jsx';

const key = (name) => screen.getByRole('button', { name });
const emi = () => screen.getByTestId('emi-value');

describe('<EmiCalculator />', () => {
  it('shows EMI and total interest for the default values', () => {
    render(<EmiCalculator />);
    // 5,00,000 @ 8.5% for 5 years -> EMI 10,258.27
    expect(emi()).toHaveTextContent('10,258.27');
    expect(screen.getByTestId('interest-value')).toHaveTextContent('1,15,496');
    expect(screen.getByLabelText('Loan amount')).toHaveValue('5,00,000');
  });

  it('enters a value with the keypad and calculates on "="', async () => {
    const user = userEvent.setup();
    const onCalculate = vi.fn();
    render(<EmiCalculator onCalculate={onCalculate} />);

    await user.click(key('Rate'));
    await user.click(key('Clear field'));
    await user.click(key('0'));

    // Not recalculated until "=" is pressed
    expect(screen.getByText('Press = to update')).toBeInTheDocument();
    expect(emi()).toHaveTextContent('10,258.27');

    await user.click(key('Calculate'));
    expect(emi()).toHaveTextContent('8,333.33'); // 0% -> 5,00,000 / 60
    expect(screen.queryByText('Press = to update')).not.toBeInTheDocument();
    expect(onCalculate).toHaveBeenLastCalledWith(expect.objectContaining({ annualRate: 0, tenureMonths: 60 }));
  });

  it('builds numbers digit by digit and supports delete', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);

    await user.click(key('Amount'));
    await user.click(key('Clear field'));
    for (const k of ['1', '0', '00', '00', '0', '9']) await user.click(key(k));
    await user.click(key('Delete last digit'));
    expect(screen.getByLabelText('Loan amount')).toHaveValue('10,00,000');

    await user.click(key('Calculate'));
    expect(emi()).toHaveTextContent('20,516.53');
  });

  it('accepts typing from the keyboard and Enter to calculate', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator defaultValues={{ amount: '1000000', rate: '9', tenure: '20' }} />);

    const rate = screen.getByLabelText('Interest rate (p.a.)');
    await user.clear(rate);
    await user.type(rate, '10{Enter}');
    expect(emi()).toHaveTextContent('9,650.22');
  });

  it('shows validation errors on "=" and keeps the last valid result', async () => {
    const user = userEvent.setup();
    const onCalculate = vi.fn();
    render(<EmiCalculator onCalculate={onCalculate} />);

    await user.click(key('Clear field')); // amount is active by default
    await user.click(key('Calculate'));

    expect(screen.getByRole('alert')).toHaveTextContent('Loan amount is required.');
    expect(screen.getByLabelText('Loan amount')).toHaveAttribute('aria-invalid', 'true');
    expect(onCalculate).toHaveBeenLastCalledWith(null);
    expect(emi()).toHaveTextContent('10,258.27');
  });

  it('flags an out-of-range rate', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(key('Rate'));
    await user.click(key('Clear field'));
    await user.click(key('7'));
    await user.click(key('5'));
    await user.click(key('Calculate'));
    expect(screen.getByRole('alert')).toHaveTextContent('Rate must be between 0% and 50%.');
  });

  it('converts tenure when switching between years and months', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(key('Switch tenure to months'));
    expect(screen.getByLabelText('Loan tenure')).toHaveValue('60');
    expect(screen.queryByText('Press = to update')).not.toBeInTheDocument();
  });

  it('disables the decimal key for tenure', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(key('Tenure'));
    expect(key('.')).toBeDisabled();
  });

  it('resets everything with AC', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(key('Clear field'));
    await user.click(key('Reset all'));
    expect(screen.getByLabelText('Loan amount')).toHaveValue('5,00,000');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('explains the working and shows a yearly breakdown', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    expect(screen.getByText(/Monthly rate = 8.5% ÷ 12 ÷ 100/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show yearly breakdown/i }));
    expect(screen.getAllByRole('row')).toHaveLength(6); // header + 5 years
  });
});

describe('groupDigits', () => {
  it.each([
    ['500000', '5,00,000'],
    ['1234.5', '1,234.5'],
    ['12.', '12.'],
    ['', ''],
    ['abc', 'abc'],
  ])('%s -> %s', (input, output) => {
    expect(groupDigits(input)).toBe(output);
  });
});

describe('applyKey', () => {
  it.each([
    ['8.5', 'C', 'rate', ''],
    ['8.5', '⌫', 'rate', '8.'],
    ['', '.', 'rate', '0.'],
    ['8.5', '.', 'rate', '8.5'],
    ['5', '.', 'tenure', '5'],
    ['0', '7', 'amount', '7'],
    ['', '00', 'amount', ''],
    ['12', '00', 'amount', '1200'],
    ['123456789012', '3', 'amount', '123456789012'],
  ])('%s + %s (%s) -> %s', (current, k, field, expected) => {
    expect(applyKey(current, k, field)).toBe(expected);
  });
});
