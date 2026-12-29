import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-6 flex flex-col justify-center">
          <div className="max-w-md mx-auto rounded-2xl border border-rose-500/40 bg-slate-900 p-5 space-y-3">
            <h1 className="text-base font-semibold text-rose-300">DailyTrack Startup Error</h1>
            <p className="text-xs text-slate-300 break-words">
              {this.state.error?.message || 'Unable to initialize app.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
