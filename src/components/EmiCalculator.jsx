import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { calculateEmi, yearlySchedule } from '../lib/emi.js';
import { LIMITS, validateLoanInputs } from '../lib/validation.js';
import './EmiCalculator.css';

const DEFAULTS = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' };
const FIELDS = ['amount', 'rate', 'tenure'];
const FIELD_LABELS = { amount: 'Loan amount', rate: 'Interest rate (p.a.)', tenure: 'Loan tenure' };
const FIELD_KEYS = { amount: 'Amount', rate: 'Rate', tenure: 'Tenure' };
const MAX_DIGITS = 12;
const DONUT_LAYERS = 10;

/**
 * Loan EMI calculator styled as a handheld calculator.
 *
 * Pick a field (tap its row or the Amount / Rate / Tenure key), enter digits with the
 * keypad or keyboard, then press "=" (or Enter) to calculate.
 *
 * @param {object}   props
 * @param {string}   [props.currency='INR']   ISO 4217 currency code used for formatting.
 * @param {string}   [props.locale='en-IN']   BCP 47 locale used for number formatting.
 * @param {object}   [props.defaultValues]    Initial { amount, rate, tenure, tenureUnit }.
 * @param {function} [props.onCalculate]      Called after "=" with the result, or null if inputs are invalid.
 */
export default function EmiCalculator({
  currency = 'INR',
  locale = 'en-IN',
  defaultValues,
  onCalculate,
}) {
  const id = useId();
  const initialForm = { ...DEFAULTS, ...defaultValues };

  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [active, setActive] = useState('amount');
  const [calculated, setCalculated] = useState(() => validateLoanInputs(initialForm).values);
  const [pressedKey, setPressedKey] = useState(null);
  const [flash, setFlash] = useState(0);
  const [showSchedule, setShowSchedule] = useState(false);
  const inputRefs = useRef({});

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
  const symbol = useMemo(() => currencySymbol(locale, currency), [locale, currency]);

  const { errors, values } = validateLoanInputs(form);
  const result = calculated ? calculateEmi(calculated) : null;
  const keyOf = (v) => (v ? `${v.principal}|${v.annualRate}|${v.tenureMonths}` : '');
  const isStale = keyOf(values) !== keyOf(calculated);

  const schedule = useMemo(
    () => (calculated && showSchedule ? yearlySchedule(calculated) : []),
    [calculated, showSchedule],
  );

  // Report the initial (default) calculation once.
  useEffect(() => {
    if (calculated) onCalculate?.({ ...calculated, ...calculateEmi(calculated) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- actions ---------------- */

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const calculate = () => {
    setTouched({ amount: true, rate: true, tenure: true });
    if (!values) {
      onCalculate?.(null);
      const firstInvalid = FIELDS.find((f) => errors[f]);
      if (firstInvalid) setActive(firstInvalid);
      return;
    }
    setCalculated(values);
    setFlash((n) => n + 1);
    onCalculate?.({ ...values, ...calculateEmi(values) });
  };

  const selectField = (field) => {
    setActive(field);
    inputRefs.current[field]?.focus({ preventScroll: true });
  };

  const switchUnit = () => {
    setForm((f) => {
      const unit = f.tenureUnit === 'years' ? 'months' : 'years';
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

  const allClear = () => {
    setForm(initialForm);
    setTouched({});
    setActive('amount');
    setCalculated(validateLoanInputs(initialForm).values);
    setShowSchedule(false);
  };

  const press = (key) => {
    setPressedKey(key);
    window.setTimeout(() => setPressedKey((k) => (k === key ? null : k)), 140);

    if (key === '=') return calculate();
    if (key === 'AC') return allClear();

    // Functional update so rapid taps always build on the latest value.
    const field = active;
    setForm((f) => {
      const current = String(f[field]).replace(/,/g, '');
      return { ...f, [field]: applyKey(current, key, field) };
    });
  };

  // Physical keyboard support when focus is on the device but not inside a text field.
  const onDeviceKeyDown = (e) => {
    const inField = e.target.tagName === 'INPUT';
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const i = FIELDS.indexOf(active);
      const next = FIELDS[(i + (e.key === 'ArrowDown' ? 1 : FIELDS.length - 1)) % FIELDS.length];
      selectField(next);
      return;
    }
    if (inField) return; // native typing + Enter (form submit) handle it
    const map = { Backspace: '⌫', Delete: 'C', Escape: 'AC', Enter: '=', '=': '=' };
    const key = /^[0-9.]$/.test(e.key) ? e.key : map[e.key];
    if (key) {
      e.preventDefault();
      press(key);
    }
  };

  /* ---------------- render ---------------- */

  const visibleError = (field) => (touched[field] ? errors[field] : undefined);
  const principalShare = result ? (calculated.principal / result.totalPayment) * 100 : 0;
  const unitShort = form.tenureUnit === 'months' ? 'mo' : 'yr';

  const inputProps = {
    amount: { prefix: symbol, inputMode: 'none', display: groupDigits(form.amount, locale) },
    rate: { suffix: '%', inputMode: 'none', display: form.rate },
    tenure: { suffix: unitShort, inputMode: 'none', display: form.tenure },
  };

  const keypad = [
    ['7', '8', '9', 'C'],
    ['4', '5', '6', '⌫'],
    ['1', '2', '3'],
    ['0', '00', '.'],
  ];

  return (
    <div className="emi">
      {/* ---------------- Calculator device ---------------- */}
      <div className="calc" onKeyDown={onDeviceKeyDown}>
        <div className="calc__top">
          <div>
            <p className="calc__brand">EMI Calculator</p>
            <p className="calc__model">Reducing-balance method</p>
          </div>
          <div className="calc__top-right">
            <div className="calc__solar" aria-hidden="true">
              <span /><span /><span /><span />
            </div>
            <button
              type="button"
              className={`key key--ac${pressedKey === 'AC' ? ' is-pressed' : ''}`}
              onClick={() => press('AC')}
              aria-label="Reset all"
            >
              AC
            </button>
          </div>
        </div>

        <form
          className="calc__screen"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            calculate();
          }}
          aria-label="Calculator display"
        >
          {FIELDS.map((field) => {
            const p = inputProps[field];
            const error = visibleError(field);
            const inputId = `${id}-${field}`;
            return (
              <div key={field}>
                <div
                  className={`calc__row${active === field ? ' is-active' : ''}${error ? ' is-error' : ''}`}
                  onClick={() => selectField(field)}
                >
                  <label htmlFor={inputId}>{FIELD_LABELS[field]}</label>
                  <div className="calc__value">
                    {p.prefix && <span className="calc__unit" aria-hidden="true">{p.prefix}</span>}
                    <input
                      id={inputId}
                      ref={(el) => (inputRefs.current[field] = el)}
                      type="text"
                      autoComplete="off"
                      inputMode={p.inputMode}
                      value={p.display}
                      onFocus={() => setActive(field)}
                      onChange={(e) => setField(field, e.target.value.replace(/,/g, ''))}
                      onBlur={() => setTouched((t) => ({ ...t, [field]: true }))}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? `${inputId}-error` : undefined}
                    />
                    {p.suffix && <span className="calc__unit" aria-hidden="true">{p.suffix}</span>}
                  </div>
                </div>
                {error && (
                  <p id={`${inputId}-error`} className="calc__error" role="alert">
                    {error}
                  </p>
                )}
              </div>
            );
          })}

          <div className="calc__result" aria-live="polite">
            <div className="calc__result-head">
              <span>EMI / month</span>
              {isStale && result && <span className="calc__stale">Press = to update</span>}
            </div>
            <strong
              key={flash}
              className={`calc__emi${isStale ? ' is-stale' : ''}`}
              data-testid="emi-value"
            >
              {result ? moneyPrecise.format(result.emi) : '– – –'}
            </strong>
            <dl className="calc__mini">
              <div>
                <dt>Total interest</dt>
                <dd data-testid="interest-value">{result ? money.format(result.totalInterest) : '–'}</dd>
              </div>
              <div>
                <dt>Total payable</dt>
                <dd>{result ? money.format(result.totalPayment) : '–'}</dd>
              </div>
            </dl>
          </div>
          {/* Lets Enter submit the form from inside a field */}
          <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
        </form>

        <div className="calc__keys">
          {FIELDS.map((field) => (
            <button
              key={field}
              type="button"
              className="key key--field"
              aria-pressed={active === field}
              onClick={() => selectField(field)}
            >
              {FIELD_KEYS[field]}
            </button>
          ))}
          <button
            type="button"
            className={`key key--field key--unit${pressedKey === 'unit' ? ' is-pressed' : ''}`}
            onClick={switchUnit}
            aria-label={`Switch tenure to ${form.tenureUnit === 'years' ? 'months' : 'years'}`}
          >
            <span className={form.tenureUnit === 'years' ? 'on' : ''}>Yr</span>
            <span className={form.tenureUnit === 'months' ? 'on' : ''}>Mo</span>
          </button>

          {keypad.flat().map((k) => (
            <button
              key={k}
              type="button"
              className={`key${['⌫', 'C'].includes(k) ? ' key--fn' : ''}${pressedKey === k ? ' is-pressed' : ''}`}
              onClick={() => press(k)}
              disabled={k === '.' && active === 'tenure'}
              aria-label={k === '⌫' ? 'Delete last digit' : k === 'C' ? 'Clear field' : undefined}
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            className={`key key--eq${pressedKey === '=' ? ' is-pressed' : ''}`}
            onClick={() => press('=')}
            aria-label="Calculate"
          >
            =
          </button>
        </div>

        <p className="calc__help">
          Tap a row or key to pick a field · Enter digits · Press <b>=</b> to calculate
        </p>
      </div>

      {/* ---------------- Explanation panel ---------------- */}
      <section className="explain" aria-labelledby={`${id}-explain`}>
        <h2 id={`${id}-explain`} className="explain__title">How your EMI is worked out</h2>

        {result ? (
          <>
            <div className="explain__chart">
              <Donut3D principalShare={principalShare} />
              <ul className="explain__legend">
                <li>
                  <i className="dot dot--principal" />
                  <span>Principal</span>
                  <b>{money.format(calculated.principal)}</b>
                  <small>{principalShare.toFixed(1)}%</small>
                </li>
                <li>
                  <i className="dot dot--interest" />
                  <span>Interest</span>
                  <b>{money.format(result.totalInterest)}</b>
                  <small>{(100 - principalShare).toFixed(1)}%</small>
                </li>
              </ul>
            </div>

            <ol className="explain__steps">
              <li>
                <span className="explain__sym">P</span>
                <span>Loan amount</span>
                <b>{money.format(calculated.principal)}</b>
              </li>
              <li>
                <span className="explain__sym">r</span>
                <span>Monthly rate = {calculated.annualRate}% ÷ 12 ÷ 100</span>
                <b>{(calculated.annualRate / 1200).toFixed(6)}</b>
              </li>
              <li>
                <span className="explain__sym">n</span>
                <span>Number of monthly payments</span>
                <b>{calculated.tenureMonths}</b>
              </li>
              <li className="explain__formula">
                <span className="explain__sym">=</span>
                <span>
                  EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)
                </span>
                <b>{moneyPrecise.format(result.emi)}</b>
              </li>
              <li>
                <span className="explain__sym">Σ</span>
                <span>Total interest = EMI × n − P</span>
                <b>{money.format(result.totalInterest)}</b>
              </li>
            </ol>

            <button
              type="button"
              className="explain__toggle"
              aria-expanded={showSchedule}
              onClick={() => setShowSchedule((s) => !s)}
            >
              {showSchedule ? 'Hide' : 'Show'} yearly breakdown
            </button>

            {showSchedule && (
              <div className="explain__table-wrap">
                <table className="explain__table">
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
          <p className="explain__empty">
            Enter valid loan details and press <b>=</b> to see the working.
          </p>
        )}

        <p className="explain__note">
          Allowed: amount {money.format(LIMITS.amount.min)} – {money.format(LIMITS.amount.max)}, rate{' '}
          {LIMITS.rate.min}–{LIMITS.rate.max}%, tenure {LIMITS.tenureYears.min}–{LIMITS.tenureYears.max} years.
        </p>
      </section>
    </div>
  );
}

/* ---------------- helpers ---------------- */

function currencySymbol(locale, currency) {
  const part = new Intl.NumberFormat(locale, { style: 'currency', currency })
    .formatToParts(0)
    .find((p) => p.type === 'currency');
  return part ? part.value : currency;
}

/** Returns the new field value after a keypad key (C, ⌫, digits, "00", "."). */
export function applyKey(current, key, field) {
  if (key === 'C') return '';
  if (key === '⌫') return current.slice(0, -1);
  if (key === '.' && (field === 'tenure' || current.includes('.'))) return current;
  if (key === '00' && (current === '' || current === '0')) return current;
  if (current.replace('.', '').length >= MAX_DIGITS) return current;
  if (key === '.') return (current === '' ? '0' : current) + '.';
  return (current === '0' ? '' : current) + key;
}

/** Adds digit grouping to the integer part while preserving what the user is typing. */
export function groupDigits(raw, locale = 'en-IN') {
  const str = String(raw ?? '');
  if (!/^\d*\.?\d*$/.test(str) || str === '') return str;
  const [int, dec] = str.split('.');
  const grouped = int === '' ? '' : Number(int).toLocaleString(locale, { maximumFractionDigits: 0 });
  return dec !== undefined ? `${grouped || '0'}.${dec}` : grouped;
}

/** Extruded donut chart: identical SVG rings stacked along the Z axis in CSS 3D space. */
function Donut3D({ principalShare }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = 76;
  const c = 2 * Math.PI * r;
  const principalLen = (principalShare / 100) * c;

  return (
    <div
      className="donut"
      role="img"
      aria-label={`Principal ${principalShare.toFixed(1)}%, interest ${(100 - principalShare).toFixed(1)}% of total payable`}
    >
      <svg width="0" height="0" className="donut__defs" aria-hidden="true" focusable="false">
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
      <div className="donut__shadow" />
      <div className="donut__stack">
        {Array.from({ length: DONUT_LAYERS }, (_, layer) => (
          <svg
            key={layer}
            viewBox="0 0 200 200"
            className="donut__layer"
            style={{ '--z': layer, '--shade': layer === DONUT_LAYERS - 1 ? 1 : 0.45 + layer * 0.03 }}
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r={r} fill="none" stroke={`url(#i${uid})`} strokeWidth="22" />
            <circle
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke={`url(#p${uid})`}
              strokeWidth="22"
              strokeDasharray={`${principalLen} ${c}`}
              transform="rotate(-90 100 100)"
              className="donut__principal"
            />
          </svg>
        ))}
      </div>
    </div>
  );
}
