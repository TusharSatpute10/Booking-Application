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

const paths = {
  booked: 'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  ordered: 'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
  pending: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  plus: 'M12 5v14M5 12h14',
  date: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18'
};

function Icon({name, size=20}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

function Records({rows, orders=false}) {
  const title = orders ? 'Orders' : 'Bookings';
  const headings = orders ? ['Order ID','Booking ID','Party','Item','Order qty','Order date']
    : ['Booking ID','Party','Item','Booked qty','Ordered qty','Pending qty','Status'];
  return <section className="records">
    <h2><Icon name={orders ? 'ordered' : 'booked'}/>{title}</h2>
    <div className="scroll">
      <table aria-label={title}>
        <thead><tr>{headings.map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(row => {
          const status = !Number(row.pending) ? 'Completed' : Number(row.ordered) ? 'Partial' : 'Pending';
          const cells = orders
            ? ['OR-'+row.id, 'BK-'+row.booking, row.party, row.item, format(row.qty), prettyDate(row.date)]
            : ['BK-'+row.id, row.party, row.item, format(row.booked), format(row.ordered),
              format(row.pending), <span className={status}>{status}</span>];
          return <tr key={row.id}>{cells.map((value,i) =>
            <td key={headings[i]} data-label={headings[i]}>{value}</td>)}</tr>
        })}</tbody>
      </table>
    </div>
    {!rows.length && <div className="empty">
      <strong>No {title.toLowerCase()} yet</strong>
      {orders ? 'Orders placed against a booking will appear here.' : 'Select New booking to add your first booking.'}
    </div>}
  </section>
}

function prettyDate(value) {
  return new Date(value+'T12:00:00').toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'});
}

function Dashboard({data}) {
  return <>
    <div className="cards">
      {['booked','ordered','pending'].map(key => <div className={'card '+key} key={key}>
        <div className="symbol"><Icon name={key} size={26}/></div>
        <div>Total {key} qty<strong>{format(data.totals[key])}</strong></div>
      </div>)}
    </div>
    <Records rows={data.bookings}/>
    <Records rows={data.orders} orders/>
  </>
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
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  return <>
    <div className="bar"><header>
      <div className="brand">
        <svg aria-hidden="true" width="38" height="38" viewBox="0 0 40 40">
          <path fill="#71b7ff" d="M2 7 12 2h26L28 7v5H2zm27 7 9-5v5l-9 5zm0 16 9-5v6l-9 5z"/>
          <path fill="white" d="M2 8h25v5H2zm9 7h7v12h-7zM2 29h25v6H2z"/>
        </svg>ICON STEEL
      </div>
      <div className="date"><Icon name="date" size={17}/>{prettyDate(today())}</div>
    </header></div>
    <main>
      <header className="heading">
        <h1>Bookings &amp; orders</h1>
        <div className="actions">
          <button className="secondary" disabled={!canOrder} onClick={() => setOpen('order')}><Icon name="ordered" size={17}/>Place order</button>
          <button onClick={() => setOpen('booking')}><Icon name="plus"/>New booking</button>
        </div>
      </header>
      {error && <div role="alert">{error}</div>}
      {data ? <Dashboard data={data}/> : !error && 'Loading bookings…'}
      {notice && <div role="status">{notice}</div>}
      {open && <Entry ordering={open === 'order'} bookings={data?.bookings ?? []} close={() => setOpen('')} saved={saved}/>}
    </main>
  </>
}

createRoot(document.getElementById('root')).render(<App/>);
