import { useState, useEffect } from "react";
import { User, Mail, Lock, Eye, EyeOff, Check, X, ArrowLeft } from "lucide-react";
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

import * as authService from "../../services/authService";
import { AppViewportFrame } from "./AppViewportFrame";

interface RegisterScreenProps {
  onBackToLogin?: () => void;
}

export function RegisterScreen({ onBackToLogin }: RegisterScreenProps) {
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showOtpPopup, setShowOtpPopup] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState(60);
  const [otpExpiryTimer, setOtpExpiryTimer] = useState(300); // 5 minutes
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [isOtpExpired, setIsOtpExpired] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // Password validation
  const hasMinLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[@#$%!]/.test(password);

  // Check if all password requirements are met
  const allPasswordRequirementsMet = hasMinLength && hasUpperCase && hasLowerCase && hasNumber && hasSymbol;

  // Check if form is valid
  const isFormValid = nama.trim() !== "" && 
                       email.trim() !== "" && 
                       password.trim() !== "" && 
                       confirmPassword.trim() !== "" &&
                       allPasswordRequirementsMet &&
                       password === confirmPassword;
  const canSubmitRegister = isFormValid && !requestingOtp;

  // Resend OTP countdown timer
  useEffect(() => {
    if (showOtpPopup && resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [showOtpPopup, resendTimer]);

  // OTP expiry timer (5 minutes)
  useEffect(() => {
    if (showOtpPopup && otpExpiryTimer > 0 && !isOtpExpired) {
      const timer = setTimeout(() => {
        setOtpExpiryTimer(otpExpiryTimer - 1);
        if (otpExpiryTimer - 1 === 0) {
          setIsOtpExpired(true);
          setOtpError("OTP kadaluarsa. Silahkan kirim ulang.");
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [showOtpPopup, otpExpiryTimer, isOtpExpired]);

  const handleDaftar = async () => {
    if (!canSubmitRegister) {
      if (!isFormValid) {
        setRegisterError("Lengkapi data pendaftaran dan pastikan kata sandi valid.");
      }
      return;
    }

    try {
      setRequestingOtp(true);
      setRegisterError("");
      setOtpError("");

      await authService.requestOtp({ email });

      setShowOtpPopup(true);
      setResendTimer(60);
      setOtpExpiryTimer(300);
      setOtpAttempts(0);
      setOtpError("");
      setIsOtpExpired(false);
      setIsBlocked(false);
      setOtp(["", "", "", "", "", ""]);
    } catch (error: any) {
      const message =
        error?.body?.errors?.email?.[0] ||
        error?.body?.message ||
        "Gagal mengirim OTP. Silakan coba lagi.";
      setRegisterError(String(message));
    } finally {
      setRequestingOtp(false);
    }
  };

  const handleResendOtp = () => {
    if (resendTimer === 0 && !isBlocked) {
      // Kirim ulang OTP melalui backend
      void (async () => {
        try {
          await authService.requestOtp({ email });
          setResendTimer(60);
          setOtpExpiryTimer(300);
          setIsOtpExpired(false);
          setOtpError("");
          setOtp(["", "", "", "", "", ""]);
        } catch (error: any) {
          const message =
            error?.body?.errors?.email?.[0] ||
            error?.body?.message ||
            "Gagal mengirim ulang OTP. Silakan coba lagi.";
          setOtpError(message);
        }
      })();
    }
  };

  const handleVerifyOtp = async () => {
    const otpValue = otp.join("");
    
    if (isOtpExpired) {
      setOtpError("OTP kadaluarsa. Silahkan kirim ulang.");
      return;
    }

    if (isBlocked) {
      return;
    }

    try {
      setVerifyingOtp(true);

      await authService.register({
        name: nama,
        email,
        password,
        password_confirmation: password,
        otp: otpValue,
      });

      setShowOtpPopup(false);
      setShowSuccessPopup(true);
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
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSuccessOke = () => {
    setShowSuccessPopup(false);
    onBackToLogin?.();
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value[0];
    }
    
    if (!/^\d*$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setOtpError(""); // Clear error when user types

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const PasswordRequirement = ({ met, text }: { met: boolean; text: string }) => (
    <div className="flex items-center gap-2 text-xs">
      {met ? (
        <Check size={14} className="text-green-600 flex-shrink-0" />
      ) : (
        <X size={14} className="text-gray-400 flex-shrink-0" />
      )}
      <span className={met ? "text-green-700" : "text-gray-500"}>{text}</span>
    </div>
  );

  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        {/* Header with Yellow/Amber Background */}
        <div className="app-brand-screen-header shadow-md">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: "var(--brand-orange-300)" }}></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: "var(--brand-orange-600)" }}></div>
          
          <div className="px-4 relative z-10 w-full">
            <div className="flex items-center justify-center h-14">
              {/* Back Button */}
              <button
                onClick={onBackToLogin}
                className="absolute left-4 w-10 h-10 flex items-center justify-center rounded-full hover:bg-amber-300/30 transition-colors active:scale-95"
              >
                <ArrowLeft size={24} className="text-[#1e4070]" strokeWidth={2.5} />
              </button>
              
              {/* Title - Centered */}
              <h1 className="text-2xl font-bold text-[#1e4070]">
                Daftar Akun
              </h1>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-6 py-6">
          {/* Form Container */}
          <div className="w-full bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl p-6 shadow-lg border border-amber-200">
            <div className="space-y-4">
              {/* Nama Field */}
              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Nama
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-600">
                    <User size={20} />
                  </div>
                  <input
                    type="text"
                    placeholder="Masukkan nama"
                    value={nama}
                    onChange={(e) => {
                      setNama(e.target.value);
                      setRegisterError("");
                    }}
                    className="w-full bg-white rounded-xl pl-11 pr-4 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm border border-amber-200"
                  />
                </div>
              </div>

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
                      setRegisterError("");
                    }}
                    className="w-full bg-white rounded-xl pl-11 pr-4 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm border border-amber-200"
                  />
                </div>
              </div>

              {/* Kata Sandi Field */}
              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Kata Sandi
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-600">
                    <Lock size={20} />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setRegisterError("");
                    }}
                    className="w-full bg-white rounded-xl pl-11 pr-12 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm border border-amber-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-600 hover:text-amber-700 transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>

                {/* Password Requirements */}
                {password && (
                  <div className="mt-3 space-y-1.5 bg-white/50 rounded-lg p-3 border border-amber-200/50">
                    <PasswordRequirement met={hasMinLength} text="Minimal 8 karakter" />
                    <PasswordRequirement met={hasUpperCase} text="Mengandung huruf besar" />
                    <PasswordRequirement met={hasLowerCase} text="Mengandung huruf kecil" />
                    <PasswordRequirement met={hasNumber} text="Mengandung angka" />
                    <PasswordRequirement met={hasSymbol} text="Mengandung simbol" />
                  </div>
                )}
              </div>

              {/* Konfirmasi Kata Sandi Field */}
              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <div className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                    confirmPassword && password !== confirmPassword ? "text-red-500" : "text-amber-600"
                  }`}>
                    <Lock size={20} />
                  </div>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Ulangi kata sandi"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setRegisterError("");
                    }}
                    className={`w-full bg-white rounded-xl pl-11 pr-12 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none shadow-sm border-2 transition-colors ${
                      confirmPassword && password !== confirmPassword
                        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200"
                        : "border-amber-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                      confirmPassword && password !== confirmPassword 
                        ? "text-red-500 hover:text-red-600"
                        : "text-amber-600 hover:text-amber-700"
                    }`}
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                
                {/* Error Message - Real-time validation */}
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-xs text-red-600 mt-2 font-medium">
                    Kata sandi belum cocok
                  </p>
                )}
              </div>

              {/* Register Button */}
              <Button 
                type="button"
                onClick={handleDaftar}
                disabled={!canSubmitRegister}
                className={`w-full py-3 rounded-xl text-sm font-semibold shadow-lg transition-all mt-6 touch-manipulation active:scale-[0.99] ${
                  isFormValid
                    ? "bg-[#1e4070] hover:bg-[#2a5294] text-white hover:shadow-xl"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {requestingOtp ? "Mengirim OTP..." : "Daftar"}
              </Button>
              {registerError && (
                <div className="bg-red-100 border border-red-300 rounded-lg px-3 py-2">
                  <p className="text-xs text-red-700 text-center font-medium">
                    {registerError}
                  </p>
                </div>
              )}
              {!isFormValid && (
                <p className="text-xs text-amber-700 text-center mt-2">
                  Lengkapi data dan pastikan kata sandi memenuhi semua syarat.
                </p>
              )}
            </div>
          </div>

          {/* Back to Login Link */}
          <div className="mt-6 text-center pb-4">
            <p className="text-sm text-gray-600">
              Sudah Punya Akun?{" "}
              <button 
                onClick={onBackToLogin}
                className="text-[#1e4070] font-semibold hover:underline"
              >
                Masuk
              </button>
            </p>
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
                Masukkan kode OTP yang dikirim ke email Anda.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="py-2">
              {/* OTP Input */}
              <div className="flex justify-center gap-2 mb-2">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-${index}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    disabled={isBlocked || isOtpExpired}
                    className={`w-10 h-10 text-center text-lg font-semibold bg-amber-50 border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                      otpError 
                        ? "border-red-400 focus:border-red-500" 
                        : "border-amber-300 focus:border-amber-500"
                    } ${isBlocked || isOtpExpired ? "opacity-50 cursor-not-allowed" : ""}`}
                  />
                ))}
              </div>

              {/* Error Message */}
              {otpError && (
                <div className="text-center mb-3">
                  <p className="text-xs text-red-600 font-medium">
                    {otpError}
                  </p>
                </div>
              )}

              {/* Resend OTP */}
              <div className="text-center mb-4">
                {resendTimer > 0 && !isOtpExpired ? (
                  <p className="text-sm text-gray-500">
                    Kirim ulang OTP dalam {resendTimer} detik
                  </p>
                ) : (
                  <button 
                    onClick={handleResendOtp}
                    disabled={isBlocked}
                    className={`text-sm font-semibold ${
                      isBlocked 
                        ? "text-gray-400 cursor-not-allowed" 
                        : "text-[#1e4070] hover:underline"
                    }`}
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
                disabled={isBlocked || isOtpExpired || otp.join("").length !== 6 || verifyingOtp}
                className={`flex-1 rounded-xl ${
                  isBlocked || isOtpExpired || otp.join("").length !== 6
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"
                    : "bg-[#1e4070] hover:bg-[#2a5294] text-white"
                }`}
              >
                {verifyingOtp ? "Memverifikasi..." : "Verifikasi"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Success Dialog */}
        <AlertDialog open={showSuccessPopup} onOpenChange={setShowSuccessPopup}>
          <AlertDialogContent className="max-w-[calc(100vw-3rem)] sm:max-w-[340px] rounded-3xl">
            <AlertDialogHeader>
              {/* Icon */}
              <div className="flex justify-center mb-2">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-green-500 flex items-center justify-center shadow-lg">
                  <Check size={36} className="text-white" strokeWidth={3} />
                </div>
              </div>
              
              <AlertDialogTitle className="text-xl text-[#1e4070] text-center">
                Pendaftaran Berhasil
              </AlertDialogTitle>
              <AlertDialogDescription className="text-center text-gray-600 leading-relaxed">
                Akun berhasil didaftarkan.
                <br />
                Silahkan tunggu aktivasi admin.
                <br />
                Informasi akan dikirim melalui email.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="sm:justify-center">
              <AlertDialogAction 
                onClick={handleSuccessOke}
                className="w-full rounded-xl bg-[#1e4070] hover:bg-[#2a5294] text-white"
              >
                Oke
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </AppViewportFrame>
  );
}