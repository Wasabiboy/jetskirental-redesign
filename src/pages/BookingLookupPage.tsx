import { useState, type FormEvent } from 'react';
import { api, formatNzd } from '../lib/api';

export function BookingLookupPage() {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [booking, setBooking] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBooking(null);
    setLoading(true);
    try {
      const res = await api.lookupBooking(reference.trim(), email.trim());
      setBooking(res.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking not found');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="wrap">
        <p className="eyebrow">Bookings</p>
        <h2 style={{ margin: '12px 0 8px' }}>Look up a booking</h2>
        <p className="lead" style={{ marginBottom: 28 }}>
          Enter your booking reference and the email used at checkout.
        </p>
        <form className="page-card form-grid" onSubmit={submit}>
          <div className="form-row">
            <label>Reference</label>
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="AJSR-YYYYMMDD-XXXX"
              required
            />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching…' : 'Find booking'}
          </button>
        </form>

        {booking && (
          <div className="page-card form-grid" style={{ marginTop: 18 }}>
            <h3 style={{ textTransform: 'none' }}>{String(booking.reference)}</h3>
            <p>
              {String(booking.customer_name)} · {String(booking.rental_date)} ·{' '}
              {String(booking.start_time).slice(0, 5)}–{String(booking.end_time).slice(0, 5)}
            </p>
            <p>
              {String(booking.ski_count)} ski(s) · {String(booking.tier_label || '')} · Status{' '}
              {String(booking.status)} / {String(booking.payment_status)}
            </p>
            <p>
              Total {formatNzd(Number(booking.total_nzd))} · Bond{' '}
              {formatNzd(Number(booking.bond_nzd))}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
