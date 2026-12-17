import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('NESTIVA ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
        if (parsed?.error) {
          friendly = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'resource'})`;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen bg-[#F8F7F4] text-[#111814] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-black/10 rounded-xl p-8">
            <p className="text-xs uppercase tracking-widest text-[#525E57] mb-2">NESTIVA Notice</p>
            <h1 className="font-display text-2xl font-semibold mb-3">We paused to protect your session</h1>
            <p className="text-sm text-[#525E57] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#14281D] text-white text-sm font-medium hover:bg-[#1E392A] transition-colors"
            >
              Reload NESTIVA
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
