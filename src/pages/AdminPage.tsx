import { useEffect, useState, type FormEvent } from 'react';
import { api, formatNzd } from '../lib/api';

type Tab =
  | 'bookings'
  | 'walkin'
  | 'tiers'
  | 'extras'
  | 'fleet'
  | 'blackouts'
  | 'giftcards'
  | 'enquiries'
  | 'settings';

export function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('bookings');

  useEffect(() => {
    api
      .adminMe()
      .then(() => setAuthed(true))
      .catch(() => setAuthed(false))
      .finally(() => setChecking(false));
  }, []);

  async function login(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.adminLogin(password);
      setAuthed(true);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  }

  async function logout() {
    await api.adminLogout();
    setAuthed(false);
  }

  if (checking) {
    return (
      <div className="page">
        <div className="wrap muted">Checking session…</div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="page">
        <div className="wrap">
          <form className="page-card form-grid" onSubmit={login}>
            <p className="eyebrow">Operator</p>
            <h2 style={{ fontSize: '1.8rem' }}>Admin login</h2>
            <div className="form-row">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="error">{error}</p>}
            <button type="submit" className="btn btn-primary">
              Sign in
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'bookings', label: 'Bookings' },
    { id: 'walkin', label: 'Add booking' },
    { id: 'tiers', label: 'Rates' },
    { id: 'extras', label: 'Extras' },
    { id: 'fleet', label: 'Fleet' },
    { id: 'blackouts', label: 'Blackouts' },
    { id: 'giftcards', label: 'Gift cards' },
    { id: 'enquiries', label: 'Enquiries' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="page">
      <div className="wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <p className="eyebrow">Operator dashboard</p>
            <h2 style={{ fontSize: '2rem', marginTop: 8 }}>Admin</h2>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
        <div className="admin-tabs">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'bookings' && <BookingsPanel />}
        {tab === 'walkin' && <WalkInPanel />}
        {tab === 'tiers' && <TiersPanel />}
        {tab === 'extras' && <ExtrasPanel />}
        {tab === 'fleet' && <FleetPanel />}
        {tab === 'blackouts' && <BlackoutsPanel />}
        {tab === 'giftcards' && <GiftCardsPanel />}
        {tab === 'enquiries' && <EnquiriesPanel />}
        {tab === 'settings' && <SettingsPanel />}
      </div>
    </div>
  );
}

function BookingsPanel() {
  const [bookings, setBookings] = useState<Array<Record<string, unknown>>>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  async function load() {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (status) params.set('status', status);
    const res = await api.adminGet<{ bookings: Array<Record<string, unknown>> }>(
      `/bookings?${params}`,
    );
    setBookings(res.bookings);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function update(id: number, patch: Record<string, string>) {
    await api.adminPatch(`/bookings/${id}`, patch);
    await load();
  }

  return (
    <div className="page-card wide form-grid">
      <div className="form-inline">
        <div className="form-row">
          <label>Search</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, ref" />
        </div>
        <div className="form-row">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="pending">pending</option>
            <option value="confirmed">confirmed</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => load()}>
        Refresh
      </button>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Ref</th>
              <th>When</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Status</th>
              <th>Payment</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={String(b.id)}>
                <td>{String(b.reference)}</td>
                <td>
                  {String(b.rental_date)}
                  <br />
                  {String(b.start_time).slice(0, 5)} · {String(b.ski_count)} ski(s)
                </td>
                <td>
                  {String(b.customer_name)}
                  <br />
                  <span className="muted">{String(b.customer_email)}</span>
                </td>
                <td>{formatNzd(Number(b.total_nzd))}</td>
                <td>
                  <select
                    value={String(b.status)}
                    onChange={(e) => update(Number(b.id), { status: e.target.value })}
                  >
                    <option value="pending">pending</option>
                    <option value="confirmed">confirmed</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </td>
                <td>
                  <select
                    value={String(b.payment_status)}
                    onChange={(e) => update(Number(b.id), { payment_status: e.target.value })}
                  >
                    <option value="unpaid">unpaid</option>
                    <option value="deposit_paid">deposit_paid</option>
                    <option value="paid">paid</option>
                    <option value="refunded">refunded</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WalkInPanel() {
  const [tiers, setTiers] = useState<Array<Record<string, unknown>>>([]);
  const [form, setForm] = useState({
    tier_id: 0,
    ski_count: 1,
    rider_count: 1,
    rental_date: '',
    start_time: '09:00',
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    notes: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.adminGet<{ tiers: Array<Record<string, unknown>> }>('/tiers').then((res) => {
      setTiers(res.tiers);
      if (res.tiers[0]) setForm((f) => ({ ...f, tier_id: Number(res.tiers[0].id) }));
    });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.adminPost<{ booking: Record<string, unknown> }>('/bookings', form);
      setMessage(`Created ${String(res.booking.reference)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  return (
    <form className="page-card form-grid" onSubmit={submit}>
      <h3>Walk-in / phone booking</h3>
      <div className="form-row">
        <label>Tier</label>
        <select
          value={form.tier_id}
          onChange={(e) => setForm({ ...form, tier_id: Number(e.target.value) })}
        >
          {tiers.map((t) => (
            <option key={String(t.id)} value={Number(t.id)}>
              {String(t.label)} — {formatNzd(Number(t.price_nzd))}
            </option>
          ))}
        </select>
      </div>
      <div className="form-inline">
        <div className="form-row">
          <label>Date</label>
          <input
            type="date"
            value={form.rental_date}
            onChange={(e) => setForm({ ...form, rental_date: e.target.value })}
            required
          />
        </div>
        <div className="form-row">
          <label>Start</label>
          <input
            type="time"
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="form-inline">
        <div className="form-row">
          <label>Skis</label>
          <input
            type="number"
            min={1}
            max={4}
            value={form.ski_count}
            onChange={(e) => setForm({ ...form, ski_count: Number(e.target.value) })}
          />
        </div>
        <div className="form-row">
          <label>Riders</label>
          <input
            type="number"
            min={1}
            value={form.rider_count}
            onChange={(e) => setForm({ ...form, rider_count: Number(e.target.value) })}
          />
        </div>
      </div>
      <div className="form-row">
        <label>Name</label>
        <input
          value={form.customer_name}
          onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
          required
        />
      </div>
      <div className="form-inline">
        <div className="form-row">
          <label>Email</label>
          <input
            type="email"
            value={form.customer_email}
            onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
            required
          />
        </div>
        <div className="form-row">
          <label>Phone</label>
          <input
            value={form.customer_phone}
            onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="form-row">
        <label>Notes</label>
        <textarea
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      <button type="submit" className="btn btn-primary">
        Create booking
      </button>
    </form>
  );
}

function TiersPanel() {
  const [tiers, setTiers] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    api.adminGet<{ tiers: Array<Record<string, unknown>> }>('/tiers').then((r) => setTiers(r.tiers));
  }, []);

  async function save(id: number, price_nzd: number, is_active: boolean) {
    await api.adminPatch(`/tiers/${id}`, { price_nzd, is_active });
    const r = await api.adminGet<{ tiers: Array<Record<string, unknown>> }>('/tiers');
    setTiers(r.tiers);
  }

  return (
    <div className="page-card wide table-wrap">
      <table>
        <thead>
          <tr>
            <th>Label</th>
            <th>Minutes</th>
            <th>Price NZD</th>
            <th>Active</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((t) => (
            <TierRow key={String(t.id)} tier={t} onSave={save} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TierRow({
  tier,
  onSave,
}: {
  tier: Record<string, unknown>;
  onSave: (id: number, price: number, active: boolean) => Promise<void>;
}) {
  const [price, setPrice] = useState(Number(tier.price_nzd));
  const [active, setActive] = useState(Boolean(tier.is_active));
  return (
    <tr>
      <td>{String(tier.label)}</td>
      <td>{String(tier.duration_minutes)}</td>
      <td>
        <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
      </td>
      <td>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
      </td>
      <td>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onSave(Number(tier.id), price, active)}
        >
          Save
        </button>
      </td>
    </tr>
  );
}

function ExtrasPanel() {
  const [extras, setExtras] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    api
      .adminGet<{ extras: Array<Record<string, unknown>> }>('/extras')
      .then((r) => setExtras(r.extras));
  }, []);

  async function save(id: number, price_nzd: number, is_active: boolean) {
    await api.adminPatch(`/extras/${id}`, { price_nzd, is_active });
    const r = await api.adminGet<{ extras: Array<Record<string, unknown>> }>('/extras');
    setExtras(r.extras);
  }

  return (
    <div className="page-card wide table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Unit</th>
            <th>Price</th>
            <th>Active</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {extras.map((ex) => (
            <ExtraRow key={String(ex.id)} extra={ex} onSave={save} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ExtraRow({
  extra,
  onSave,
}: {
  extra: Record<string, unknown>;
  onSave: (id: number, price: number, active: boolean) => Promise<void>;
}) {
  const [price, setPrice] = useState(Number(extra.price_nzd));
  const [active, setActive] = useState(Boolean(extra.is_active));
  return (
    <tr>
      <td>{String(extra.name)}</td>
      <td>{String(extra.price_unit)}</td>
      <td>
        <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
      </td>
      <td>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
      </td>
      <td>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onSave(Number(extra.id), price, active)}
        >
          Save
        </button>
      </td>
    </tr>
  );
}

function FleetPanel() {
  const [fleet, setFleet] = useState<Array<Record<string, unknown>>>([]);
  const [name, setName] = useState('');

  async function load() {
    const r = await api.adminGet<{ fleet: Array<Record<string, unknown>> }>('/fleet');
    setFleet(r.fleet);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    await api.adminPost('/fleet', { name, model: 'Yamaha 2024' });
    setName('');
    await load();
  }

  async function toggle(id: number, is_active: boolean) {
    await api.adminPatch(`/fleet/${id}`, { is_active });
    await load();
  }

  return (
    <div className="page-card wide form-grid">
      <form className="form-inline" onSubmit={add}>
        <div className="form-row">
          <label>Add ski</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'end' }}>
          Add
        </button>
      </form>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Model</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {fleet.map((s) => (
              <tr key={String(s.id)}>
                <td>{String(s.name)}</td>
                <td>{String(s.model)}</td>
                <td>
                  <input
                    type="checkbox"
                    checked={Boolean(s.is_active)}
                    onChange={(e) => toggle(Number(s.id), e.target.checked)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BlackoutsPanel() {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');

  async function load() {
    const r = await api.adminGet<{ blackouts: Array<Record<string, unknown>> }>('/blackouts');
    setRows(r.blackouts);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    await api.adminPost('/blackouts', { blackout_date: date, reason });
    setDate('');
    setReason('');
    await load();
  }

  async function remove(id: number) {
    await api.adminDelete(`/blackouts/${id}`);
    await load();
  }

  return (
    <div className="page-card form-grid">
      <form className="form-grid" onSubmit={add}>
        <div className="form-inline">
          <div className="form-row">
            <label>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Reason</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Weather hold" />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm">
          Add blackout
        </button>
      </form>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Reason</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={String(r.id)}>
                <td>{String(r.blackout_date).slice(0, 10)}</td>
                <td>{String(r.reason || '')}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => remove(Number(r.id))}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GiftCardsPanel() {
  const [cards, setCards] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    api
      .adminGet<{ gift_cards: Array<Record<string, unknown>> }>('/gift-cards')
      .then((r) => setCards(r.gift_cards));
  }, []);

  return (
    <div className="page-card wide table-wrap">
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Balance</th>
            <th>Status</th>
            <th>Purchaser</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((c) => (
            <tr key={String(c.id)}>
              <td>{String(c.code)}</td>
              <td>
                {formatNzd(Number(c.remaining_balance_nzd))} /{' '}
                {formatNzd(Number(c.initial_amount_nzd))}
              </td>
              <td>{String(c.status)}</td>
              <td>{String(c.purchaser_email)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EnquiriesPanel() {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  async function load() {
    const r = await api.adminGet<{ enquiries: Array<Record<string, unknown>> }>('/enquiries');
    setRows(r.enquiries);
  }
  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function setStatus(id: number, status: string) {
    await api.adminPatch(`/enquiries/${id}`, { status });
    await load();
  }

  return (
    <div className="page-card wide table-wrap">
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>From</th>
            <th>Message</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r.id)}>
              <td>{String(r.created_at).slice(0, 16)}</td>
              <td>
                {String(r.name)}
                <br />
                <span className="muted">{String(r.email)}</span>
              </td>
              <td>{String(r.message)}</td>
              <td>
                <select
                  value={String(r.status)}
                  onChange={(e) => setStatus(Number(r.id), e.target.value)}
                >
                  <option value="new">new</option>
                  <option value="in_progress">in_progress</option>
                  <option value="closed">closed</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SettingsPanel() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.adminGet<{ settings: Record<string, unknown> }>('/settings').then((r) => {
      const normalized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(r.settings)) {
        normalized[k] = typeof v === 'string' ? tryParse(v) : v;
      }
      setSettings(normalized);
    });
  }, []);

  function tryParse(v: string) {
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    await api.adminPut('/settings', {
      bond_per_ski_nzd: Number(settings.bond_per_ski_nzd),
      online_cutoff_days: Number(settings.online_cutoff_days),
      operating_hours_start: String(settings.operating_hours_start),
      operating_hours_end: String(settings.operating_hours_end),
      active_fleet_count: Number(settings.active_fleet_count),
      phone: String(settings.phone || ''),
      email: String(settings.email || ''),
    });
    setMessage('Saved');
  }

  return (
    <form className="page-card form-grid" onSubmit={save}>
      {(
        [
          ['bond_per_ski_nzd', 'Bond per ski (NZD)'],
          ['online_cutoff_days', 'Online cutoff days'],
          ['operating_hours_start', 'Open (HH:MM)'],
          ['operating_hours_end', 'Close (HH:MM)'],
          ['active_fleet_count', 'Active fleet count'],
          ['phone', 'Phone'],
          ['email', 'Email'],
        ] as Array<[string, string]>
      ).map(([key, label]) => (
        <div className="form-row" key={key}>
          <label>{label}</label>
          <input
            value={String(settings[key] ?? '')}
            onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
          />
        </div>
      ))}
      {message && <p className="success">{message}</p>}
      <button type="submit" className="btn btn-primary">
        Save settings
      </button>
    </form>
  );
}
