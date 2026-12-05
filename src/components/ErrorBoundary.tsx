import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link, useRouteError } from 'react-router-dom';

export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Section failed to render', error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="page narrow" role="alert">
            <h1>Something went wrong in this section</h1>
            <p>The rest of the proposal is still available. You can retry, or use the links below.</p>
            <p>
              <button className="btn btn--primary" onClick={() => this.setState({ error: null })}>Retry</button>{' '}
              <a className="btn" href="#/financials">Financials</a> <a className="btn" href="#/proposal">Final proposal</a>
            </p>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

export function RouteError() {
  const err = useRouteError() as { statusText?: string; message?: string } | undefined;
  return (
    <div className="page narrow" role="alert">
      <h1>Page not available</h1>
      <p>{err?.statusText ?? err?.message ?? 'Unexpected error.'}</p>
      <Link className="btn btn--primary" to="/">Return to the home page</Link>
    </div>
  );
}
