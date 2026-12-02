import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText, useLoad } from '../api/client';
import { Badge, dateTime, Empty, Heading, LoadState, money, Notice } from '../components/Ui';

function OrderRow({ order, reload }) {
  const [rating, setRating] = useState(String(order.rating ?? ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const next = { Sent: 'Accepted', Accepted: 'Delivered' }[order.status];
  const path = '/orders/' + order.rfqId;
  useEffect(() => {
    setRating(String(order.rating ?? ''));
  }, [order.rating]);

  async function act(task) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (task === 'pdf') {
        const response = await api.get(path + '/pdf', { responseType: 'blob' });
        const url = URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'PO-' + order.rfqId.toUpperCase() + '.pdf';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } else {
        if (task === 'status') await api.patch(path + '/status', { status: next });
        else {
          await api.put(path + '/rating', { rating });
          setMessage('Supplier rating saved.');
        }
        reload();
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="order-row">
      <div className="split">
        <div>
          <Link className="order-title" to={'/app/rfqs/' + order.rfqId}>
            {order.title}
          </Link>
          <p className="muted">
            {order.name} · {dateTime(order.createdAt, true)}
          </p>
        </div>
        <Badge value={order.status} />
      </div>
      <div className="order-values">
        <strong>{money(order.totalPaise)}</strong>
        <span>{order.deliveryDays} day delivery</span>
      </div>
      <div className="actions">
        <button className="button" disabled={busy} onClick={() => act('pdf')}>
          Download PDF
        </button>
        {next && (
          <button className="button primary" disabled={busy} onClick={() => act('status')}>
            Mark {next.toLowerCase()}
          </button>
        )}
      </div>
      {order.status === 'Delivered' && (
        <form
          className="rating-form"
          onSubmit={(e) => {
            e.preventDefault();
            act('rate');
          }}
        >
          <label>
            Current supplier rating
            <select value={rating} onChange={(e) => setRating(e.target.value)} required>
              <option value="">Unrated</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
          <button className="button" disabled={busy || !rating}>
            Save rating
          </button>
        </form>
      )}
      <Notice>{error}</Notice>
      <Notice success>{message}</Notice>
    </article>
  );
}

export default function Orders() {
  const state = useLoad('/orders');
  return (
    <>
      <Heading title="Purchase orders">
        Download an order, update its delivery status or rate a supplier after delivery.
      </Heading>
      <section className="panel">
        {!state.data || state.error ? (
          <LoadState state={state} />
        ) : !state.data.length ? (
          <Empty title="No purchase orders yet">
            Select a supplier quotation from an <Link to="/app/rfqs">RFQ</Link> to generate an
            order.
          </Empty>
        ) : (
          state.data.map((order) => (
            <OrderRow key={order.rfqId} order={order} reload={state.reload} />
          ))
        )}
      </section>
    </>
  );
}
