import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4efe4] text-[#1c1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#fffdf8] border-2 border-[#1c1917] shadow-[6px_6px_0px_#1c1917] p-6 space-y-4">
            <h1 className="font-display text-2xl font-bold">
              Oops, ada kendala sementara
            </h1>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Aplikasi mengalami gangguan saat memproses data. Silakan muat ulang halaman untuk melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 px-4 bg-[#d9480f] text-[#fffdf8] font-bold border-2 border-[#1c1917] shadow-[3px_3px_0px_#1c1917] hover:translate-y-[1px] transition-transform cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
