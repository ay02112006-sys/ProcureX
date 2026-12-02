import React from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useLoad } from '../api/client';
import { Heading, LoadState } from '../components/Ui';
import { RfqTable } from './RfqHistory';

export default function Dashboard() {
  const buyer = useOutletContext();
  const state = useLoad('/rfqs');
  const rows = state.data || [];
  const stats = [
    ['Open requests', rows.filter((r) => r.status === 'Open').length, '/app/rfqs'],
    ['Quotations received', rows.reduce((sum, r) => sum + r.quoteCount, 0), '/app/rfqs'],
    ['Purchase orders', rows.filter((r) => r.order).length, '/app/orders']
  ];
  return (
    <>
      <Heading
        title="Dashboard"
        action={
          <Link className="button primary mobile-create" to="/app/rfqs/new">
            + Create RFQ
          </Link>
        }
      >
        {buyer.name} · Purchasing overview
      </Heading>
      {!state.data || state.error ? (
        <LoadState state={state} />
      ) : (
        <>
          <div className="metrics">
            {stats.map(([label, value, link]) => (
              <Link key={label} to={link}>
                <span>{label}</span>
                <strong>{value}</strong>
              </Link>
            ))}
          </div>
          <section className="panel">
            <header className="panel-head">
              <h2>Recent requests</h2>
              <Link to="/app/rfqs">View all</Link>
            </header>
            <RfqTable rows={rows.slice(0, 5)} />
          </section>
          {rows.length === 0 && (
            <p className="hint">
              Start by adding your <Link to="/app/items">regular items</Link>. You can add{' '}
              <Link to="/app/suppliers">supplier contacts</Link> whenever you need them.
            </p>
          )}
        </>
      )}
    </>
  );
}
