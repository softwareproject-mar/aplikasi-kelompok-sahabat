import { Component, type ErrorInfo, type ReactNode } from "react";
import { TargetRealisasiMemberScreen } from "./TargetRealisasiMemberScreen";
import { TargetRealisasiAdminScreen } from "./TargetRealisasiAdminScreen";

interface TargetRealisasiScreenProps {
  onBack: () => void;
  userRole?: string;
}

interface EbState {
  err: Error | null;
}

class TargetUiErrorBoundary extends Component<
  { children: ReactNode; onBack: () => void },
  EbState
> {
  constructor(props: { children: ReactNode; onBack: () => void }) {
    super(props);
    this.state = { err: null };
  }

  static getDerivedStateFromError(err: Error): EbState {
    return { err };
  }

  override componentDidCatch(err: Error, info: ErrorInfo): void {
    console.error("[TargetRealisasi]", err, info.componentStack);
  }

  override render(): ReactNode {
    if (this.state.err) {
      return (
        <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white px-4 py-6">
          <div className="app-brand-screen-header shadow-md mb-4 -mx-4 -mt-6 px-4 pt-4 pb-3">
            <button
              type="button"
              onClick={this.props.onBack}
              className="text-sm font-semibold text-[#1e4070]"
            >
              ← Kembali
            </button>
            <h1 className="text-xl font-bold text-[#1e4070] mt-2">Target & Realisasi</h1>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <p className="font-semibold mb-1">Tampilan tidak bisa dimuat</p>
            <p className="text-red-800/90 break-words">{this.state.err.message}</p>
            <p className="mt-2 text-xs text-red-800/80">
              Perbarui aplikasi atau hubungi admin jika masalah berlanjut.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function TargetRealisasiScreen({ onBack, userRole }: TargetRealisasiScreenProps) {
  return (
    <TargetUiErrorBoundary onBack={onBack}>
      {userRole === "user" ? (
        <TargetRealisasiMemberScreen onBack={onBack} />
      ) : (
        <TargetRealisasiAdminScreen onBack={onBack} />
      )}
    </TargetUiErrorBoundary>
  );
}
