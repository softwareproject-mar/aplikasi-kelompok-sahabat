import { AlertCircle, CheckCircle2, Edit2, type LucideIcon } from "lucide-react";

export type CrudDialogVariant =
  | "create-confirm"
  | "update-confirm"
  | "delete-confirm"
  | "success";

export interface CrudDialogPreset {
  Icon: LucideIcon;
  iconRingClass: string;
  defaultConfirmLabel: string;
  defaultCancelLabel: string;
  confirmButtonClassName: string;
}

const presets: Record<CrudDialogVariant, CrudDialogPreset> = {
  "create-confirm": {
    Icon: CheckCircle2,
    iconRingClass: "from-green-400 to-green-500",
    defaultConfirmLabel: "Simpan",
    defaultCancelLabel: "Batal",
    confirmButtonClassName: "bg-[#1e4070] hover:bg-[#2a5294] text-white",
  },
  "update-confirm": {
    Icon: Edit2,
    iconRingClass: "from-blue-400 to-blue-500",
    defaultConfirmLabel: "Simpan",
    defaultCancelLabel: "Batal",
    confirmButtonClassName: "bg-[#1e4070] hover:bg-[#2a5294] text-white",
  },
  "delete-confirm": {
    Icon: AlertCircle,
    iconRingClass: "from-red-400 to-red-500",
    defaultConfirmLabel: "Hapus",
    defaultCancelLabel: "Batal",
    confirmButtonClassName: "bg-red-500 hover:bg-red-600 text-white",
  },
  success: {
    Icon: CheckCircle2,
    iconRingClass: "from-green-400 to-green-500",
    defaultConfirmLabel: "OK",
    defaultCancelLabel: "Batal",
    confirmButtonClassName: "bg-[#1e4070] hover:bg-[#2a5294] text-white",
  },
};

export function getCrudDialogPreset(
  variant: CrudDialogVariant,
): CrudDialogPreset {
  return presets[variant];
}
