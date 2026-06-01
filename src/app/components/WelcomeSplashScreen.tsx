import { useEffect } from "react";
import { CheckCircle } from "lucide-react";
import { AppViewportFrame } from "./AppViewportFrame";

interface WelcomeSplashScreenProps {
  onComplete: () => void;
}

export function WelcomeSplashScreen({ onComplete }: WelcomeSplashScreenProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2000); // 2 seconds

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AppViewportFrame className="bg-gradient-to-b from-white to-gray-50">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6">
          {/* Success Icon with Animation */}
          <div className="mb-6 animate-scale-in">
            <div className="w-24 h-24 bg-brand-card rounded-full flex items-center justify-center shadow-2xl">
              <CheckCircle size={64} className="text-white" strokeWidth={2.5} />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-[#1e4070] mb-3 text-center">
            Selamat Datang!
          </h1>

          {/* Message */}
          <p className="text-sm text-gray-600 text-center max-w-xs leading-relaxed">
            Anda berhasil masuk ke aplikasi.
            <br />
            Silahkan lanjutkan untuk mengelola data Anda dengan mudah.
          </p>

          {/* Loading Animation */}
          <div className="mt-8 flex gap-2">
            <div className="w-2 h-2 bg-[var(--brand-orange-500)] rounded-full animate-bounce"></div>
            <div className="w-2 h-2 bg-[var(--brand-orange-500)] rounded-full animate-bounce delay-100"></div>
            <div className="w-2 h-2 bg-[var(--brand-orange-500)] rounded-full animate-bounce delay-200"></div>
          </div>
        </div>

      <style>{`
        @keyframes scale-in {
          0% {
            transform: scale(0);
            opacity: 0;
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .animate-scale-in {
          animation: scale-in 0.5s ease-out;
        }
      `}</style>
    </AppViewportFrame>
  );
}
