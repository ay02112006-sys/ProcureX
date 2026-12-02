import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLoad } from '../api/client';
import { dateTime, Empty, Heading, LoadState, money } from '../components/Ui';
import PriceChart from '../components/PriceChart';

export default function PriceHistory() {
  const state = useLoad('/price-history');
  const [selected, setSelected] = useState('');
  const group = state.data?.find((row) => row.key === selected) || state.data?.[0];
  return (
    <>
      <Heading title="Price history">Compare past unit prices for the same item and unit.</Heading>
      {!state.data || state.error ? (
        <LoadState state={state} />
      ) : !group ? (
        <section className="panel">
          <Empty title="No prices recorded">
            History starts when a supplier submits a quotation.
          </Empty>
        </section>
      ) : (
        <>
          <section className="panel padded">
            <label className="item-select">
              Item and unit
              <select value={group.key} onChange={(e) => setSelected(e.target.value)}>
                {state.data.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.name} · {g.unit}
                  </option>
                ))}
              </select>
            </label>
            <PriceChart group={group} />
          </section>
          <section className="panel">
            <header className="panel-head">
              <h2>Quotation prices</h2>
            </header>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Supplier</th>
                    <th>Request</th>
                    <th className="num">Price / {group.unit}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...group.rows].reverse().map((row) => (
                    <tr key={row.rfqId + row.phone}>
                      <td>{dateTime(row.date)}</td>
                      <td>{row.supplier}</td>
                      <td>
                        <Link to={'/app/rfqs/' + row.rfqId}>{row.title}</Link>
                      </td>
                      <td className="num">{money(row.unitPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
