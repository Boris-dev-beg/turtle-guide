"use client";

import { useEffect } from "react";
import { toast } from "sonner";

interface AuthNoticeToastProps {
  variant: "success" | "error" | "info" | "warning";
  title: string;
  description: string;
}

/**
 * Déclenche le toast sonner correspondant à l'avis d'authentification affiché.
 *
 * S'utilise toujours en pair avec <AuthNotice> : le toast avertit immédiatement,
 * l'avis persiste dans la page pour rappeler la situation à l'utilisateur.
 */
export function AuthNoticeToast({
  variant,
  title,
  description,
}: AuthNoticeToastProps) {
  useEffect(() => {
    switch (variant) {
      case "success":
        toast.success(title, { description });
        break;
      case "error":
        toast.error(title, { description });
        break;
      case "warning":
        toast.warning(title, { description });
        break;
      default:
        toast.info(title, { description });
        break;
    }
  }, [variant, title, description]);

  return null;
}