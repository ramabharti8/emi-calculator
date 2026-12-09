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
          <span className="hero__badge">Loan planner</span>
          <h1 className="hero__title">
            Know your <span>EMI</span> before you sign.
          </h1>
          <p className="hero__lead">
            Adjust the amount, rate and tenure to see your monthly instalment, total interest
            and a year-by-year repayment plan instantly.
          </p>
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
