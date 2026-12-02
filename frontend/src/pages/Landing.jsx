import React from 'react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/Ui';
const stamp = new URL('../assets/icon-192.png', import.meta.url).href;

const quotes = [
  { name: 'Annapurna Traders', total: '₹5,276', days: '3 days', score: 91, best: true },
  { name: 'Mandi Fresh Supply', total: '₹5,384', days: '1 day', score: 84 },
  { name: 'Sharma Provisions', total: '₹5,492', days: '2 days', score: 72 }
];

const steps = [
  ['Request prices', 'Choose your regular items and share one RFQ link with your suppliers on WhatsApp.'],
  [
    'Compare quotations',
    'Suppliers reply without an account. Adjust how much price, delivery and rating matter to you.'
  ],
  [
    'Place the order',
    'Choose a quote, download the purchase order, and reuse the item list for your next purchase.'
  ]
];

export default function Landing() {
  return (
    <div className="landing">
      <div className="hero-band">
        <header className="site-nav">
          <Brand tone="dark" />
          <nav>
            <Link to="/login">Log in</Link>
            <Link className="button accent" to="/signup">
              Create account
            </Link>
          </nav>
        </header>
        <main>
          <section className="hero">
            <div className="hero-copy">
              <h1>
                Kitchen buying,
                <br />
                in order.
              </h1>
              <p>
                Collect supplier quotes in one place, compare prices and delivery times, and turn
                your choice into a purchase order.
              </p>
              <div className="hero-actions">
                <Link className="button accent wide" to="/signup">
                  Create a buyer account
                </Link>
                <Link className="button ghost wide" to="/login">
                  Log in
                </Link>
              </div>
            </div>
            <div className="sample-sheet" aria-label="Example quotation comparison">
              <div className="sheet-top">
                <span className="sheet-stamp" aria-hidden="true">
                  <img src={stamp} alt="" />
                </span>
                <span>Sample RFQ</span>
              </div>
              <h2>Weekly kitchen staples</h2>
              <p className="sheet-sub">Rice, toor dal and sunflower oil</p>
              <table>
                <thead>
                  <tr>
                    <th>Supplier</th>
                    <th className="num">Quote total</th>
                    <th className="num">Delivery</th>
                    <th className="num">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((q) => (
                    <tr key={q.name} className={q.best ? 'best-row' : ''}>
                      <td>{q.name}</td>
                      <td className="num">{q.total}</td>
                      <td className="num">{q.days}</td>
                      <td className="num">
                        <span className="score">
                          <span className="score-bar" aria-hidden="true">
                            <i style={{ width: q.score + '%' }} />
                          </span>
                          {q.score}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="sheet-foot">
                <span>Lowest quote</span>
                <strong>
                  ₹5,276<span>.00</span>
                </strong>
              </div>
            </div>
          </section>
        </main>
      </div>
      <section className="how">
        <h2>From request to order</h2>
        <ol className="steps">
          {steps.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="cta-band">
        <div>
          <h2>Ready for your next kitchen order?</h2>
          <p>Set up your items once. Every request after that takes a minute.</p>
        </div>
        <Link className="button accent wide" to="/signup">
          Create a buyer account
        </Link>
      </section>
      <footer className="site-foot">
        <Brand tone="dark" />
        <small>© 2026 ProcureX</small>
      </footer>
    </div>
  );
}
