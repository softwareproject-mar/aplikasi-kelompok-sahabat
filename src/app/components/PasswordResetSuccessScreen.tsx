import { CheckCircle2 } from "lucide-react";
import { AppViewportFrame } from "./AppViewportFrame";
import { Button } from "./ui/button";

interface PasswordResetSuccessScreenProps {
  onBackToLogin?: () => void;
}

export function PasswordResetSuccessScreen({ onBackToLogin }: PasswordResetSuccessScreenProps) {
  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        {/* Header brand — baris konten h-14 agar tinggi strip selaras layar auth lain (ornamen absolute tidak menentukan tinggi) */}
        <div className="app-brand-screen-header shadow-md">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: "var(--brand-orange-300)" }}></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: "var(--brand-orange-600)" }}></div>
          <div className="px-4 relative z-10 w-full flex items-center justify-center h-14" aria-hidden />
        </div>

        {/* Content Section - Centered */}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto bg-white px-6 py-8">
          {/* Success Icon with Animation */}
          <div className="mb-6 relative animate-in zoom-in duration-500">
            <div className="w-28 h-28 rounded-full bg-brand-card flex items-center justify-center shadow-2xl">
              <CheckCircle2 size={64} className="text-[#1e4070]" strokeWidth={2.5} />
            </div>
            {/* Decorative Rings */}
            <div className="absolute inset-0 rounded-full border-4 border-amber-300 opacity-30 animate-ping"></div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-[#1e4070] mb-3 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            Kata Sandi Berhasil Diperbaharui
          </h2>

          {/* Message */}
          <p className="text-sm text-gray-600 text-center mb-8 px-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
            Kata sandi Anda berhasil diperbaharui.
            <br />
            Silahkan masuk menggunakan kata sandi baru.
          </p>

          {/* Button Container */}
          <div className="w-full px-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
            <Button 
              onClick={onBackToLogin}
              className="w-full bg-[#1e4070] hover:bg-[#2a5294] text-white py-4 rounded-xl text-base font-semibold shadow-lg transition-all hover:shadow-xl hover:scale-[1.02]"
            >
              Masuk
            </Button>
          </div>

          {/* Decorative Elements */}
          <div className="mt-8 flex gap-2">
            <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: 'var(--brand-orange-400)' }}></div>
            <div className="w-2 h-2 rounded-full animate-bounce delay-100" style={{ backgroundColor: 'var(--brand-orange-500)' }}></div>
            <div className="w-2 h-2 rounded-full bg-[#1e4070] animate-bounce delay-200"></div>
          </div>
        </div>

        {/* Footer */}
        <div className="app-brand-footer-strip">
          <div className="absolute top-0 left-0 w-40 h-40 rounded-full opacity-10 -translate-y-20 -translate-x-20" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
          <p className="text-xs text-[#1e4070] text-center relative z-10">© 2026 Obor Mas</p>
        </div>
    </AppViewportFrame>
  );
}
