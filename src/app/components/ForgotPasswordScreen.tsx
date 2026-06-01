import { useState, useEffect, useRef } from "react";
import { ArrowLeft, LockKeyhole, Mail } from "lucide-react";
import { Button } from "./ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "./ui/alert-dialog";
import { AppViewportFrame } from "./AppViewportFrame";

interface ForgotPasswordScreenProps {
  onBack?: () => void;
  onSuccess?: (email: string, resetToken: string) => void;
}

import * as authService from "../../services/authService";

export function ForgotPasswordScreen({ onBack, onSuccess }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState(60);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Timer for resend OTP
  useEffect(() => {
    if (showOtpPopup && resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [showOtpPopup, resendTimer]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSendOtp = async () => {
    setEmailError("");

    // Validasi email kosong atau format tidak valid
    if (!email.trim() || !validateEmail(email)) {
      setEmailError("Email tidak valid.");
      return;
    }

    try {
      setLoading(true);
      await authService.forgotPassword({ email });

      // Email valid - OTP dikirim oleh backend
      setShowOtpPopup(true);
      setResendTimer(60);
      setIsBlocked(false);
      setOtpAttempts(0);
      setOtpError("");
      setOtp(["", "", "", "", "", ""]);
    } catch (error: any) {
      const message =
        error?.body?.errors?.email?.[0] ||
        error?.body?.message ||
        "Gagal mengirim OTP. Silakan coba lagi.";
      setEmailError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (isBlocked) return;

    // Only allow numbers
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setOtpError("");

    // Auto focus next input
    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const otpValue = otp.join("");

    if (otpValue.length !== 6) {
      setOtpError("Masukkan 6 digit OTP.");
      return;
    }

    try {
      setVerifying(true);
      const response: any = await authService.verifyResetOtp({
        email,
        otp: otpValue,
      });

      const resetToken =
        response?.reset_token || response?.data?.reset_token || "";
      if (!resetToken) {
        setOtpError("Token reset tidak ditemukan. Silakan coba lagi.");
        return;
      }

      setShowOtpPopup(false);
      if (onSuccess) {
        onSuccess(email, resetToken);
      }
    } catch (error: any) {
      const message =
        error?.body?.errors?.otp?.[0] ||
        error?.body?.message ||
        "OTP salah atau kadaluarsa. Silakan coba lagi.";

      const newAttempts = otpAttempts + 1;
      setOtpAttempts(newAttempts);

      if (newAttempts >= 3) {
        setIsBlocked(true);
        setOtpError("Terlalu banyak percobaan. Coba lagi nanti.");
      } else {
        setOtpError(message);
      }
      setOtp(["", "", "", "", "", ""]);
      otpInputsRef.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = () => {
    setResendTimer(60);
    setIsBlocked(false);
    setOtpAttempts(0);
    setOtpError("");
    setOtp(["", "", "", "", "", ""]);
    otpInputsRef.current[0]?.focus();
  };

  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        {/* Header Navigation */}
        <div className="app-brand-screen-header shadow-md">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: "var(--brand-orange-300)" }}></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: "var(--brand-orange-600)" }}></div>
          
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
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError("");
                    }}
                    className="w-full bg-white rounded-xl pl-11 pr-4 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm border border-amber-200"
                  />
                </div>
                {emailError && (
                  <p className="text-xs text-red-600 mt-1 font-medium">{emailError}</p>
                )}
              </div>

              {/* Submit Button */}
              <Button 
                onClick={handleSendOtp}
                disabled={loading}
                className="w-full bg-[#1e4070] hover:bg-[#2a5294] text-white py-3 rounded-xl text-sm font-semibold shadow-lg transition-all hover:shadow-xl hover:scale-[1.02]"
              >
                {loading ? "Mengirim..." : "Kirim OTP"}
              </Button>
            </div>
          </div>

          {/* Back to Login Link */}
          <div className="mt-6">
            <button 
              onClick={onBack}
              className="text-sm text-[#1e4070] hover:underline font-medium"
            >
              Kembali ke Halaman Masuk
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="app-brand-footer-strip">
          <div className="absolute top-0 left-0 w-40 h-40 bg-amber-300 rounded-full opacity-10 -translate-y-20 -translate-x-20"></div>
          <p className="text-xs text-[#1e4070] text-center relative z-10">© 2026 Obor Mas</p>
        </div>

        {/* OTP Verification Dialog */}
        <AlertDialog open={showOtpPopup} onOpenChange={setShowOtpPopup}>
          <AlertDialogContent className="max-w-[calc(100vw-3rem)] sm:max-w-[340px] rounded-3xl">
            <AlertDialogHeader>
              {/* Icon */}
              <div className="flex justify-center mb-2">
                <div className="w-16 h-16 rounded-full bg-brand-card flex items-center justify-center shadow-lg">
                  <Mail size={32} className="text-white" />
                </div>
              </div>
              
              <AlertDialogTitle className="text-xl text-[#1e4070] text-center">
                Verifikasi OTP
              </AlertDialogTitle>
              <AlertDialogDescription className="text-center text-gray-600">
                Masukkan OTP yang dikirim ke email Anda.
                <br />
                <span className="font-semibold text-[#1e4070]">{email}</span>
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="py-2">
              {/* OTP Input */}
              <div className="flex gap-2 justify-center mb-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (otpInputsRef.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    disabled={isBlocked}
                    className={`w-10 h-10 text-center text-lg font-bold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all ${
                      isBlocked
                        ? "bg-gray-100 border-gray-300 cursor-not-allowed"
                        : "bg-white border-amber-300 hover:border-amber-400"
                    }`}
                  />
                ))}
              </div>

              {/* Error Message */}
              {otpError && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">
                  <p className="text-xs text-red-700 text-center font-medium">
                    {otpError}
                  </p>
                </div>
              )}

              {/* Timer and Resend */}
              <div className="text-center mb-4">
                {resendTimer > 0 ? (
                  <p className="text-xs text-gray-500">
                    Kirim ulang OTP dalam <span className="font-semibold text-[#1e4070]">{resendTimer}</span> detik
                  </p>
                ) : (
                  <button
                    onClick={handleResendOtp}
                    className="text-xs text-[#1e4070] font-semibold hover:underline"
                  >
                    Kirim ulang OTP
                  </button>
                )}
              </div>
            </div>

            <AlertDialogFooter className="flex-row gap-2 sm:gap-2">
              <AlertDialogCancel className="flex-1 rounded-xl border-gray-200 text-gray-700 hover:bg-gray-50 mt-0">
                Batal
              </AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleVerifyOtp}
                disabled={isBlocked || verifying}
                className="flex-1 rounded-xl bg-[#1e4070] hover:bg-[#2a5294] text-white disabled:bg-gray-300 disabled:hover:bg-gray-300"
              >
                {verifying ? "Memverifikasi..." : "Verifikasi"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </AppViewportFrame>
  );
}