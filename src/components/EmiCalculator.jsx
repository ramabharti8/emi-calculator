import { useEffect, useId, useMemo, useState } from 'react';
import { calculateEmi, yearlySchedule } from '../lib/emi.js';
import { LIMITS, validateLoanInputs } from '../lib/validation.js';
import './EmiCalculator.css';

const DEFAULTS = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' };

/**
 * Loan EMI calculator.
 *
 * @param {object}   props
 * @param {string}   [props.currency='INR']   ISO 4217 currency code used for formatting.
 * @param {string}   [props.locale='en-IN']   BCP 47 locale used for number formatting.
 * @param {object}   [props.defaultValues]    Initial { amount, rate, tenure, tenureUnit }.
 * @param {function} [props.onCalculate]      Called with the result (or null when inputs are invalid).
 */
export default function EmiCalculator({
  currency = 'INR',
  locale = 'en-IN',
  defaultValues,
  onCalculate,
}) {
  const id = useId();
  const [form, setForm] = useState({ ...DEFAULTS, ...defaultValues });
  const [touched, setTouched] = useState({});
  const [showSchedule, setShowSchedule] = useState(false);

  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }),
    [locale, currency],
  );
  const moneyPrecise = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    [locale, currency],
  );

  const { errors, values } = validateLoanInputs(form);
  const result = values ? calculateEmi(values) : null;

  // Primitive key so effects/memos only re-run when the computed loan actually changes.
  const loanKey = values ? `${values.principal}|${values.annualRate}|${values.tenureMonths}` : '';

  const schedule = useMemo(
    () => (values && showSchedule ? yearlySchedule(values) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loanKey, showSchedule],
  );

  useEffect(() => {
    onCalculate?.(result ? { ...values, ...result } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loanKey]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const switchUnit = (unit) => {
    if (unit === form.tenureUnit) return;
    setForm((f) => {
      const n = Number(f.tenure);
      let tenure = f.tenure;
      if (f.tenure !== '' && Number.isFinite(n)) {
        tenure = unit === 'months' ? String(Math.round(n * 12)) : String(+(n / 12).toFixed(2)).replace(/\.0+$/, '');
      }
      return { ...f, tenureUnit: unit, tenure };
    });
  };

  const reset = () => {
    setForm({ ...DEFAULTS, ...defaultValues });
    setTouched({});
  };

  const visibleError = (field) => (touched[field] ? errors[field] : undefined);
  const principalShare = result ? (values.principal / result.totalPayment) * 100 : 0;
  const tenureLimits = form.tenureUnit === 'months' ? LIMITS.tenureMonths : LIMITS.tenureYears;

  return (
    <section className="emi" aria-labelledby={`${id}-title`}>
      <header className="emi__header">
        <h2 id={`${id}-title`} className="emi__title">Loan EMI Calculator</h2>
        <button type="button" className="emi__reset" onClick={reset}>Reset</button>
      </header>

      <form className="emi__form" noValidate onSubmit={(e) => e.preventDefault()}>
        <Field
          id={`${id}-amount`}
          label="Loan amount"
          suffix={currency}
          value={form.amount}
          onChange={update('amount')}
          onBlur={blur('amount')}
          error={visibleError('amount')}
          hint={`${money.format(LIMITS.amount.min)} – ${money.format(LIMITS.amount.max)}`}
          inputMode="decimal"
        />
        <Field
          id={`${id}-rate`}
          label="Interest rate (p.a.)"
          suffix="%"
          value={form.rate}
          onChange={update('rate')}
          onBlur={blur('rate')}
          error={visibleError('rate')}
          hint={`${LIMITS.rate.min}% – ${LIMITS.rate.max}%`}
          inputMode="decimal"
        />
        <Field
          id={`${id}-tenure`}
          label="Loan tenure"
          value={form.tenure}
          onChange={update('tenure')}
          onBlur={blur('tenure')}
          error={visibleError('tenure')}
          hint={`${tenureLimits.min} – ${tenureLimits.max} ${form.tenureUnit}`}
          inputMode="numeric"
          addon={
            <div className="emi__toggle" role="group" aria-label="Tenure unit">
              {['years', 'months'].map((unit) => (
                <button
                  key={unit}
                  type="button"
                  aria-pressed={form.tenureUnit === unit}
                  onClick={() => switchUnit(unit)}
                >
                  {unit === 'years' ? 'Yr' : 'Mo'}
                </button>
              ))}
            </div>
          }
        />
      </form>

      <div className="emi__results" aria-live="polite">
        {result ? (
          <>
            <div className="emi__primary">
              <span className="emi__label">Monthly EMI</span>
              <strong className="emi__emi" data-testid="emi-value">{moneyPrecise.format(result.emi)}</strong>
            </div>

            <dl className="emi__stats">
              <div>
                <dt>Principal</dt>
                <dd>{money.format(values.principal)}</dd>
              </div>
              <div>
                <dt>Total interest</dt>
                <dd data-testid="interest-value">{money.format(result.totalInterest)}</dd>
              </div>
              <div>
                <dt>Total payable</dt>
                <dd>{money.format(result.totalPayment)}</dd>
              </div>
            </dl>

            <div
              className="emi__bar"
              role="img"
              aria-label={`Principal ${principalShare.toFixed(1)}%, interest ${(100 - principalShare).toFixed(1)}% of total payable`}
            >
              <span className="emi__bar-principal" style={{ width: `${principalShare}%` }} />
            </div>
            <div className="emi__legend" aria-hidden="true">
              <span><i className="dot dot--principal" />Principal {principalShare.toFixed(1)}%</span>
              <span><i className="dot dot--interest" />Interest {(100 - principalShare).toFixed(1)}%</span>
            </div>

            <button
              type="button"
              className="emi__link"
              aria-expanded={showSchedule}
              onClick={() => setShowSchedule((s) => !s)}
            >
              {showSchedule ? 'Hide' : 'Show'} yearly breakdown
            </button>

            {showSchedule && (
              <div className="emi__table-wrap">
                <table className="emi__table">
                  <thead>
                    <tr>
                      <th scope="col">Year</th>
                      <th scope="col">Principal</th>
                      <th scope="col">Interest</th>
                      <th scope="col">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((row) => (
                      <tr key={row.year}>
                        <td>{row.year}</td>
                        <td>{money.format(row.principalPaid)}</td>
                        <td>{money.format(row.interestPaid)}</td>
                        <td>{money.format(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <p className="emi__empty">Enter valid loan details to see your EMI.</p>
        )}
      </div>
    </section>
  );
}

function Field({ id, label, suffix, hint, error, addon, ...inputProps }) {
  const describedBy = error ? `${id}-error` : `${id}-hint`;
  return (
    <div className={`emi__field${error ? ' emi__field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="emi__control">
        <input
          id={id}
          type="text"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {suffix && <span className="emi__suffix" aria-hidden="true">{suffix}</span>}
        {addon}
      </div>
      {error ? (
        <p id={`${id}-error`} className="emi__error" role="alert">{error}</p>
      ) : (
        <p id={`${id}-hint`} className="emi__hint">{hint}</p>
      )}
    </div>
  );
}
