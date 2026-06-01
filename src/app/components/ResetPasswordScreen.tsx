import { useState } from "react";
import { ArrowLeft, LockKeyhole, Mail } from "lucide-react";
import { Button } from "./ui/button";
import { AppViewportFrame } from "./AppViewportFrame";

interface ResetPasswordScreenProps {
  onBack?: () => void;
  onBackToLogin?: () => void;
}

export function ResetPasswordScreen({ onBack, onBackToLogin }: ResetPasswordScreenProps) {
  const [email, setEmail] = useState("");

  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        {/* Header Navigation */}
        <div className="app-brand-screen-header shadow-md">
          {/* Decorative pattern in header */}
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: 'var(--brand-orange-600)' }}></div>
          
          <div className="px-4 relative z-10 w-full">
            <div className="flex items-center justify-center h-14">
              {/* Back Button */}
              <button 
                onClick={onBack}
                className="absolute left-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-amber-300/30 transition-colors active:scale-95"
              >
                <ArrowLeft size={24} className="text-[#1e4070]" strokeWidth={2.5} />
              </button>
              
              {/* Title - Centered */}
              <h1 className="text-2xl font-bold text-[#1e4070]">
                Lupa Kata Sandi
              </h1>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto bg-white px-6 py-8">
          {/* Icon */}
          <div className="mb-6 relative">
            <div className="w-24 h-24 rounded-full bg-brand-card flex items-center justify-center shadow-lg">
              <LockKeyhole size={48} className="text-[#1e4070]" strokeWidth={2} />
            </div>
            <div className="absolute -top-1 -right-1 w-8 h-8 bg-[#1e4070] rounded-full flex items-center justify-center shadow-md">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-[#1e4070] mb-2">Atur Ulang Kata Sandi</h2>

          {/* Description */}
          <p className="text-sm text-gray-600 text-center mb-8 px-4">
            Masukkan email Anda untuk menerima kode OTP.
          </p>

          {/* Form Container */}
          <div className="w-full bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl p-6 shadow-lg border border-amber-200">
            <div className="space-y-4">
              {/* Email Field */}
              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-600">
                    <Mail size={20} />
                  </div>
                  <input
                    type="email"
                    placeholder="Masukkan email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white rounded-xl pl-11 pr-4 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm border border-amber-200"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <Button 
                className="w-full bg-[#1e4070] hover:bg-[#2a5294] text-white py-3 rounded-xl text-sm font-semibold shadow-lg transition-all hover:shadow-xl hover:scale-[1.02]"
              >
                Kirim OTP
              </Button>
            </div>
          </div>

          {/* Back to Login Link */}
          <div className="mt-6">
            <button 
              onClick={onBackToLogin}
              className="text-sm text-[#1e4070] hover:underline font-medium"
            >
              Kembali ke Halaman Masuk
            </button>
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