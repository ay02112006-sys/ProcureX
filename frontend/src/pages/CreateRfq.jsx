import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText, useLoad } from '../api/client';
import { Empty, Heading, LoadState, localDate, Notice } from '../components/Ui';

export default function CreateRfq() {
  const items = useLoad('/items');
  const [selected, setSelected] = useState({});
  const [deadline, setDeadline] = useState(() => localDate());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  function toggle(item) {
    const next = { ...selected };
    if (item._id in next) delete next[item._id];
    else next[item._id] = item.usualQuantity;
    setSelected(next);
  }
  async function submit(event) {
    event.preventDefault();
    const lines = Object.entries(selected).map(([itemId, quantity]) => ({ itemId, quantity }));
    if (!lines.length) {
      setError('Select at least one item.');
      return;
    }
    const title = new FormData(event.currentTarget).get('title');
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/rfqs', {
        title,
        lines,
        deadline: new Date(deadline).toISOString()
      });
      navigate('/app/rfqs/' + data._id);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading title="Create RFQ">Choose what you need and when quotations should close.</Heading>
      {!items.data || items.error ? (
        <LoadState state={items} />
      ) : items.data.length === 0 ? (
        <section className="panel">
          <Empty title="Add your first item">
            Your request uses items from your catalog. <Link to="/app/items">Go to items</Link>
          </Empty>
        </section>
      ) : (
        <form onSubmit={submit} className="panel padded form-stack">
          <div className="form-grid">
            <label>
              Request title
              <input
                name="title"
                required
                maxLength="100"
                placeholder="e.g. Weekly pantry restock"
              />
            </label>
            <label>
              Quotation deadline
              <input
                type="datetime-local"
                value={deadline}
                min={localDate(0)}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
              <small>Shown in your local time.</small>
            </label>
          </div>
          <fieldset>
            <legend>Requested items</legend>
            <div className="pick-list">
              {items.data.map((item) => {
                const checked = item._id in selected;
                return (
                  <div key={item._id} className={'pick-row ' + (checked ? 'picked' : '')}>
                    <label className="check-label">
                      <input type="checkbox" checked={checked} onChange={() => toggle(item)} />
                      <span>
                        {item.name}
                        <small>
                          Usually {item.usualQuantity} {item.unit}
                        </small>
                      </span>
                    </label>
                    <div className="quantity">
                      <input
                        type="number"
                        aria-label={'Quantity for ' + item.name}
                        disabled={!checked}
                        required={checked}
                        min="0.001"
                        max="10000"
                        step="0.001"
                        value={checked ? selected[item._id] : ''}
                        onChange={(e) => setSelected({ ...selected, [item._id]: e.target.value })}
                      />
                      <span>{item.unit}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
          <Notice>{error}</Notice>
          <div className="actions">
            <button className="button primary" disabled={busy}>
              Create request
            </button>
            <Link className="button" to="/app/rfqs">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </>
  );
}
