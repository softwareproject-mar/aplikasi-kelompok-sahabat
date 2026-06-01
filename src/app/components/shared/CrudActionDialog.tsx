"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { cn } from "../ui/utils";
import {
  getCrudDialogPreset,
  type CrudDialogVariant,
} from "./crudDialogPresets";

export type { CrudDialogVariant };

export interface CrudActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: CrudDialogVariant;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
}

export function CrudActionDialog({
  open,
  onOpenChange,
  variant,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  loading = false,
}: CrudActionDialogProps) {
  const preset = getCrudDialogPreset(variant);
  const Icon = preset.Icon;
  const isSuccess = variant === "success";
  const confirmText = confirmLabel ?? preset.defaultConfirmLabel;
  const cancelText = cancelLabel ?? preset.defaultCancelLabel;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-[calc(100vw-3rem)] sm:max-w-[340px] rounded-3xl">
        <AlertDialogHeader className="text-center sm:text-center items-center">
          <div className="flex justify-center mb-2">
            <div
              className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center shadow-lg bg-gradient-to-br",
                preset.iconRingClass,
              )}
            >
              <Icon size={32} className="text-white" strokeWidth={2.5} />
            </div>
          </div>
          <AlertDialogTitle className="text-xl text-[#1e4070] text-center">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-600 text-center">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {isSuccess ? (
          <AlertDialogFooter className="flex-row gap-2 sm:gap-2 sm:justify-center">
            <AlertDialogAction
              disabled={loading}
              onClick={() => void onConfirm?.()}
              className={cn("w-full rounded-xl", preset.confirmButtonClassName)}
            >
              {confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        ) : (
          <AlertDialogFooter className="flex-row gap-2 sm:gap-2">
            <AlertDialogCancel
              className="flex-1 rounded-xl border-gray-200 text-gray-700 hover:bg-gray-50 mt-0"
              onClick={() => onCancel?.()}
            >
              {cancelText}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={loading}
              onClick={() => void onConfirm?.()}
              className={cn(
                "flex-1 rounded-xl",
                preset.confirmButtonClassName,
                loading && "opacity-70",
              )}
            >
              {loading ? "Memproses..." : confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
