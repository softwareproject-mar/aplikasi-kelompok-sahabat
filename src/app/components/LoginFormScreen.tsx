import { useState } from "react";
import logoImage from "../../assets/a9f09459578db00c7836a671868c8acfde7f4d95.png";
import illustrationImage from "../../assets/94db4bfff6d6cdb85acb6da6e87be48717ae009d.png";
import { AppViewportFrame } from "./AppViewportFrame";
import { Button } from "./ui/button";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../state/authStore";

interface LoginFormScreenProps {
  onForgotPassword?: () => void;
  onRegister?: () => void;
  onLoginSuccess?: (userName: string) => void;
}

const LOGIN_MSG_BELUM_TERDAFTAR = "Pengguna belom terdaftar.";

/** Satukan tampilan: nonaktif / belum terdaftar / belum diaktifkan dari berbagai versi API. */
function formatLoginApiError(raw: string): string {
  const s = raw.trim();
  const l = s.toLowerCase();
  const belumTerdaftar =
    l.includes("belum terdaftar") || l.includes("belom terdaftar");
  const belumAktif = l.includes("akun") && l.includes("belum diaktifkan");
  if (l.includes("dinonaktifkan") || belumTerdaftar || belumAktif) {
    return LOGIN_MSG_BELUM_TERDAFTAR;
  }
  return s;
}

export function LoginFormScreen({ onForgotPassword, onRegister, onLoginSuccess }: LoginFormScreenProps) {
  const { login, user, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [idPengguna, setIdPengguna] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [loginError, setLoginError] = useState("");

  const handleLogin = async () => {
    // Clear previous error
    setLoginError("");

    // Check if fields are empty
    if (!idPengguna.trim() || !kataSandi.trim()) {
      setLoginError("Email dan kata sandi harus diisi.");
      return;
    }

    try {
      await login(idPengguna, kataSandi);

      if (onLoginSuccess) {
        const displayName =
          (user && (user.name as string | undefined)) || idPengguna;
        onLoginSuccess(displayName);
      }
    } catch (err: any) {
      const raw =
        err?.body?.errors?.device_id?.[0] ||
        err?.body?.errors?.email?.[0] ||
        err?.body?.message ||
        err?.message ||
        "Email atau kata sandi salah.";
      setLoginError(formatLoginApiError(String(raw)));
    }
  };

  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        {/* Header brand + logo/teks (sama LoginScreen) */}
        <div className="app-brand-screen-header shadow-md">
          {/* Decorative pattern in header */}
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: 'var(--brand-orange-600)' }}></div>
          
          <div className="px-4 flex items-center gap-3 relative z-10 w-full min-w-0">
            <div className="flex-shrink-0">
              <img src={logoImage} alt="Logo Obor Mas" className="w-14 h-14 object-contain" />
            </div>
            <div className="min-w-0 flex-1 break-words">
              <h1 className="app-header-title text-xl leading-tight text-[#1e4070]">
                Kelompok Sahabat Obor Mas
              </h1>
              <p className="mt-0.5 text-[13px] leading-tight text-[#1e4070]">
                Aplikasi Pengelolaan Kunjungan dan Kelompok
              </p>
            </div>
          </div>
        </div>

        {/* Illustration: min-h-0 + object-contain agar konsisten di berbagai tinggi layar */}
        <div className="relative flex min-h-0 flex-1 flex-col items-stretch justify-center bg-white px-2 pb-2">
          <div className="flex h-full min-h-0 w-full items-center justify-center">
            <img
              src={illustrationImage}
              alt="Professional Team Illustration"
              className="max-h-full w-full object-contain object-center drop-shadow-md"
            />
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-brand-card rounded-t-3xl px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] shadow-2xl flex-shrink-0 relative overflow-hidden">
          {/* Decorative patterns */}
          <div className="absolute top-0 left-0 w-40 h-40 rounded-full opacity-10 -translate-y-20 -translate-x-20" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
          <div className="absolute bottom-0 right-0 w-32 h-32 rounded-full opacity-10 translate-y-16 translate-x-16" style={{ backgroundColor: 'var(--brand-orange-600)' }}></div>
          
          <div className="space-y-3 relative z-10">
            {/* Email Field */}
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand-orange-600)' }}>
                <User size={20} />
              </div>
              <input
                type="text"
                placeholder="Email"
                value={idPengguna}
                onChange={(e) => setIdPengguna(e.target.value)}
                className="w-full bg-white rounded-xl pl-11 pr-4 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--brand-orange-500)] shadow-sm"
              />
            </div>

            {/* Kata Sandi Field */}
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand-orange-600)' }}>
                <Lock size={20} />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Kata Sandi"
                value={kataSandi}
                onChange={(e) => setKataSandi(e.target.value)}
                className="w-full bg-white rounded-xl pl-11 pr-12 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--brand-orange-500)] shadow-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors hover:opacity-80"
                style={{ color: 'var(--brand-orange-600)' }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {/* Lupa Kata Sandi Link */}
            <div className="text-right -mt-1">
              <button 
                onClick={onForgotPassword}
                className="text-xs text-[#1e4070] hover:underline font-medium"
              >
                Lupa Kata Sandi?
              </button>
            </div>

            {/* Error Message */}
            {loginError && (
              <div className="bg-red-100 border border-red-300 rounded-lg px-3 py-2">
                <p className="text-xs text-red-700 text-center font-medium">
                  {loginError}
                </p>
              </div>
            )}

            {/* Login Button */}
            <Button 
              className="w-full bg-[#1e4070] hover:bg-[#2a5294] text-white py-3 rounded-xl text-sm font-semibold shadow-lg transition-all hover:shadow-xl hover:scale-[1.02]"
              onClick={handleLogin}
              disabled={loading}
            >
              {loading ? "Memproses..." : "MASUK"}
            </Button>

            {/* Belum Punya Akun Link */}
            <div className="text-center">
              <p className="text-xs text-[#1e4070]">
                Belum Punya Akun?{" "}
                <button 
                  onClick={onRegister}
                  className="font-semibold hover:underline"
                >
                  Daftar
                </button>
              </p>
            </div>
          </div>

          <div className="mt-2 pt-1.5 border-t relative z-10" style={{ borderColor: 'rgba(217, 119, 6, 0.3)' }}>
            <p className="text-xs text-[#1e4070]">© 2026 Obor Mas</p>
          </div>
        </div>
    </AppViewportFrame>
  );
}
