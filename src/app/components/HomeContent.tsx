import { 
  Users, 
  Clipboard, 
  FolderOpen, 
  UsersRound, 
  Crown, 
  PenTool, 
  Wallet, 
  Settings, 
  Baby,
  MapPin,
  ArrowLeftRight,
  Target,
} from "lucide-react";

const USER_MENU_IDS = [7, 9, 10, 11, 12, 13] as const; // + Target & Realisasi

/** Di beranda staff (admin / bukan anggota): sembunyikan modul yang tetap ada untuk role `user`. */
const STAFF_HIDDEN_HOME_MENU_IDS = [7, 9, 11] as const; // Penghasilan, Jumlah Keluarga, Data Transaksi

interface HomeContentProps {
  userName?: string;
  userRole?: string;
  onMenuClick?: (menuId: number) => void;
}

export function HomeContent({ userName = "Pengguna", userRole, onMenuClick }: HomeContentProps) {
  const menuItems = [
    { id: 1, label: "Anggota", icon: Users, color: "#3b82f6" }, // Blue
    { id: 2, label: "Data LO", icon: Clipboard, color: "#a855f7" }, // Purple
    { id: 3, label: "Data AO", icon: FolderOpen, color: "#22c55e" }, // Green
    { id: 4, label: "Kelompok Sahabat", icon: UsersRound, color: "#f59e0b" }, // Brand orange (sama web & app)
    { id: 5, label: "Ketua KS", icon: Crown, color: "#ef4444" }, // Red
    { id: 6, label: "Sekretaris KS", icon: PenTool, color: "#06b6d4" }, // Cyan
    { id: 7, label: "Penghasilan", icon: Wallet, color: "#eab308" }, // Yellow
    { id: 8, label: "Pengelola", icon: Settings, color: "#6b7280" }, // Gray
    { id: 9, label: "Jumlah Keluarga", icon: Baby, color: "#ec4899" }, // Pink
    { id: 10, label: "Kunjungan", icon: MapPin, color: "#8b5cf6" }, // Indigo/Purple
    { id: 11, label: "Data Transaksi", icon: ArrowLeftRight, color: "#78716c" }, // Brown/Gray
    { id: 12, label: "Anggota", icon: Users, color: "#3b82f6" }, // Blue — daftar anggota kelompok (role user)
    { id: 13, label: "Target & Realisasi", icon: Target, color: "#0d9488" },
  ];

  const visibleMenuItems =
    userRole === "user"
      ? menuItems.filter((item) => (USER_MENU_IDS as readonly number[]).includes(item.id))
      : menuItems.filter(
          (item) =>
            item.id !== 12 &&
            !(STAFF_HIDDEN_HOME_MENU_IDS as readonly number[]).includes(item.id)
        );

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white">
      {/* Welcome Section */}
      <div className="px-6 pt-6 pb-4">
        <h2 className="text-2xl font-bold text-[#1e4070] mb-1">
          Selamat Datang, {userName}!
        </h2>
        <p className="text-sm text-gray-600">
          Kelola data Anda dengan mudah melalui menu yang tersedia.
        </p>
      </div>

      {/* Menu Grid with Simple 3D Icons */}
      <div className="px-4 pb-6">
        <div className="grid grid-cols-2 gap-4">
          {visibleMenuItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onMenuClick?.(item.id)}
                className="bg-white rounded-2xl p-5 transition-all active:scale-[0.97] border border-gray-100"
              >
                {/* 3D Icon Container - Solid Color with Depth */}
                <div className="relative mb-3 mx-auto w-16 h-16 perspective-container">
                  {/* Back layer for depth - darker shade */}
                  <div 
                    className="absolute w-16 h-16 rounded-2xl transform translate-x-1 translate-y-1"
                    style={{ 
                      backgroundColor: item.color,
                      opacity: 0.3,
                    }}
                  ></div>
                  
                  {/* Middle layer for depth */}
                  <div 
                    className="absolute w-16 h-16 rounded-2xl transform translate-x-0.5 translate-y-0.5"
                    style={{ 
                      backgroundColor: item.color,
                      opacity: 0.6,
                    }}
                  ></div>
                  
                  {/* Front layer - main icon container with slight perspective */}
                  <div 
                    className="relative w-16 h-16 rounded-2xl flex items-center justify-center transform-gpu"
                    style={{ 
                      backgroundColor: item.color,
                      transform: 'rotateX(5deg) rotateY(-5deg)',
                    }}
                  >
                    {/* Icon */}
                    <IconComponent size={28} className="text-white" strokeWidth={2.5} />
                  </div>
                </div>
                
                {/* Label */}
                <p className="text-xs text-gray-700 font-medium text-center leading-tight">
                  {item.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
