import { useEffect, useMemo, useState } from 'react';
import { api, formatNzd, type CatalogExtra, type CatalogResponse } from '../lib/api';

type Step = 'when' | 'extras' | 'details' | 'confirm';

export function BookingFlow({
  catalog,
  initialTierId,
  onClose,
  embedded = false,
}: {
  catalog: CatalogResponse;
  initialTierId?: number;
  onClose?: () => void;
  embedded?: boolean;
}) {
  const [step, setStep] = useState<Step>('when');
  const [tierId, setTierId] = useState(
    initialTierId || catalog.tiers.find((t) => t.is_best_value)?.id || catalog.tiers[0]?.id,
  );
  const [skiCount, setSkiCount] = useState(1);
  const [riderCount, setRiderCount] = useState(1);
  const [date, setDate] = useState(catalog.settings ? '' : '');
  const [startTime, setStartTime] = useState('');
  const [slots, setSlots] = useState<
    Array<{ start_time: string; end_time: string; available_skis: number }>
  >([]);
  const [availNote, setAvailNote] = useState<string | undefined>();
  const [earliest, setEarliest] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [extraQty, setExtraQty] = useState<Record<string, number>>({});
  const [giftCode, setGiftCode] = useState('');
  const [giftDiscount, setGiftDiscount] = useState(0);
  const [giftMessage, setGiftMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<Record<string, unknown> | null>(null);

  const tier = catalog.tiers.find((t) => t.id === tierId) || catalog.tiers[0];
  const bond = (catalog.settings.bond_per_ski_nzd || 500) * skiCount;

  useEffect(() => {
    if (!date || !tier) return;
    let cancelled = false;
    setLoadingSlots(true);
    setStartTime('');
    api
      .getAvailability({ date, ski_count: skiCount, tier_id: tier.id })
      .then((res) => {
        if (cancelled) return;
        setSlots(res.slots);
        setAvailNote(res.note);
        setEarliest(res.earliest_bookable_date);
      })
      .catch((err: Error) => {
        if (!cancelled) setAvailNote(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date, skiCount, tier?.id]);

  const pricing = useMemo(() => {
    const hire = (tier?.price_nzd || 0) * skiCount;
    const extrasTotal = catalog.extras.reduce((sum, extra) => {
      const qty = extraQty[extra.slug] || 0;
      return sum + qty * extra.price_nzd;
    }, 0);
    const subtotal = hire + extrasTotal;
    const discount = Math.min(giftDiscount, subtotal);
    return {
      hire,
      extrasTotal,
      subtotal,
      discount,
      total: Math.max(0, subtotal - discount),
    };
  }, [tier, skiCount, extraQty, catalog.extras, giftDiscount]);

  async function applyGift() {
    setGiftMessage('');
    if (!giftCode.trim()) {
      setGiftDiscount(0);
      return;
    }
    try {
      const res = await api.validateGiftCard(giftCode.trim());
      if (!res.valid) {
        setGiftDiscount(0);
        setGiftMessage(res.reason || 'Invalid gift card');
        return;
      }
      setGiftDiscount(res.remaining_balance_nzd || 0);
      setGiftMessage(`Gift card OK — up to ${formatNzd(res.remaining_balance_nzd || 0)} available`);
    } catch (err) {
      setGiftDiscount(0);
      setGiftMessage(err instanceof Error ? err.message : 'Could not validate gift card');
    }
  }

  async function submit() {
    if (!tier) return;
    setSubmitting(true);
    setError('');
    try {
      const extras = Object.entries(extraQty)
        .filter(([, qty]) => qty > 0)
        .map(([slug, quantity]) => ({ slug, quantity }));
      const res = await api.createBooking({
        tier_id: tier.id,
        ski_count: skiCount,
        rider_count: riderCount,
        rental_date: date,
        start_time: startTime,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        extras,
        gift_card_code: giftCode.trim() || null,
        notes: notes || null,
      });
      setConfirmation(res.booking);
      setStep('confirm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  const body = (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
        <div>
          <p className="eyebrow">Book a ski</p>
          <h2 style={{ fontSize: '1.8rem', marginTop: 8 }}>Custom booking</h2>
        </div>
        {onClose && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Close
          </button>
        )}
      </div>

      <div className="stepper">
        {(['when', 'extras', 'details', 'confirm'] as Step[]).map((s) => (
          <span key={s} className={step === s ? 'on' : ''}>
            {s}
          </span>
        ))}
      </div>

      {step === 'when' && (
        <div className="form-grid">
          <div className="form-row">
            <label>Duration</label>
            <select value={tierId} onChange={(e) => setTierId(Number(e.target.value))}>
              {catalog.tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label} — {formatNzd(t.price_nzd)}
                  {t.is_best_value ? ' ★ best value' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="form-inline">
            <div className="form-row">
              <label>Skis (1–4)</label>
              <select value={skiCount} onChange={(e) => setSkiCount(Number(e.target.value))}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label>Riders</label>
              <input
                type="number"
                min={1}
                max={(tier?.max_riders || 3) * skiCount}
                value={riderCount}
                onChange={(e) => setRiderCount(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="form-row">
            <label>Date (Pacific/Auckland)</label>
            <input
              type="date"
              value={date}
              min={earliest || undefined}
              onChange={(e) => setDate(e.target.value)}
            />
            <p className="muted" style={{ fontSize: '.85rem' }}>
              Online booking closes 1 day before. Call {catalog.settings.phone} for same-day
              availability.
            </p>
          </div>
          {date && (
            <div className="form-row">
              <label>Start time</label>
              {loadingSlots && <p className="muted">Checking availability…</p>}
              {availNote && <p className="muted">{availNote}</p>}
              <div className="slot-grid">
                {slots.map((slot) => (
                  <button
                    key={slot.start_time}
                    type="button"
                    className={`slot ${startTime === slot.start_time ? 'active' : ''}`}
                    onClick={() => setStartTime(slot.start_time)}
                  >
                    {slot.start_time}
                    <div className="muted" style={{ fontSize: '.7rem' }}>
                      {slot.available_skis} left
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!date || !startTime}
            onClick={() => setStep('extras')}
          >
            Continue
          </button>
        </div>
      )}

      {step === 'extras' && (
        <div className="form-grid">
          <p className="muted">Optional add-ons (NZD)</p>
          {catalog.extras.map((extra: CatalogExtra) => (
            <div key={extra.slug} className="extra">
              <span>
                {extra.name} · {formatNzd(extra.price_nzd)} / {extra.price_unit}
              </span>
              <select
                value={extraQty[extra.slug] || 0}
                onChange={(e) =>
                  setExtraQty((prev) => ({ ...prev, [extra.slug]: Number(e.target.value) }))
                }
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <div className="form-row">
            <label>Gift card code</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input value={giftCode} onChange={(e) => setGiftCode(e.target.value)} placeholder="AJSR-GIFT-XXXX" />
              <button type="button" className="btn btn-ghost btn-sm" onClick={applyGift}>
                Apply
              </button>
            </div>
            {giftMessage && <p className="muted">{giftMessage}</p>}
          </div>
          <PricingBox pricing={pricing} bond={bond} />
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setStep('when')}>
              Back
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep('details')}>
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 'details' && (
        <div className="form-grid">
          <div className="form-row">
            <label>Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Notes (optional)</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <PricingBox pricing={pricing} bond={bond} />
          {error && <p className="error">{error}</p>}
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setStep('extras')}>
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting || !name || !email || !phone}
              onClick={submit}
            >
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </div>
      )}

      {step === 'confirm' && confirmation && (
        <div className="form-grid">
          <p className="success">You’re booked.</p>
          <h3 style={{ textTransform: 'none', letterSpacing: 0 }}>
            Reference: {String(confirmation.reference)}
          </h3>
          <p className="muted">
            {String(confirmation.rental_date)} · {String(confirmation.start_time).slice(0, 5)}–
            {String(confirmation.end_time).slice(0, 5)} · {String(confirmation.ski_count)} ski(s)
          </p>
          <p>
            Hire total {formatNzd(Number(confirmation.total_nzd))} NZD. Refundable bond{' '}
            {formatNzd(Number(confirmation.bond_nzd))} due on pickup.
          </p>
          <p className="muted">
            A confirmation email is not yet automated — please save your reference and call{' '}
            {catalog.settings.phone} if you need to change anything.
          </p>
          {onClose && (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (embedded) {
    return <div className="page-card">{body}</div>;
  }

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        {body}
      </div>
    </div>
  );
}

function PricingBox({
  pricing,
  bond,
}: {
  pricing: { hire: number; extrasTotal: number; subtotal: number; discount: number; total: number };
  bond: number;
}) {
  return (
    <div className="price-breakdown">
      <div>
        <span>Hire</span>
        <b>{formatNzd(pricing.hire)}</b>
      </div>
      <div>
        <span>Extras</span>
        <b>{formatNzd(pricing.extrasTotal)}</b>
      </div>
      {pricing.discount > 0 && (
        <div>
          <span>Gift card</span>
          <b>-{formatNzd(pricing.discount)}</b>
        </div>
      )}
      <div>
        <span>Total due now</span>
        <b>{formatNzd(pricing.total)}</b>
      </div>
      <div>
        <span>Refundable bond (pickup)</span>
        <b>{formatNzd(bond)}</b>
      </div>
    </div>
  );
}
