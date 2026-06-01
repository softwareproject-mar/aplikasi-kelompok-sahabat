import type { ReactNode } from "react";

interface AppViewportFrameProps {
  children: ReactNode;
  /** Background / gradient shell penuh lebar & tinggi viewport (tanpa letterbox). */
  className?: string;
}

/**
 * Shell mobile full-bleed: isi seluruh lebar & tinggi layar, tanpa scale transform
 * atau latar gelap samping — perilaku seperti web responsif biasa.
 */
export function AppViewportFrame({ children, className = "" }: AppViewportFrameProps) {
  return (
    <div
      className={`flex h-dvh max-h-dvh w-full min-h-0 flex-col overflow-hidden ${className}`.trim()}
    >
      {children}
    </div>
  );
}
