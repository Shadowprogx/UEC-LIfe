import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface AppErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[UEC Life] Uncaught UI Error:', error, errorInfo.componentStack);
  }

  private handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="min-h-screen min-h-dvh w-full flex items-center justify-center p-6"
        style={{ background: 'var(--bg-primary, #0E1B54)' }}
      >
        <div
          className="w-full max-w-[360px] rounded-[22px] p-6 text-center space-y-4"
          style={{
            backgroundColor: 'var(--bg-card, rgba(24, 29, 66, 0.94))',
            border: '1px solid var(--border-color, rgba(255, 255, 255, 0.16))',
            boxShadow: 'var(--shadow-card, 0 14px 34px rgba(0, 0, 0, 0.35))',
          }}
        >
          <div
            className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--status-danger-bg, rgba(239, 68, 68, 0.16))',
              color: 'var(--status-danger-text, #FCA5A5)',
            }}
          >
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[18px] font-serif font-bold text-[var(--text-primary,#FFFFFF)]">
              {this.props.fallbackTitle || 'Something went wrong'}
            </h2>
            <p className="text-[12.5px] font-sans text-[var(--text-secondary,rgba(255,255,255,0.75))] leading-relaxed">
              This view encountered a temporary issue. Your session and data remain safe.
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full h-11 rounded-[12px] inline-flex items-center justify-center gap-2 text-[13px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-95"
              style={{
                backgroundColor: 'var(--btn-primary-bg, #FAEEBE)',
                color: 'var(--btn-primary-text, #1A1B38)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-10 rounded-[12px] text-[12px] font-sans font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--bg-subcard, rgba(255,255,255,0.08))',
                color: 'var(--text-primary, #FFFFFF)',
                border: '1px solid var(--border-color, rgba(255,255,255,0.16))',
              }}
            >
              Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}
