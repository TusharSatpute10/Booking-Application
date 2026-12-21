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

function format(value) {
  return String(value).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function Entry({close, saved, ordering, bookings}) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState('');
  const available = bookings.filter(b => Number(b.pending) > 0);
  const selected = available.find(b => String(b.id) === key);
  useEffect(() => {dialog.current.showModal()}, []);
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (ordering && Number(data.qty) > Number(selected.pending)) {
      setError('Order exceeds pending quantity. Only ' + format(selected.pending) + ' remaining.');
      return;
    }
    setBusy(true);
    try {
      const result = await api(ordering ? 'orders' : 'bookings', data);
      saved(ordering ? 'Order OR-' + result.id + ' placed.' : 'Booking BK-' + result.id + ' saved.');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <dialog ref={dialog} onCancel={e => busy ? e.preventDefault() : close()} aria-labelledby="title">
    <form onSubmit={submit} onChange={() => setError('')}>
      <header><h2 id="title">{ordering ? 'Place order' : 'New booking'}</h2>
        <button type="button" className="close" aria-label="Close" disabled={busy} onClick={close}>×</button>
      </header>
      {ordering ? <>
        <label>Select booking<select name="booking" required value={key} onChange={e => setKey(e.target.value)}>
          <option value="">Choose a booking</option>
          {available.map(b => <option key={b.id} value={b.id}>BK-{b.id} - {b.party} (Pending: {format(b.pending)})</option>)}
        </select></label>
        {selected && <div className="info">
          <div>Party name <strong>{selected.party}</strong></div>
          <div>Item <strong>{selected.item}</strong></div>
          <div>Pending qty <strong>{format(selected.pending)}</strong></div>
        </div>}
      </> : <>
        <label>Booking ID<input readOnly value="Assigned when saved"/></label>
        <label>Customer / Party name<input name="party" required maxLength="200" pattern=".*\S.*" autoFocus/></label>
        <label>Item / Material<input name="item" required maxLength="200" pattern=".*\S.*"/></label>
      </>}
      <div className="pair">
        <label>{ordering ? 'Order' : 'Booked'} qty<input type="number" name="qty" min="0.001" step="0.001" required /></label>
        <label>{ordering ? 'Order' : 'Booking'} date<input type="date" name="date" required defaultValue={today()}/></label>
      </div>
      {ordering && <label>Remarks / Vehicle no. (optional)<input name="remarks" maxLength="500"/></label>}
      {error && <div role="alert">{error}</div>}
      <button disabled={busy}>{busy ? 'Saving…' : ordering ? 'Place order' : 'Save booking'}</button>
    </form>
  </dialog>
}

function App() {
  const [open, setOpen] = useState('');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  async function refresh() {
    try {setData(await api('dashboard')); setError('')}
    catch (err) {setError(err.message)}
  }
  useEffect(() => {refresh()}, []);
  function saved(message) {
    setOpen('');
    setNotice(message);
    refresh();
  }
  const canOrder = data?.bookings.some(b => Number(b.pending) > 0);
  return <main>
    <button onClick={() => setOpen('booking')}>New booking</button>
    <button disabled={!canOrder} onClick={() => setOpen('order')}>Place order</button>
    <div role="status">{notice}</div>
    {error && <div role="alert">{error}</div>}
    {open && <Entry ordering={open === 'order'} bookings={data?.bookings ?? []} close={() => setOpen('')} saved={saved}/>}
  </main>
}

createRoot(document.getElementById('root')).render(<App/>);
