import React, { useState } from 'react';

export default function ShareLink({ rfq }) {
  const [message, setMessage] = useState('');
  const url = window.location.origin + '/q/' + rfq.token;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Link copied.');
    } catch {
      setMessage('Select the link above and copy it manually.');
    }
  }
  const whatsapp =
    'https://wa.me/?text=' + encodeURIComponent('Please quote for ' + rfq.title + ': ' + url);
  return (
    <section className="panel padded">
      <h2>Supplier link</h2>
      <p className="muted">Anyone with this link can quote while the request is open.</p>
      <div className="share-line">
        <input
          aria-label="Public quotation link"
          value={url}
          readOnly
          onFocus={(e) => e.target.select()}
        />
        <button className="button" onClick={copy}>
          Copy link
        </button>
        <a className="button" href={whatsapp} target="_blank" rel="noreferrer">
          Share on WhatsApp
        </a>
      </div>
      {message && <small role="status">{message}</small>}
    </section>
  );
}
