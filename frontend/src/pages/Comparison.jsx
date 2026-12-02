import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorText, useLoad } from '../api/client';
import {
  Badge,
  dateTime,
  Empty,
  Heading,
  LoadState,
  localDate,
  money,
  Notice
} from '../components/Ui';
import ShareLink from '../components/ShareLink';

function PrioritySliders({ weights, setWeights }) {
  return (
    <fieldset className="sliders">
      <legend>Comparison priorities</legend>
      <p className="muted">A larger weight gives that factor more influence on the score.</p>
      <div className="slider-grid">
        {[
          ['price', 'Total price'],
          ['delivery', 'Delivery time'],
          ['rating', 'Supplier rating']
        ].map(([key, label]) => (
          <label key={key}>
            <span>
              {label}
              <strong>{weights[key]}</strong>
            </span>
            <input
              aria-label={label}
              type="range"
              min="0"
              max="100"
              value={weights[key]}
              onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ReorderForm({ id }) {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/rfqs/' + id + '/reorder', {
        title: form.get('title'),
        deadline: new Date(form.get('deadline')).toISOString()
      });
      navigate('/app/rfqs/' + data._id);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel padded">
      <div className="split">
        <div>
          <h2>Repeat this request</h2>
          <p className="muted">
            Reuse these items and quantities with a new deadline and supplier link.
          </p>
        </div>
        {!show && (
          <button className="button" onClick={() => setShow(true)}>
            Reorder
          </button>
        )}
      </div>
      {show && (
        <form className="form-stack" onSubmit={submit}>
          <div className="form-grid">
            <label>
              New request title
              <input name="title" required maxLength="100" defaultValue="Repeat purchase request" />
            </label>
            <label>
              New deadline
              <input
                type="datetime-local"
                name="deadline"
                required
                min={localDate(0)}
                defaultValue={localDate()}
              />
            </label>
          </div>
          <Notice>{error}</Notice>
          <div className="actions">
            <button className="button primary" disabled={busy}>
              Create repeat RFQ
            </button>
            <button type="button" className="button" onClick={() => setShow(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function Comparison() {
  const { id } = useParams();
  return <RequestDetail key={id} id={id} />;
}

function RequestDetail({ id }) {
  const [weights, setWeights] = useState({ price: 50, delivery: 30, rating: 20 });
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const validWeights = Object.values(weights).some(Boolean);
  const query = validWeights ? new URLSearchParams(weights).toString() : '';
  const state = useLoad('/rfqs/' + id + '?' + query);
  const rfq = state.data;
  async function createOrder() {
    setError('');
    setBusy(true);
    try {
      await api.post('/rfqs/' + id + '/order', { quoteId: selected });
      navigate('/app/orders');
    } catch (err) {
      setError(errorText(err));
      state.reload();
    } finally {
      setBusy(false);
    }
  }
  if (!rfq || state.error) return <LoadState state={state} />;
  return (
    <>
      <Link className="back-link" to="/app/rfqs">
        ← RFQ history
      </Link>
      <Heading title={rfq.title} action={<Badge value={rfq.status} />}>
        Deadline {dateTime(rfq.deadline)} · {rfq.lines.length} requested{' '}
        {rfq.lines.length === 1 ? 'item' : 'items'}
      </Heading>
      <ShareLink rfq={rfq} />
      <section className="panel padded">
        <details>
          <summary>Requested items</summary>
          <ul className="line-list">
            {rfq.lines.map((line) => (
              <li key={line.itemId}>
                <span>{line.name}</span>
                <b>
                  {line.quantity} {line.unit}
                </b>
              </li>
            ))}
          </ul>
        </details>
      </section>
      <section className="panel">
        <header className="panel-head">
          <h2>Quotation comparison</h2>
          <button className="text-button" disabled={state.loading} onClick={state.reload}>
            Refresh quotes
          </button>
        </header>
        {!rfq.quotes.length ? (
          <Empty title="Waiting for quotations">
            Share the supplier link. Submitted quotations will appear here when you refresh.
          </Empty>
        ) : (
          <>
            <PrioritySliders weights={weights} setWeights={setWeights} />
            {!validWeights ? (
              <div className="inset">
                <Notice>Give at least one factor a positive weight to see scores.</Notice>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Supplier</th>
                      <th className="num">Quote total</th>
                      <th>Delivery</th>
                      <th>Rating</th>
                      <th className="num">Score / 100</th>
                      <th>Selection</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rfq.quotes.map((q, i) => (
                      <tr key={q._id} className={i === 0 ? 'best-row' : ''}>
                        <td>
                          <strong>{q.name}</strong>
                          {i === 0 && <small className="top-score">Top score</small>}
                          <details className="quote-lines">
                            <summary>Item prices</summary>
                            <small>{q.phone}</small>
                            {q.lines.map((line) => {
                              const item = rfq.lines.find((row) => row.itemId === line.itemId);
                              return (
                                <small key={line.itemId}>
                                  {item.name} · {money(line.unitPaise)}/{item.unit}
                                </small>
                              );
                            })}
                          </details>
                        </td>
                        <td className="num">{money(q.totalPaise)}</td>
                        <td>{q.deliveryDays}d</td>
                        <td>
                          {q.rating ?? '3'} / 5{q.rating === null && <small>Neutral</small>}
                        </td>
                        <td className="num">
                          <strong>{q.score.toFixed(1)}</strong>
                        </td>
                        <td>
                          {rfq.order ? (
                            rfq.order.quoteId === q._id ? (
                              'Ordered'
                            ) : (
                              '—'
                            )
                          ) : (
                            <label className="choice">
                              <input
                                type="radio"
                                name="winner"
                                checked={selected === q._id}
                                onChange={() => setSelected(q._id)}
                                aria-label={'Select ' + q.name}
                              />{' '}
                              Select
                            </label>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="panel-bottom">
              <details>
                <summary>How scores work</summary>
                <p>
                  Each factor receives a value from 0 to 1 across these quotes. Lower price and
                  fewer delivery days score higher. A higher rating scores higher. Equal values get
                  1, and unrated suppliers use 3/5. Multiply each value by its weight, add them,
                  divide by the sum of weights and multiply by 100.
                </p>
                <p>
                  Ties are sorted by lower price, faster delivery, then earlier submission. You can
                  choose any quote.
                </p>
              </details>
              <Notice>{error}</Notice>
              {rfq.order ? (
                <Link className="button" to="/app/orders">
                  View purchase orders
                </Link>
              ) : (
                <>
                  <p className="hint">Creating an order closes this RFQ to further quotations.</p>
                  <button
                    className="button primary"
                    disabled={!selected || busy || !validWeights || state.loading}
                    onClick={createOrder}
                  >
                    Generate purchase order
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </section>
      <ReorderForm id={id} />
    </>
  );
}
