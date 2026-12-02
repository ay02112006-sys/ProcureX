import React from 'react';
import { Link } from 'react-router-dom';
import { useLoad } from '../api/client';
import { Badge, dateTime, Empty, Heading, LoadState } from '../components/Ui';

export function RfqTable({ rows }) {
  if (!rows.length)
    return (
      <Empty title="No purchase requests yet">
        Create an RFQ to collect your first supplier quotations.
      </Empty>
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Request</th>
            <th>Deadline</th>
            <th className="num">Quotes</th>
            <th>Status</th>
            <th>
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id}>
              <td>
                <Link className="row-link" to={'/app/rfqs/' + row._id}>
                  {row.title}
                </Link>
                <small>
                  {row.lines.length} {row.lines.length === 1 ? 'item' : 'items'}
                </small>
              </td>
              <td>{dateTime(row.deadline)}</td>
              <td className="num">{row.quoteCount}</td>
              <td>
                <Badge value={row.status} />
              </td>
              <td className="num">
                <Link to={'/app/rfqs/' + row._id} aria-label={'View ' + row.title}>
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function RfqHistory() {
  const state = useLoad('/rfqs');
  return (
    <>
      <Heading
        title="RFQ history"
        action={
          <Link className="button primary mobile-create" to="/app/rfqs/new">
            + Create RFQ
          </Link>
        }
      >
        Open a request to share its link, compare quotes or reorder.
      </Heading>
      <section className="panel">
        {!state.data || state.error ? <LoadState state={state} /> : <RfqTable rows={state.data} />}
      </section>
    </>
  );
}
