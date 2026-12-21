import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/Reveal';
import { api, formatNzd, type CatalogResponse } from '../lib/api';

const LOCAL_BUSINESS_JSON = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'Auckland Jet Ski Rentals',
  description:
    "Jet ski hire on Auckland's waterfront at Takapuna Boat Ramp. 2024 Yamaha fleet, no licence required, life jackets and safety briefing included.",
  telephone: '+6421401616',
  email: 'lutz-gerhard@xtra.co.nz',
  url: 'https://jetskirental.co.nz/',
  priceRange: '$130 - $990',
  areaServed: [
    { '@type': 'City', name: 'Auckland' },
    { '@type': 'Place', name: 'Hauraki Gulf' },
  ],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Takapuna Boat Ramp',
    addressLocality: 'Takapuna',
    addressRegion: 'Auckland',
    addressCountry: 'NZ',
  },
  sameAs: ['https://www.facebook.com/jetskihire/'],
  makesOffer: [
    { '@type': 'Offer', name: '30 minute jet ski hire', price: '130', priceCurrency: 'NZD' },
    { '@type': 'Offer', name: '1 hour jet ski hire', price: '220', priceCurrency: 'NZD' },
    { '@type': 'Offer', name: '2 hour jet ski hire', price: '400', priceCurrency: 'NZD' },
    { '@type': 'Offer', name: '8 hour jet ski hire', price: '990', priceCurrency: 'NZD' },
  ],
};

const FAQ_JSON = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Do I need a licence to hire a jet ski in Auckland?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No. No licence is required to hire and ride the jet skis.',
      },
    },
    {
      '@type': 'Question',
      name: 'Do I need jet ski experience?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'No experience is necessary. Every rider gets a short training session on safe operation plus New Zealand boating rules and regulations.',
      },
    },
    {
      '@type': 'Question',
      name: 'How many people fit on one jet ski?',
      acceptedAnswer: { '@type': 'Answer', text: 'Between 1 and 3 people per ski.' },
    },
    {
      '@type': 'Question',
      name: 'Is there a bond for jet ski hire?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, all jet ski rentals require a $500 bond per ski for security.',
      },
    },
  ],
};

export function HomePage({
  catalog,
  onBook,
}: {
  catalog: CatalogResponse;
  onBook: (tierId?: number) => void;
}) {
  useEffect(() => {
    const scripts = [LOCAL_BUSINESS_JSON, FAQ_JSON].map((data) => {
      const el = document.createElement('script');
      el.type = 'application/ld+json';
      el.text = JSON.stringify(data);
      document.head.appendChild(el);
      return el;
    });
    return () => scripts.forEach((el) => el.remove());
  }, []);

  const fromPrice = catalog.tiers[0]?.price_nzd ?? 130;
  const bond = catalog.settings.bond_per_ski_nzd ?? 500;

  return (
    <main id="top">
      <section className="hero">
        <div className="hero-bg">
          <img
            src="/assets/hero-takapuna.jpg"
            alt="Jet skis moored off Takapuna Beach, Auckland, with the Takapuna skyline behind"
          />
        </div>
        <div className="price-from">
          <small>From</small>
          <b>{formatNzd(fromPrice)}</b>
          <small style={{ margin: '6px 0 0' }}>30 minutes</small>
        </div>
        <div className="wrap inner">
          <p className="eyebrow">Takapuna Boat Ramp · Auckland</p>
          <h1>
            Auckland Jet Ski <em>Rentals</em>
          </h1>
          <p className="lead">
            Ride the latest 2024 Yamaha skis off Takapuna Beach. No licence and no experience needed
            — every rider gets a correctly sized life jacket and a full safety briefing before you
            head out.
          </p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => onBook()}>
              Book your ski
            </button>
            <a className="btn btn-ghost" href="tel:+6421401616">
              Call 021 401 616
            </a>
          </div>
          <div className="trust">
            <span>No licence required</span>
            <span>1–3 riders per ski</span>
            <span>Life jackets provided</span>
            <span>Pest-free Hauraki Gulf operator</span>
          </div>
        </div>
      </section>

      <section id="rates">
        <div className="wrap">
          <div className="sec-head">
            <Reveal>
              <p className="eyebrow">Rates</p>
              <h2>Hire by the hour</h2>
            </Reveal>
            <Reveal>
              <p>
                Straightforward pricing, one ski at a time. Longer hires work out cheaper per hour —
                and the 2-hour hire is the sweet spot for exploring the Hauraki Gulf.
              </p>
            </Reveal>
          </div>
          <div className="rates">
            {catalog.tiers.map((tier) => (
              <Reveal key={tier.id}>
                <button
                  type="button"
                  className={`rate ${tier.is_best_value ? 'best' : ''}`}
                  onClick={() => onBook(tier.id)}
                >
                  <h3>{tier.label}</h3>
                  <b>{formatNzd(tier.price_nzd)}</b>
                </button>
              </Reveal>
            ))}
          </div>
          <div className="extras">
            {catalog.extras
              .filter((e) => e.slug !== 'water-toys')
              .map((extra) => (
                <Reveal key={extra.id}>
                  <div className="extra">
                    <span>{extra.name}</span>
                    <b>
                      {formatNzd(extra.price_nzd)} / {extra.price_unit}
                    </b>
                  </div>
                </Reveal>
              ))}
          </div>
          <p className="note">
            Add-on water toys — sea biscuit, wakeboard or water skis — are <b>$30 per hire</b>. All
            jet ski hires require a <b>${bond} bond per ski</b> for security.
          </p>
        </div>
      </section>

      <section className="band">
        <div className="img" style={{ backgroundImage: "url('/assets/ride-family.jpg')" }} />
        <div className="img" style={{ backgroundImage: "url('/assets/ride-action.jpg')" }} />
        <div className="veil" />
        <div className="wrap inner">
          <p className="eyebrow">On the water</p>
          <h2>Ride the Hauraki Gulf</h2>
          <p className="lead">
            A 30-minute blast around the bay, or a full day out past the islands. Take a ski for two
            hours and you&apos;ve got time to explore properly.
          </p>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => onBook()}>
              Book a ski
            </button>
          </div>
        </div>
      </section>

      <section id="ride">
        <div className="wrap split">
          <Reveal>
            <p className="eyebrow">The ride</p>
            <h2>2024 Yamaha fleet, ready at the ramp</h2>
            <p className="lead" style={{ marginTop: 16 }}>
              We&apos;ve recently updated the whole fleet to the latest 2024 Yamaha range — comfort,
              power, safety and a lot of fun. No experience is necessary, and our team are water
              sports enthusiasts who know exactly what&apos;s needed for a great day on the water.
            </p>
            <div className="facts">
              <div className="fact">
                <span className="dot" />
                <div>
                  <b>1 to 3 people per ski</b>
                  <p>Perfect for couples, mates or the family — bring the kids along.</p>
                </div>
              </div>
              <div className="fact">
                <span className="dot" />
                <div>
                  <b>Briefing before you go</b>
                  <p>
                    Safe operation of the ski plus New Zealand boating rules and regulations,
                    explained simply.
                  </p>
                </div>
              </div>
              <div className="fact">
                <span className="dot" />
                <div>
                  <b>All gear supplied</b>
                  <p>Properly sized life jacket for every rider. Bring togs, a towel and sunscreen.</p>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal className="shots">
            <img
              className="tall"
              src="/assets/ride-family.jpg"
              alt="Family riding a Yamaha jet ski at speed on the Waitematā Harbour"
            />
            <img
              src="/assets/ride-social.jpg"
              alt="Three friends on a jet ski off Takapuna Beach, Auckland"
            />
            <img
              src="/assets/ride-action.jpg"
              alt="Jet ski rider carving across Auckland's harbour"
            />
          </Reveal>
        </div>
      </section>

      <section className="band">
        <div className="img" style={{ backgroundImage: "url('/assets/yamaha-ex.jpg')" }} />
        <div className="img" style={{ backgroundImage: "url('/assets/hero-takapuna.jpg')" }} />
        <div className="veil" />
        <div className="wrap inner">
          <p className="eyebrow">The fleet</p>
          <h2>Yamaha power, one ski or three</h2>
          <p className="lead">
            2024 Yamaha skis — comfortable for a solo ride and roomy enough for three. Every hire
            includes a briefing and correctly sized life jackets for each rider.
          </p>
        </div>
      </section>

      <section id="extras" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <Reveal>
              <p className="eyebrow">More on the water</p>
              <h2>Water toys for the whole crew</h2>
            </Reveal>
            <Reveal>
              <p>
                Hire the ski, then add the toys — perfect for group days, birthdays and work
                outings. Group bookings welcome.
              </p>
            </Reveal>
          </div>
          <div className="extras">
            <Reveal>
              <div className="extra">
                <span>Banana boat</span>
                <b>$30 / hire</b>
              </div>
            </Reveal>
            <Reveal>
              <div className="extra">
                <span>Ski biscuit</span>
                <b>$30 / hire</b>
              </div>
            </Reveal>
            <Reveal>
              <div className="extra">
                <span>Wakeboard</span>
                <b>$30 / hire</b>
              </div>
            </Reveal>
            <Reveal>
              <div className="extra">
                <span>Water skis</span>
                <b>$30 / hire</b>
              </div>
            </Reveal>
            <Reveal>
              <div className="extra">
                <span>Single kayak</span>
                <b>$25 / hour</b>
              </div>
            </Reveal>
            <Reveal>
              <div className="extra">
                <span>Double kayak</span>
                <b>$35 / hour</b>
              </div>
            </Reveal>
          </div>
          <p className="note">
            Planning a group day?{' '}
            <a href="tel:+6421401616" style={{ color: 'var(--aqua)' }}>
              Give us a call
            </a>{' '}
            — hire us with your friends and get a group together. Or send a{' '}
            <a href="#enquiry" style={{ color: 'var(--aqua)' }}>
              custom hire enquiry
            </a>
            .
          </p>
        </div>
      </section>

      <section className="pest">
        <div className="wrap split" style={{ alignItems: 'center' }}>
          <Reveal>
            <p className="eyebrow">Care for the Gulf</p>
            <h2>Approved pest-free operator</h2>
            <p className="lead" style={{ marginTop: 16 }}>
              Auckland Jet Ski Rentals is a Pest-Free Warrant holder and an approved pest-free
              commercial operator in the Hauraki Gulf. Every customer&apos;s tour begins with an
              essential gear check — clothing, bags and equipment checked for seeds, soil or
              stowaway pests.
            </p>
            <p className="lead" style={{ marginTop: 14 }}>
              By riding with us you&apos;re helping protect treasured sanctuaries like Waiheke,
              Tiritiri Matangi and Kawau Island. A small step that makes a massive difference —
              leave only footprints.
            </p>
          </Reveal>
          <Reveal className="badge">
            <img src="/assets/pest-free-badge.png" alt="Pest Free Warrant holder badge" />
            <div>
              <b>Pest-Free Warrant holder</b>
              <span>Approved pest-free commercial operator, Hauraki Gulf</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="location">
        <div className="wrap two">
          <Reveal>
            <p className="eyebrow">Find us</p>
            <h2 style={{ marginBottom: 18 }}>Takapuna Boat Ramp</h2>
            <div className="map">
              <div className="pin">
                <b>Takapuna Boat Ramp</b>
                <span>Takapuna, Auckland — on the waterfront at Takapuna Beach Reserve</span>
                <span style={{ marginTop: 10 }}>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Takapuna+Boat+Ramp+Auckland"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--aqua)', fontWeight: 600 }}
                  >
                    Open in Google Maps →
                  </a>
                </span>
              </div>
              <iframe
                title="Map of Takapuna Boat Ramp"
                loading="lazy"
                src="https://www.google.com/maps?q=Takapuna+Boat+Ramp+Auckland&output=embed"
              />
            </div>
          </Reveal>
          <div id="faq">
            <Reveal>
              <p className="eyebrow">Good to know</p>
              <h2 style={{ marginBottom: 18 }}>FAQs</h2>
            </Reveal>
            <div className="faq">
              <Reveal>
                <div className="qa">
                  <b>Do I need a licence?</b>
                  <p>No. No licence is required to hire and ride our skis.</p>
                </div>
              </Reveal>
              <Reveal>
                <div className="qa">
                  <b>I&apos;ve never ridden a jet ski — is that OK?</b>
                  <p>
                    Absolutely. No experience is necessary. We run a short, easy-to-follow training
                    session covering safe operation and NZ boating rules.
                  </p>
                </div>
              </Reveal>
              <Reveal>
                <div className="qa">
                  <b>How many people fit on one ski?</b>
                  <p>Between 1 and 3 people per ski, so it works for couples, friends or families.</p>
                </div>
              </Reveal>
              <Reveal>
                <div className="qa">
                  <b>What&apos;s included?</b>
                  <p>
                    A properly sized life jacket for every rider, the safety briefing, and the ski
                    itself. Just bring togs, a towel and sunscreen.
                  </p>
                </div>
              </Reveal>
              <Reveal>
                <div className="qa">
                  <b>Is there a bond?</b>
                  <p>Yes — all jet ski rentals require a ${bond} bond per ski for security.</p>
                </div>
              </Reveal>
              <Reveal>
                <div className="qa">
                  <b>Can we add water toys?</b>
                  <p>
                    Yes. Sea biscuits, wakeboards and water skis are $30 per hire, and kayaks and
                    paddleboards are available by the hour.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="img" style={{ backgroundImage: "url('/assets/ride-social.jpg')" }} />
        <div className="img" style={{ backgroundImage: "url('/assets/hero-takapuna.jpg')" }} />
        <div className="veil" />
        <div className="wrap inner">
          <p className="eyebrow">Takapuna Boat Ramp</p>
          <h2>Minutes from Takapuna Beach</h2>
          <p className="lead">
            We launch from the Takapuna Boat Ramp on Auckland&apos;s North Shore — easy to find,
            with the beach, cafés and parking right there at the ramp.
          </p>
        </div>
      </section>

      <EnquirySection />

      <section className="book">
        <div className="wrap inner">
          <div>
            <p className="eyebrow">Ready when you are</p>
            <h2>Book your ski on Auckland&apos;s waterfront</h2>
          </div>
          <div className="contacts">
            <a href="tel:+6421401616">021 401 616</a>
            <a href="mailto:lutz-gerhard@xtra.co.nz">lutz-gerhard@xtra.co.nz</a>
            <a href="https://www.facebook.com/jetskihire/" target="_blank" rel="noopener noreferrer">
              Facebook — @jetskihire
            </a>
            <Link to="/gift-cards" style={{ color: 'var(--aqua)' }}>
              Buy a gift card →
            </Link>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onBook()}>
            Book online now
          </button>
        </div>
      </section>
    </main>
  );
}

function EnquirySection() {
  return (
    <section id="enquiry">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <p className="eyebrow">Custom hire</p>
            <h2>Other / $Neg enquiries</h2>
          </div>
          <p>
            Groups, multi-day, or something not on the rate card — send a note and we&apos;ll come
            back to you.
          </p>
        </div>
        <EnquiryForm />
      </div>
    </section>
  );
}

function EnquiryForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    try {
      await api.createEnquiry({
        kind: 'custom_hire',
        name,
        email,
        phone,
        message,
      });
      setStatus('Thanks — we have your enquiry.');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send enquiry');
    }
  }

  return (
    <form className="page-card form-grid" onSubmit={submit}>
      <div className="form-inline">
        <div className="form-row">
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
      </div>
      <div className="form-row">
        <label>Phone</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="form-row">
        <label>Message</label>
        <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required />
      </div>
      {error && <p className="error">{error}</p>}
      {status && <p className="success">{status}</p>}
      <button type="submit" className="btn btn-primary">
        Send enquiry
      </button>
    </form>
  );
}
