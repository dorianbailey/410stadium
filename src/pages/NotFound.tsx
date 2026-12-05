import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page narrow">
      <h1>Page not found</h1>
      <p>That address is not part of this proposal site. Every section is reachable from the menu.</p>
      <p>
        <Link className="btn btn--primary" to="/">Home</Link> <Link className="btn" to="/tour">Virtual tour</Link> <Link className="btn" to="/proposal">Final proposal</Link>
      </p>
    </div>
  );
}
