import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <span>Auckland Jet Ski Rentals · Takapuna Boat Ramp, Auckland</span>
          <span>Pest-Free Warrant holder · Hauraki Gulf approved operator</span>
          <span>
            <a href="tel:+6421401616" style={{ color: 'var(--aqua)' }}>
              021 401 616
            </a>
          </span>
        </div>
        <div className="footer-links" style={{ marginTop: 18 }}>
          <Link to="/book">Book online</Link>
          <Link to="/gift-cards">Gift cards</Link>
          <Link to="/booking">Look up booking</Link>
          <Link to="/admin">Operator login</Link>
        </div>
      </div>
    </footer>
  );
}
