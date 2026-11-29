import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** 'app' fills the screen (top level); 'page' fits inside the layout. */
  variant?: 'app' | 'page';
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocorreu um erro inesperado na interface.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Unhandled React error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;

    const { variant = 'app' } = this.props;
    return (
      <div className={`error-boundary error-boundary-${variant}`} role="alert">
        <div className="card error-boundary-card">
          <div className="error-boundary-icon" aria-hidden="true">
            <AlertTriangle size={24} />
          </div>
          <h2>Algo deu errado</h2>
          <p>{this.state.errorMessage}</p>
          <button type="button" className="btn btn-primary" onClick={this.handleReload}>
            <RotateCw size={15} aria-hidden="true" />
            Recarregar página
          </button>
        </div>
      </div>
    );
  }
}
