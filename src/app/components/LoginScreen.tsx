import logoImage from "../../assets/a9f09459578db00c7836a671868c8acfde7f4d95.png";
import illustrationImage from "../../assets/94db4bfff6d6cdb85acb6da6e87be48717ae009d.png";
import { AppViewportFrame } from "./AppViewportFrame";
import { Button } from "./ui/button";

interface LoginScreenProps {
  onGetStarted?: () => void;
}

export function LoginScreen({ onGetStarted }: LoginScreenProps) {
  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        {/* Strip brand; logo + teks vertikal center */}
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

        {/* Illustration: min-h-0 agar flex bisa menyusut di layar pendek; gambar object-contain */}
        <div className="relative flex min-h-0 flex-1 flex-col items-stretch justify-center bg-white px-2 pb-2">
          <div className="flex h-full min-h-0 w-full items-center justify-center">
            <img
              src={illustrationImage}
              alt="Professional Team Illustration"
              className="max-h-full w-full object-contain object-center drop-shadow-md"
            />
          </div>
        </div>

        {/* Bottom Content Card */}
        <div className="bg-brand-card rounded-t-3xl px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] shadow-2xl flex-shrink-0 relative overflow-hidden">
          {/* Decorative pattern in footer */}
          <div className="absolute top-0 left-0 w-40 h-40 rounded-full opacity-10 -translate-y-20 -translate-x-20" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
          <div className="absolute bottom-0 right-0 w-32 h-32 rounded-full opacity-10 translate-y-16 translate-x-16" style={{ backgroundColor: 'var(--brand-orange-600)' }}></div>
          
          <div className="space-y-2 relative z-10">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-[#1e4070]">
                Selamat Datang,
              </h2>
              <p className="text-sm text-[#1e4070]">
                di Aplikasi Kelompok Sahabat Obor Mas
              </p>
            </div>

            <div>
              <p className="text-xs text-[#1e4070] leading-relaxed">
                Kelola kunjungan dan aktivitas kelompok dengan lebih mudah dan terintegrasi.
              </p>
            </div>

            <Button 
              onClick={onGetStarted}
              className="w-full bg-[#1e4070] hover:bg-[#2a5294] text-white py-3 rounded-xl text-sm font-semibold shadow-lg transition-all hover:shadow-xl hover:scale-[1.02]"
            >
              MASUK
            </Button>
          </div>

          <div className="mt-2 pt-1.5 border-t relative z-10" style={{ borderColor: 'rgba(217, 119, 6, 0.3)' }}>
            <p className="text-xs text-[#1e4070]">© 2026 Obor Mas</p>
          </div>
        </div>
    </AppViewportFrame>
  );
}
