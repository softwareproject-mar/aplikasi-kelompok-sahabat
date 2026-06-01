import { useState } from "react";
import { ArrowLeft, Lock, Eye, EyeOff, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "./ui/button";
import { AppViewportFrame } from "./AppViewportFrame";
import * as authService from "../../services/authService";

interface CreateNewPasswordScreenProps {
  email: string;
  resetToken: string;
  onBack?: () => void;
  onSuccess?: () => void;
}

export function CreateNewPasswordScreen({ email, resetToken, onBack, onSuccess }: CreateNewPasswordScreenProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Password validation states
  const hasMinLength = newPassword.length >= 8;
  const hasUpperCase = /[A-Z]/.test(newPassword);
  const hasLowerCase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);

  const isPasswordValid = hasMinLength && hasUpperCase && hasLowerCase && hasNumber && hasSymbol;
  const isFormValid = isPasswordValid && newPassword === confirmPassword && confirmPassword !== "";

  const handleSave = async () => {
    setError("");

    if (!isPasswordValid) {
      setError("Kata sandi belum sesuai.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Kata sandi tidak sama.");
      return;
    }

    try {
      setLoading(true);
      await authService.resetPassword({
        email,
        reset_token: resetToken,
        password: newPassword,
        password_confirmation: newPassword,
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      const message =
        err?.body?.errors?.reset_token?.[0] ||
        err?.body?.message ||
        "Gagal memperbarui kata sandi. Silakan coba lagi.";
      setError(message);
    } finally {
      setLoading(false);
    }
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
                Buat Kata Sandi Baru
              </h1>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-6 py-8">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-brand-card flex items-center justify-center shadow-lg">
              <Lock size={40} className="text-[#1e4070]" strokeWidth={2} />
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-gray-600 text-center mb-6">
            Buat kata sandi baru untuk akun <span className="font-semibold text-[#1e4070]">{email}</span>
          </p>

          {/* Form Container */}
          <div className="w-full bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl p-6 shadow-lg border border-amber-200">
            <div className="space-y-4">
              {/* Kata Sandi Baru Field */}
              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-600">
                    <Lock size={20} />
                  </div>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Masukkan kata sandi baru"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setError("");
                    }}
                    className="w-full bg-white rounded-xl pl-11 pr-12 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm border border-amber-200"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-600 hover:text-amber-700 transition-colors"
                  >
                    {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              {/* Konfirmasi Kata Sandi Field */}
              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative">
                  <div className={`absolute left-3 top-1/2 -translate-y-1/2 ${
                    confirmPassword && newPassword !== confirmPassword ? "text-red-500" : "text-amber-600"
                  }`}>
                    <Lock size={20} />
                  </div>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Ulangi kata sandi baru"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError("");
                    }}
                    className={`w-full bg-white rounded-xl pl-11 pr-12 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none shadow-sm border-2 transition-colors ${
                      confirmPassword && newPassword !== confirmPassword
                        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200"
                        : "border-amber-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                      confirmPassword && newPassword !== confirmPassword 
                        ? "text-red-500 hover:text-red-600"
                        : "text-amber-600 hover:text-amber-700"
                    }`}
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                
                {/* Error Message - Real-time validation */}
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-red-600 mt-2 font-medium">
                    Kata sandi belum cocok
                  </p>
                )}
              </div>

              {/* Password Requirements */}
              {newPassword && (
                <div className="bg-white rounded-lg p-3 border border-amber-200">
                  <p className="text-xs font-semibold text-gray-700 mb-2">Aturan Kata Sandi:</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {hasMinLength ? (
                        <CheckCircle2 size={14} className="text-green-600" />
                      ) : (
                        <XCircle size={14} className="text-gray-400" />
                      )}
                      <span className={`text-xs ${hasMinLength ? "text-green-700" : "text-gray-600"}`}>
                        Minimal 8 karakter
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasUpperCase ? (
                        <CheckCircle2 size={14} className="text-green-600" />
                      ) : (
                        <XCircle size={14} className="text-gray-400" />
                      )}
                      <span className={`text-xs ${hasUpperCase ? "text-green-700" : "text-gray-600"}`}>
                        Huruf besar
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasLowerCase ? (
                        <CheckCircle2 size={14} className="text-green-600" />
                      ) : (
                        <XCircle size={14} className="text-gray-400" />
                      )}
                      <span className={`text-xs ${hasLowerCase ? "text-green-700" : "text-gray-600"}`}>
                        Huruf kecil
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasNumber ? (
                        <CheckCircle2 size={14} className="text-green-600" />
                      ) : (
                        <XCircle size={14} className="text-gray-400" />
                      )}
                      <span className={`text-xs ${hasNumber ? "text-green-700" : "text-gray-600"}`}>
                        Angka
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasSymbol ? (
                        <CheckCircle2 size={14} className="text-green-600" />
                      ) : (
                        <XCircle size={14} className="text-gray-400" />
                      )}
                      <span className={`text-xs ${hasSymbol ? "text-green-700" : "text-gray-600"}`}>
                        Simbol
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-red-700 text-center font-medium">
                    {error}
                  </p>
                </div>
              )}

              {/* Submit Button */}
              <Button 
                onClick={handleSave}
                disabled={!isFormValid || loading}
                className={`w-full py-3 rounded-xl text-sm font-semibold shadow-lg transition-all ${
                  isFormValid
                    ? "bg-[#1e4070] hover:bg-[#2a5294] text-white hover:shadow-xl hover:scale-[1.02]"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {loading ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="app-brand-footer-strip">
          <div className="absolute top-0 left-0 w-40 h-40 bg-amber-300 rounded-full opacity-10 -translate-y-20 -translate-x-20"></div>
          <p className="text-xs text-[#1e4070] text-center relative z-10">© 2026 Obor Mas</p>
        </div>
    </AppViewportFrame>
  );
}
