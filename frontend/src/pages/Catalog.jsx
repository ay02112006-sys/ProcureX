import React, { useState } from 'react';
import { api, errorText, useLoad } from '../api/client';
import { Empty, Heading, LoadState, Notice } from '../components/Ui';

export default function Catalog({ kind }) {
  const isItem = kind === 'items';
  const label = isItem ? 'item' : 'supplier';
  const title = isItem ? 'Items' : 'Suppliers';
  const state = useLoad('/' + kind);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function open(row) {
    setError('');
    setEditing(row);
    window.scrollTo(0, 0);
  }
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      if (editing._id) await api.put('/' + kind + '/' + editing._id, values);
      else await api.post('/' + kind, values);
      setEditing(null);
      state.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(row) {
    if (!window.confirm('Delete ' + row.name + ' from your ' + kind + '?')) return;
    setBusy(true);
    setError('');
    try {
      await api.delete('/' + kind + '/' + row._id);
      if (editing?._id === row._id) setEditing(null);
      state.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading
        title={title}
        action={
          <button className="button primary" disabled={busy} onClick={() => open({})}>
            + Add {label}
          </button>
        }
      >
        {isItem
          ? 'Manage the items, units and quantities your kitchen buys regularly.'
          : 'Manage supplier contacts and the ratings used to compare their quotes.'}
      </Heading>
      <Notice>{error}</Notice>
      {editing && (
        <section className="panel padded">
          <h2>
            {editing._id ? 'Edit ' : 'Add '}
            {label}
          </h2>
          <form key={editing._id || 'new'} onSubmit={save} className="form-stack">
            <div className="form-grid">
              <label>
                {isItem ? 'Item name' : 'Supplier name'}
                <input name="name" required maxLength="80" defaultValue={editing.name} />
              </label>
              {isItem ? (
                <>
                  <label>
                    Unit
                    <select name="unit" defaultValue={editing.unit || 'kg'}>
                      {['kg', 'litre', 'packet', 'piece'].map((unit) => (
                        <option key={unit}>{unit}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Usual quantity
                    <input
                      name="usualQuantity"
                      type="number"
                      min="0.001"
                      max="10000"
                      step="0.001"
                      required
                      defaultValue={editing.usualQuantity || 1}
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Phone number
                    <input
                      name="phone"
                      type="tel"
                      required
                      defaultValue={editing.phone}
                      placeholder="10 digits or +country code"
                    />
                  </label>
                  <label>
                    Email (optional)
                    <input name="email" type="email" defaultValue={editing.email} />
                  </label>
                  <label>
                    Supplier rating
                    <select name="rating" defaultValue={editing.rating ?? ''}>
                      <option value="">Unrated</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>
            <div className="actions">
              <button className="button primary" disabled={busy}>
                Save {label}
              </button>
              <button
                className="button"
                type="button"
                disabled={busy}
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
      <section className="panel">
        {!state.data || state.error ? (
          <LoadState state={state} />
        ) : state.data.length === 0 ? (
          <Empty title={'No ' + kind + ' yet'}>Add your first {label} to get started.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {(isItem
                    ? ['Item', 'Unit', 'Usual quantity']
                    : ['Supplier', 'Phone', 'Email', 'Rating']
                  ).map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.data.map((row) => (
                  <tr key={row._id}>
                    <td>
                      <strong>{row.name}</strong>
                    </td>
                    {isItem ? (
                      <>
                        <td>{row.unit}</td>
                        <td>{row.usualQuantity}</td>
                      </>
                    ) : (
                      <>
                        <td>{row.phone}</td>
                        <td>{row.email || '—'}</td>
                        <td>{row.rating ? row.rating + ' / 5' : 'Unrated'}</td>
                      </>
                    )}
                    <td>
                      <div className="row-actions">
                        <button className="text-button" disabled={busy} onClick={() => open(row)}>
                          Edit
                        </button>
                        <button
                          className="text-button danger"
                          disabled={busy}
                          onClick={() => remove(row)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
