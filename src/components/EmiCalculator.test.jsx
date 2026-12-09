import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import EmiCalculator from './EmiCalculator.jsx';

describe('<EmiCalculator />', () => {
  it('shows EMI and total interest for the default values', () => {
    render(<EmiCalculator />);
    // 5,00,000 @ 8.5% for 5 years -> EMI 10,258.27
    expect(screen.getByTestId('emi-value')).toHaveTextContent('10,258.27');
    expect(screen.getByTestId('interest-value')).toHaveTextContent('1,15,496');
  });

  it('recalculates as the user types', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator defaultValues={{ amount: '1000000', rate: '10', tenure: '20' }} />);
    expect(screen.getByTestId('emi-value')).toHaveTextContent('9,650.22');

    const rate = screen.getByLabelText('Interest rate (p.a.)');
    await user.clear(rate);
    await user.type(rate, '0');
    expect(screen.getByTestId('emi-value')).toHaveTextContent('4,166.67');
  });

  it('shows a validation message after the field is left invalid', async () => {
    const user = userEvent.setup();
    const onCalculate = vi.fn();
    render(<EmiCalculator onCalculate={onCalculate} />);

    const amount = screen.getByLabelText('Loan amount');
    await user.clear(amount);
    await user.tab();

    expect(screen.getByRole('alert')).toHaveTextContent('Loan amount is required.');
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/enter valid loan details/i)).toBeInTheDocument();
    expect(onCalculate).toHaveBeenLastCalledWith(null);
  });

  it('converts tenure when switching between years and months', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(screen.getByRole('button', { name: 'Mo' }));
    expect(screen.getByLabelText('Loan tenure')).toHaveValue('60');
    expect(screen.getByTestId('emi-value')).toHaveTextContent('10,258.27');
  });

  it('renders a yearly breakdown on demand', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(screen.getByRole('button', { name: /show yearly breakdown/i }));
    expect(screen.getAllByRole('row')).toHaveLength(6); // header + 5 years
  });
});

describe('<EmiCalculator /> sliders', () => {
  it('updates the text field and result when a slider moves', () => {
    render(<EmiCalculator />);
    fireEvent.change(screen.getByLabelText('Loan amount slider'), { target: { value: '1000000' } });
    expect(screen.getByLabelText('Loan amount')).toHaveValue('1000000');
    expect(screen.getByTestId('emi-value')).toHaveTextContent('20,516.53');
  });
});

describe('<EmiCalculator /> formatting', () => {
  it('groups the amount digits when the field is left', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);
    await user.click(screen.getByLabelText('Loan amount'));
    await user.tab();
    expect(screen.getByLabelText('Loan amount')).toHaveValue('5,00,000');
    expect(screen.getByTestId('emi-value')).toHaveTextContent('10,258.27');
  });
});
