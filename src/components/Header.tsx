import { Link, useLocation } from 'react-router-dom';

export function Header({ onBook }: { onBook: () => void }) {
  const loc = useLocation();
  const onHome = loc.pathname === '/';

  return (
    <header>
      <div className="wrap nav">
        <Link className="brand" to="/">
          <span>
            <b>Auckland Jet Ski Hire</b>
            <span>Takapuna · Auckland</span>
          </span>
        </Link>
        <ul className="menu">
          <li>
            <a href={onHome ? '#rates' : '/#rates'}>Rates</a>
          </li>
          <li>
            <a href={onHome ? '#ride' : '/#ride'}>The ride</a>
          </li>
          <li>
            <a href={onHome ? '#extras' : '/#extras'}>Extras</a>
          </li>
          <li>
            <a href={onHome ? '#location' : '/#location'}>Location</a>
          </li>
          <li>
            <a href={onHome ? '#faq' : '/#faq'}>FAQs</a>
          </li>
          <li>
            <Link to="/gift-cards">Gift cards</Link>
          </li>
        </ul>
        <div className="nav-actions">
          <Link className="btn btn-ghost btn-sm" to="/booking">
            Find booking
          </Link>
          <button type="button" className="btn btn-primary btn-sm" onClick={onBook}>
            Book now
          </button>
        </div>
      </div>
    </header>
  );
}
