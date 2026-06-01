import { useState, useEffect } from "react";
import logoImage from "../../assets/a9f09459578db00c7836a671868c8acfde7f4d95.png";
import { 
  Home as HomeIcon, 
  History, 
  User
} from "lucide-react";
import { HomeContent } from "./HomeContent";
import { ProfileScreen } from "./ProfileScreen";
import { MemberDataScreen } from "./MemberDataScreen";
import { AODataScreen } from "./AODataScreen";
import LODataScreen from "./LODataScreen";
import { KelompokSahabatScreen } from "./KelompokSahabatScreen";
import { KetuaKSDataScreen } from "./KetuaKSDataScreen";
import { JlhKeluargaDataScreen } from "./JlhKeluargaDataScreen";
import { SekretarisKSDataScreen } from "./SekretarisKSDataScreen";
import { DataPenghasilanScreen } from "./DataPenghasilanScreen";
import { DataPengelolaScreen } from "./DataPengelolaScreen";
import { DataTrsScreen } from "./DataTrsScreen";
import { TargetRealisasiScreen } from "./TargetRealisasiScreen";
import { MemberKelompokReadOnlyScreen } from "./MemberKelompokReadOnlyScreen";
import { AppViewportFrame } from "./AppViewportFrame";
import { useAuth } from "../../state/authStore";

interface MainDashboardProps {
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
}

export function MainDashboard({ userName = "Pengguna", userEmail = "aktif@test.com", onLogout }: MainDashboardProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"home" | "history" | "profile">("home");
  const [activeMenu, setActiveMenu] = useState<number | null>(null);

  const effectiveName = (user?.name as string | undefined) ?? userName;
  const effectiveEmail = (user?.email as string | undefined) ?? userEmail;
  const userRole = (user?.role as string | undefined) ?? undefined;

  const ADMIN_ONLY_MENU_IDS = [1, 2, 3, 4, 5, 6, 8];
  const STAFF_HIDDEN_HOME_MENU_IDS = [7, 9, 11];

  useEffect(() => {
    if (userRole !== "user") return;
    if (activeMenu !== null && ADMIN_ONLY_MENU_IDS.includes(activeMenu)) {
      setActiveMenu(null);
    }
  }, [userRole, activeMenu, activeTab]);

  useEffect(() => {
    if (userRole === "user") return;
    if (activeMenu !== null && STAFF_HIDDEN_HOME_MENU_IDS.includes(activeMenu)) {
      setActiveMenu(null);
    }
  }, [userRole, activeMenu]);

  const handleMenuClick = (menuId: number) => {
    setActiveMenu(menuId);
  };

  const handleBackToHome = () => {
    setActiveMenu(null);
    setActiveTab("home");
  };

  return (
    <AppViewportFrame className="bg-white">
        {/* Header - Only show on home tab */}
        {activeTab === "home" && !activeMenu && (
          <div className="app-brand-screen-header shadow-md">
            {/* Decorative pattern in header */}
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: 'var(--brand-orange-600)' }}></div>
            
            <div className="relative z-10 flex w-full items-center gap-3 px-4">
              <div className="flex-shrink-0">
                <img src={logoImage} alt="Logo Obor Mas" className="w-14 h-14 object-contain" />
              </div>
              <div className="min-w-0 flex-1 break-words">
                <h1 className="app-header-title text-xl leading-tight text-[#1e4070]">Kelompok Sahabat Obor Mas</h1>
                <p className="mt-0.5 text-[13px] leading-tight text-[#1e4070]">Aplikasi Pengelolaan Kunjungan dan Kelompok</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area - flex-1 min-h-0 agar bottom nav selalu terlihat di semua layar */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          {activeTab === "home" && !activeMenu && <HomeContent userName={effectiveName} userRole={userRole} onMenuClick={handleMenuClick} />}
          {activeTab === "home" && activeMenu === 1 && <MemberDataScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 2 && <LODataScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 3 && <AODataScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 4 && <KelompokSahabatScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 5 && <KetuaKSDataScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 6 && <SekretarisKSDataScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 7 && <DataPenghasilanScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 8 && <DataPengelolaScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 9 && <JlhKeluargaDataScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 11 && <DataTrsScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 12 && <MemberKelompokReadOnlyScreen onBack={handleBackToHome} />}
          {activeTab === "home" && activeMenu === 13 && (
            <TargetRealisasiScreen onBack={handleBackToHome} userRole={userRole} />
          )}
          {activeTab === "home" && activeMenu === 10 && (
            <KelompokSahabatScreen standaloneContentTab="kunjungan" onBack={handleBackToHome} />
          )}
        {activeTab === "history" && (
          <KelompokSahabatScreen standaloneContentTab="riwayat" onBack={() => setActiveTab("home")} />
        )}
          {activeTab === "profile" && (
            <ProfileScreen 
              userName={effectiveName} 
              userEmail={effectiveEmail} 
              onLogout={onLogout}
              onBack={() => setActiveTab("home")}
            />
          )}
        </div>

        {/* Bottom Navigation - Creative Floating Design */}
        <div className="flex-shrink-0 rounded-t-3xl border-t border-gray-200 bg-white px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] shadow-2xl">
          <div className="flex justify-around items-center relative">
            {/* Beranda Tab */}
            <button
              onClick={() => {
                setActiveTab("home");
                setActiveMenu(null);
              }}
              className="relative flex flex-col items-center gap-1 group"
            >
              {/* Floating Icon Container */}
              <div className={`relative transition-all duration-300 ${
                activeTab === "home" 
                  ? "scale-105 -translate-y-0.5" 
                  : "scale-100"
              }`}>
                {/* Glow Effect */}
                {activeTab === "home" && (
                  <div className="absolute inset-0 bg-brand-card rounded-xl blur-lg opacity-50 animate-pulse"></div>
                )}
                
                {/* Icon Background */}
                <div className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  activeTab === "home" 
                    ? "bg-brand-card shadow-md" 
                    : "bg-gray-100 group-hover:bg-gray-200"
                }`}>
                  <HomeIcon 
                    size={22} 
                    className={`transition-all duration-300 ${
                      activeTab === "home" 
                        ? "text-white" 
                        : "text-gray-400 group-hover:text-gray-600"
                    }`}
                    strokeWidth={2.5}
                  />
                  
                  {/* Active Dot Indicator */}
                  {activeTab === "home" && (
                    <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-white shadow-sm"></div>
                  )}
                </div>
              </div>
              
              {/* Label */}
              <span className={`text-[10px] font-semibold transition-all duration-300 ${
                activeTab === "home" 
                  ? "text-[var(--brand-orange-600)]" 
                  : "text-gray-400 group-hover:text-gray-600"
              }`}>
                Beranda
              </span>
            </button>

            <button
              onClick={() => setActiveTab("history")}
              className="relative flex flex-col items-center gap-1 group"
            >
              {/* Floating Icon Container */}
              <div className={`relative transition-all duration-300 ${
                activeTab === "history" 
                  ? "scale-105 -translate-y-0.5" 
                  : "scale-100"
              }`}>
                {/* Glow Effect */}
                {activeTab === "history" && (
                  <div className="absolute inset-0 bg-brand-card rounded-xl blur-lg opacity-50 animate-pulse"></div>
                )}
                
                {/* Icon Background */}
                <div className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  activeTab === "history" 
                    ? "bg-brand-card shadow-md" 
                    : "bg-gray-100 group-hover:bg-gray-200"
                }`}>
                  <History 
                    size={22} 
                    className={`transition-all duration-300 ${
                      activeTab === "history" 
                        ? "text-white" 
                        : "text-gray-400 group-hover:text-gray-600"
                    }`}
                    strokeWidth={2.5}
                  />
                  
                  {/* Active Dot Indicator */}
                  {activeTab === "history" && (
                    <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-white shadow-sm"></div>
                  )}
                </div>
              </div>
              
              {/* Label */}
              <span className={`text-[10px] font-semibold transition-all duration-300 ${
                activeTab === "history" 
                  ? "text-[var(--brand-orange-600)]" 
                  : "text-gray-400 group-hover:text-gray-600"
              }`}>
                Riwayat
              </span>
            </button>

            {/* Profil Tab */}
            <button
              onClick={() => setActiveTab("profile")}
              className="relative flex flex-col items-center gap-1 group"
            >
              {/* Floating Icon Container */}
              <div className={`relative transition-all duration-300 ${
                activeTab === "profile" 
                  ? "scale-105 -translate-y-0.5" 
                  : "scale-100"
              }`}>
                {/* Glow Effect */}
                {activeTab === "profile" && (
                  <div className="absolute inset-0 bg-brand-card rounded-xl blur-lg opacity-50 animate-pulse"></div>
                )}
                
                {/* Icon Background */}
                <div className={`relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  activeTab === "profile" 
                    ? "bg-brand-card shadow-md" 
                    : "bg-gray-100 group-hover:bg-gray-200"
                }`}>
                  <User 
                    size={22} 
                    className={`transition-all duration-300 ${
                      activeTab === "profile" 
                        ? "text-white" 
                        : "text-gray-400 group-hover:text-gray-600"
                    }`}
                    strokeWidth={2.5}
                  />
                  
                  {/* Active Dot Indicator */}
                  {activeTab === "profile" && (
                    <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-white shadow-sm"></div>
                  )}
                </div>
              </div>
              
              {/* Label */}
              <span className={`text-[10px] font-semibold transition-all duration-300 ${
                activeTab === "profile" 
                  ? "text-[var(--brand-orange-600)]" 
                  : "text-gray-400 group-hover:text-gray-600"
              }`}>
                Profil
              </span>
            </button>
          </div>
        </div>
    </AppViewportFrame>
  );
}
