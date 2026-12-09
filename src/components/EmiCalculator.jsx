import { useEffect, useId, useMemo, useState } from 'react';
import { calculateEmi, yearlySchedule } from '../lib/emi.js';
import { LIMITS, validateLoanInputs } from '../lib/validation.js';
import './EmiCalculator.css';

const DEFAULTS = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' };

// Slider ranges cover the common cases; the text fields accept the full validated range.
const SLIDERS = {
  amount: { min: 10_000, max: 20_000_000, step: 10_000 },
  rate: { min: 0, max: 30, step: 0.05 },
  years: { min: 1, max: 40, step: 1 },
  months: { min: 1, max: 480, step: 1 },
};

const DONUT_LAYERS = 10;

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
    () =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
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

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const update = (field) => (e) => setField(field, e.target.value);
  const blur = (field) => () => {
    setTouched((t) => ({ ...t, [field]: true }));
    // Show the amount with digit grouping (e.g. 5,00,000) once the user leaves the field.
    if (field === 'amount' && !errors.amount) {
      const n = Number(String(form.amount).replace(/,/g, ''));
      setField('amount', new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(n));
    }
  };
  const slide = (field) => (e) => {
    setField(field, e.target.value);
    setTouched((t) => ({ ...t, [field]: true }));
  };

  const switchUnit = (unit) => {
    if (unit === form.tenureUnit) return;
    setForm((f) => {
      const n = Number(f.tenure);
      let tenure = f.tenure;
      if (f.tenure !== '' && Number.isFinite(n)) {
        tenure =
          unit === 'months'
            ? String(Math.round(n * 12))
            : String(+(n / 12).toFixed(2)).replace(/\.0+$/, '');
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
  const tenureSlider = form.tenureUnit === 'months' ? SLIDERS.months : SLIDERS.years;

  return (
    <div className="emi">
      <div className="emi__card">
        <section className="emi__inputs" aria-labelledby={`${id}-title`}>
          <header className="emi__header">
            <h2 id={`${id}-title`} className="emi__title">Loan details</h2>
            <button type="button" className="emi__reset" onClick={reset}>
              Reset
            </button>
          </header>

          <form className="emi__form" noValidate onSubmit={(e) => e.preventDefault()}>
            <Field
              id={`${id}-amount`}
              label="Loan amount"
              prefix={currencySymbol(locale, currency)}
              value={form.amount}
              onChange={update('amount')}
              onBlur={blur('amount')}
              error={visibleError('amount')}
              hint={`Allowed: ${money.format(LIMITS.amount.min)} – ${money.format(LIMITS.amount.max)}`}
              inputMode="decimal"
              slider={{ ...SLIDERS.amount, value: form.amount, onChange: slide('amount') }}
              scale={[money.format(SLIDERS.amount.min), money.format(SLIDERS.amount.max)]}
            />
            <Field
              id={`${id}-rate`}
              label="Interest rate (p.a.)"
              suffix="%"
              value={form.rate}
              onChange={update('rate')}
              onBlur={blur('rate')}
              error={visibleError('rate')}
              hint={`Allowed: ${LIMITS.rate.min}% – ${LIMITS.rate.max}%`}
              inputMode="decimal"
              slider={{ ...SLIDERS.rate, value: form.rate, onChange: slide('rate') }}
              scale={[`${SLIDERS.rate.min}%`, `${SLIDERS.rate.max}%`]}
            />
            <Field
              id={`${id}-tenure`}
              label="Loan tenure"
              suffix={form.tenureUnit === 'months' ? 'mo' : 'yr'}
              value={form.tenure}
              onChange={update('tenure')}
              onBlur={blur('tenure')}
              error={visibleError('tenure')}
              hint={`Allowed: ${tenureLimits.min} – ${tenureLimits.max} ${form.tenureUnit}`}
              inputMode="numeric"
              slider={{ ...tenureSlider, value: form.tenure, onChange: slide('tenure') }}
              scale={[
                `${tenureSlider.min} ${form.tenureUnit === 'months' ? 'mo' : 'yr'}`,
                `${tenureSlider.max} ${form.tenureUnit === 'months' ? 'mo' : 'yr'}`,
              ]}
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
        </section>

        <section className="emi__results" aria-live="polite" aria-label="Results">
          {result ? (
            <>
              <div className="emi__primary">
                <span className="emi__label">Monthly EMI</span>
                <strong className="emi__emi" data-testid="emi-value">
                  {moneyPrecise.format(result.emi)}
                </strong>
                <span className="emi__sub">
                  {values.tenureMonths} months · {values.annualRate}% p.a.
                </span>
              </div>

              <Donut3D principalShare={principalShare} />

              <dl className="emi__summary">
                <div>
                  <dt><i className="emi__dot emi__dot--principal" />Principal amount</dt>
                  <dd>{money.format(values.principal)}</dd>
                </div>
                <div>
                  <dt><i className="emi__dot emi__dot--interest" />Total interest</dt>
                  <dd data-testid="interest-value">{money.format(result.totalInterest)}</dd>
                </div>
                <div className="emi__summary-total">
                  <dt>Total payable</dt>
                  <dd>{money.format(result.totalPayment)}</dd>
                </div>
              </dl>

              <button
                type="button"
                className="emi__cta"
                aria-expanded={showSchedule}
                onClick={() => setShowSchedule((s) => !s)}
              >
                {showSchedule ? 'Hide' : 'Show'} yearly breakdown
              </button>
            </>
          ) : (
            <div className="emi__empty">
              <p className="emi__empty-title">No result yet</p>
              <p>Enter valid loan details to see your EMI.</p>
            </div>
          )}
        </section>

        {result && showSchedule && (
          <section className="emi__schedule" aria-label="Yearly breakdown">
            <div className="emi__table-wrap">
              <table className="emi__table">
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Principal paid</th>
                    <th scope="col">Interest paid</th>
                    <th scope="col">Closing balance</th>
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
          </section>
        )}
      </div>
    </div>
  );
}

function currencySymbol(locale, currency) {
  const part = new Intl.NumberFormat(locale, { style: 'currency', currency })
    .formatToParts(0)
    .find((p) => p.type === 'currency');
  return part ? part.value : currency;
}

function Field({ id, label, prefix, suffix, hint, error, addon, slider, scale, ...inputProps }) {
  const describedBy = error ? `${id}-error` : `${id}-hint`;
  const numeric = Number(String(slider.value).replace(/,/g, ''));
  const clamped =
    slider.value !== '' && Number.isFinite(numeric)
      ? Math.min(Math.max(numeric, slider.min), slider.max)
      : slider.min;
  const fill = ((clamped - slider.min) / (slider.max - slider.min)) * 100;

  return (
    <div className={`emi__field${error ? ' emi__field--error' : ''}`}>
      <div className="emi__field-row">
        <label htmlFor={id}>{label}</label>
        <div className="emi__field-controls">
          {addon}
          <div className="emi__value">
            {prefix && <span className="emi__affix" aria-hidden="true">{prefix}</span>}
            <input
              id={id}
              type="text"
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={describedBy}
              {...inputProps}
            />
            {suffix && <span className="emi__affix" aria-hidden="true">{suffix}</span>}
          </div>
        </div>
      </div>
      <input
        type="range"
        className="emi__range"
        aria-label={`${label} slider`}
        min={slider.min}
        max={slider.max}
        step={slider.step}
        value={clamped}
        onChange={slider.onChange}
        style={{ '--fill': `${fill}%` }}
      />
      <div className="emi__scale" aria-hidden="true">
        <span>{scale[0]}</span>
        <span>{scale[1]}</span>
      </div>
      {error ? (
        <p id={`${id}-error`} className="emi__error" role="alert">{error}</p>
      ) : (
        <p id={`${id}-hint`} className="emi__sr-only">{hint}</p>
      )}
    </div>
  );
}

/** Extruded donut chart: identical SVG rings stacked along the Z axis in CSS 3D space. */
function Donut3D({ principalShare }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = 76;
  const c = 2 * Math.PI * r;
  const principalLen = (principalShare / 100) * c;

  return (
    <div
      className="emi__donut"
      role="img"
      aria-label={`Principal ${principalShare.toFixed(1)}%, interest ${(100 - principalShare).toFixed(1)}% of total payable`}
    >
      <svg width="0" height="0" className="emi__defs" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`p${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7c83ff" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id={`i${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#fb923c" />
          </linearGradient>
        </defs>
      </svg>
      <div className="emi__donut-shadow" />
      <div className="emi__donut-stack">
        {Array.from({ length: DONUT_LAYERS }, (_, layer) => (
          <svg
            key={layer}
            viewBox="0 0 200 200"
            className="emi__donut-layer"
            style={{ '--z': layer, '--shade': layer === DONUT_LAYERS - 1 ? 1 : 0.45 + layer * 0.03 }}
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r={r} fill="none" stroke={`url(#i${uid})`} strokeWidth="20" />
            <circle
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke={`url(#p${uid})`}
              strokeWidth="20"
              strokeDasharray={`${principalLen} ${c}`}
              transform="rotate(-90 100 100)"
              className="emi__donut-principal"
            />
          </svg>
        ))}
      </div>
      <div className="emi__donut-center" aria-hidden="true">
        <span>Principal</span>
        <strong>{principalShare.toFixed(0)}%</strong>
      </div>
    </div>
  );
}
