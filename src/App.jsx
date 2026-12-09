import EmiCalculator from './components/EmiCalculator.jsx';

export default function App() {
  return (
    <div className="page">
      <div className="scene" aria-hidden="true">
        <span className="orb orb--a" />
        <span className="orb orb--b" />
        <span className="orb orb--c" />
        <div className="floor" />
      </div>

      <main className="page__inner">
        <header className="hero">
          <span className="hero__badge">Loan EMI calculator</span>
          <h1 className="hero__title">
            Know your <span>EMI</span> before you sign.
          </h1>
          <ol className="hero__steps">
            <li><b>1</b> Pick a field: Amount, Rate or Tenure</li>
            <li><b>2</b> Type the value on the keypad</li>
            <li><b>3</b> Press <kbd>=</kbd> to see your EMI</li>
          </ol>
        </header>

        <EmiCalculator />

        <footer className="page__footer">
          EMI = P × r × (1 + r)<sup>n</sup> / ((1 + r)<sup>n</sup> − 1) · Figures are estimates;
          your lender&apos;s rounding may differ slightly.
        </footer>
      </main>
    </div>
  );
}
