import { useState, type FormEvent } from 'react';
import { api, formatNzd } from '../lib/api';

const PRESETS = [50, 100, 200, 400, 500];

export function GiftCardsPage() {
  const [amount, setAmount] = useState(200);
  const [custom, setCustom] = useState('');
  const [purchaserName, setPurchaserName] = useState('');
  const [purchaserEmail, setPurchaserEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const finalAmount = custom ? Number(custom) : amount;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createGiftCard({
        purchaser_name: purchaserName,
        purchaser_email: purchaserEmail,
        recipient_name: recipientName || undefined,
        recipient_email: recipientEmail || undefined,
        message: message || undefined,
        amount_nzd: finalAmount,
      });
      setResult(res.gift_card);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create gift card');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="wrap">
        <p className="eyebrow">Gift cards</p>
        <h2 style={{ margin: '12px 0 8px' }}>Give a day on the water</h2>
        <p className="lead" style={{ marginBottom: 28 }}>
          Digital gift cards in NZD, redeemable on Auckland Jet Ski Rentals bookings. Valid for 12
          months from purchase.
        </p>

        {result ? (
          <div className="page-card form-grid">
            <p className="success">Gift card created</p>
            <h3 style={{ textTransform: 'none' }}>Code: {String(result.code)}</h3>
            <p>
              Value {formatNzd(Number(result.initial_amount_nzd))} · balance{' '}
              {formatNzd(Number(result.remaining_balance_nzd))}
            </p>
            <p className="muted">
              Share the code with the recipient. They can enter it during checkout on the booking
              flow.
            </p>
          </div>
        ) : (
          <form className="page-card form-grid" onSubmit={submit}>
            <div className="form-row">
              <label>Amount (NZD)</label>
              <div className="chip-row">
                {PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`chip ${!custom && amount === n ? 'active' : ''}`}
                    onClick={() => {
                      setAmount(n);
                      setCustom('');
                    }}
                  >
                    {formatNzd(n)}
                  </button>
                ))}
              </div>
              <input
                style={{ marginTop: 10 }}
                type="number"
                min={25}
                max={5000}
                placeholder="Custom amount"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
            </div>
            <div className="form-inline">
              <div className="form-row">
                <label>Your name</label>
                <input
                  value={purchaserName}
                  onChange={(e) => setPurchaserName(e.target.value)}
                  required
                />
              </div>
              <div className="form-row">
                <label>Your email</label>
                <input
                  type="email"
                  value={purchaserEmail}
                  onChange={(e) => setPurchaserEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="form-inline">
              <div className="form-row">
                <label>Recipient name</label>
                <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
              </div>
              <div className="form-row">
                <label>Recipient email</label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="form-row">
              <label>Personal message</label>
              <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            {error && <p className="error">{error}</p>}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !finalAmount || finalAmount < 25}
            >
              {submitting ? 'Creating…' : `Buy ${formatNzd(finalAmount || 0)} gift card`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
