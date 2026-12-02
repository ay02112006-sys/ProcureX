import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, errorText, useLoad } from '../api/client';
import { Brand, dateTime, LoadState, money, Notice } from '../components/Ui';

export default function PublicQuote() {
  const { token } = useParams();
  return <SupplierForm key={token} token={token} />;
}

function SupplierForm({ token }) {
  const state = useLoad('/public/' + token);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/public/' + token + '/quotes', {
        name: form.get('name'),
        phone: form.get('phone'),
        deliveryDays: form.get('deliveryDays'),
        lines: state.data.lines.map((line) => ({
          itemId: line.itemId,
          unitPrice: form.get(line.itemId)
        }))
      });
      setReceipt(data);
    } catch (err) {
      setError(errorText(err));
      if (err.response?.status === 410) state.reload();
    } finally {
      setBusy(false);
    }
  }
  const rfq = state.data;
  return (
    <div className="public-shell">
      <header>
        <Brand tone="dark" />
      </header>
      <main className="public-form">
        {!rfq || state.error ? (
          <LoadState state={state} />
        ) : receipt ? (
          <>
            <h1>Quotation received</h1>
            <p>
              Your quote for <strong>{rfq.title}</strong> has been sent to the buyer.
            </p>
            <div className="receipt">
              <span>Quotation total</span>
              <strong>{money(receipt.totalPaise)}</strong>
            </div>
          </>
        ) : (
          <>
            <h1>{rfq.title}</h1>
            <p>
              Quotation deadline <strong>{dateTime(rfq.deadline)}</strong>
            </p>
            {rfq.closed ? (
              <Notice>This request is closed. It is no longer accepting quotations.</Notice>
            ) : (
              <form onSubmit={submit} className="form-stack">
                <fieldset>
                  <legend>Your details</legend>
                  <label>
                    Supplier name
                    <input name="name" autoComplete="organization" maxLength="80" required />
                  </label>
                  <label>
                    Phone number
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      placeholder="10 digits or +country code"
                    />
                    <small>One quotation per phone number.</small>
                  </label>
                </fieldset>
                <fieldset>
                  <legend>Unit prices</legend>
                  <p className="muted">Enter your price in rupees for one unit of each item.</p>
                  {rfq.lines.map((line) => (
                    <label className="public-item" key={line.itemId}>
                      <span>
                        <b>{line.name}</b>
                        <small>
                          Requested {line.quantity} {line.unit}
                        </small>
                      </span>
                      <span className="price-entry">
                        <small>₹ / {line.unit}</small>
                        <input
                          name={line.itemId}
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          max="100000"
                          step="0.01"
                          placeholder="0.00"
                          required
                          aria-label={'Unit price for ' + line.name}
                        />
                      </span>
                    </label>
                  ))}
                </fieldset>
                <label>
                  Delivery time (days after order)
                  <input
                    name="deliveryDays"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="365"
                    step="1"
                    required
                  />
                </label>
                <Notice>{error}</Notice>
                <button className="button primary" disabled={busy}>
                  {busy ? 'Sending…' : 'Submit quotation'}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
