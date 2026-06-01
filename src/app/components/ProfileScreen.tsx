import { useState } from "react";
import { LogOut, ChevronRight, CheckCircle2, ArrowLeft, AlertCircle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { useAuth } from "../../state/authStore";

interface ProfileScreenProps {
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
  onBack?: () => void;
}

export function ProfileScreen({ 
  userName = "User Aktif", 
  userEmail = "aktif@test.com",
  onLogout,
  onBack
}: ProfileScreenProps) {
  const { user, logout } = useAuth();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const effectiveName = (user?.name as string | undefined) ?? userName;
  const effectiveEmail = (user?.email as string | undefined) ?? userEmail;

  const handleLogout = async () => {
    setShowLogoutDialog(false);
    try {
      await logout();
    } finally {
      onLogout?.();
    }
  };

  // Get initial from username
  const userInitial = effectiveName.charAt(0).toUpperCase();

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white">
      {/* Header with Back Navigation - Same structure as Beranda (Safe Area + App Bar) */}
      <div className="app-brand-screen-header shadow-md">
        {/* Decorative pattern */}
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: "var(--brand-orange-300)" }}></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: "var(--brand-orange-600)" }}></div>
        
        <div className="px-4 relative z-10 w-full">
          <div className="flex items-center justify-center h-14">
            {/* Back Button */}
            <button
              onClick={onBack}
              className="absolute left-4 w-10 h-10 flex items-center justify-center transition-colors active:scale-95"
            >
              <ArrowLeft size={24} className="text-[#1e4070]" strokeWidth={2.5} />
            </button>
            
            {/* Title - Centered */}
            <h1 className="text-2xl font-bold text-[#1e4070] text-center">
              Profil
            </h1>
          </div>
        </div>
      </div>

      {/* Profile Information - No negative margin, clear spacing from header */}
      <div className="px-6 pt-8">
        {/* Avatar - Positioned clearly below header in content area */}
        <div className="flex justify-center mb-4">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#1e4070] to-[#2d5a9e] flex items-center justify-center shadow-lg">
            <span className="text-4xl font-bold text-white">{userInitial}</span>
          </div>
        </div>

        {/* Name */}
        <h2 className="text-2xl font-bold text-[#1e4070] text-center mb-2">
          {effectiveName}
        </h2>

        {/* Email Pill */}
        <div className="flex justify-center mb-8">
          <div className="bg-gray-100 px-4 py-2 rounded-full">
            <p className="text-sm text-gray-600">{effectiveEmail}</p>
          </div>
        </div>

        {/* Account Information Cards */}
        <div className="space-y-3 pb-6">
          {/* Status Akun Card */}
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 size={20} className="text-green-500" strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-0.5">Status Akun</p>
                  <p className="text-base font-semibold text-green-600">Aktif</p>
                </div>
              </div>
            </div>
          </div>

          {/* Logout Card */}
          <button
            onClick={() => setShowLogoutDialog(true)}
            className="w-full bg-white rounded-2xl p-4 border border-gray-100 transition-all active:scale-[0.98] hover:border-red-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <LogOut size={20} className="text-red-500" strokeWidth={2.5} />
                </div>
                <p className="text-base font-semibold text-red-500">Keluar</p>
              </div>
              <ChevronRight size={20} className="text-gray-400" />
            </div>
          </button>
        </div>
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent className="max-w-[calc(100vw-3rem)] sm:max-w-[340px] rounded-3xl">
          <AlertDialogHeader>
            {/* Icon */}
            <div className="flex justify-center mb-2">
              <div className="w-16 h-16 rounded-full bg-brand-card flex items-center justify-center shadow-lg">
                <AlertCircle size={32} className="text-white" strokeWidth={2.5} />
              </div>
            </div>
            
            <AlertDialogTitle className="text-xl text-[#1e4070] text-center">
              Keluar
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600 text-center">
              Apakah Anda yakin keluar dari aplikasi?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 sm:gap-2">
            <AlertDialogCancel className="flex-1 rounded-xl border-gray-200 text-gray-700 hover:bg-gray-50 mt-0">
              Batal
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLogout}
              className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 text-white"
            >
              Keluar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
