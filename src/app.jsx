import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';

function today() {
  const now = new Date();
  return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

async function api(path, data) {
  const response = await fetch('/api/' + path, data && {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function Entry({close, saved}) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {dialog.current.showModal()}, []);
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const result = await api('bookings', data);
      saved('Booking BK-' + result.id + ' saved.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <dialog ref={dialog} onCancel={e => busy ? e.preventDefault() : close()} aria-labelledby="title">
    <form onSubmit={submit}>
      <header><h2 id="title">New booking</h2>
        <button type="button" className="close" aria-label="Close" disabled={busy} onClick={close}>×</button>
      </header>
      <label>Booking ID<input readOnly value="Assigned when saved"/></label>
      <label>Customer / Party name<input name="party" required maxLength="200" pattern=".*\S.*" autoFocus/></label>
      <label>Item / Material<input name="item" required maxLength="200" pattern=".*\S.*"/></label>
      <div className="pair">
        <label>Booked qty<input type="number" name="qty" min="0.001" step="0.001" required /></label>
        <label>Booking date<input type="date" name="date" required defaultValue={today()}/></label>
      </div>
      {error && <div role="alert">{error}</div>}
      <button disabled={busy}>{busy ? 'Saving…' : 'Save booking'}</button>
    </form>
  </dialog>
}

function App() {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  return <main>
    <button onClick={() => setOpen(true)}>New booking</button>
    <div role="status">{notice}</div>
    {open && <Entry close={() => setOpen(false)} saved={message => {setNotice(message); setOpen(false)}}/>}
  </main>
}

createRoot(document.getElementById('root')).render(<App/>);
