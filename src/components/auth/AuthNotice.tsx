"use client";

import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type AuthNoticeVariant = "success" | "error" | "info" | "warning";

interface AuthNoticeProps {
  /**
   * Type du résultat d'authentification.
   * Détermine automatiquement l'icône, la couleur de l'accent, le fond et le texte.
   */
  variant: AuthNoticeVariant;
  title: string;
  description: string;
  /** Callback appelé quand l'utilisateur ferme l'avis. */
  onDismiss?: () => void;
  className?: string;
  /**
   * Délai en ms avant masquage automatique.
   * Lorsqu'il est omis, l'avis reste visible jusqu'à ce que l'utilisateur le ferme.
   */
  duration?: number;
}

const VARIANT_ICONS: Record<AuthNoticeVariant, React.ElementType> = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const VARIANT_LABELS: Record<AuthNoticeVariant, string> = {
  success: "Succès",
  error: "Erreur",
  info: "Information",
  warning: "Attention",
};

/* Styles adaptés automatiquement selon la variante, aux tokens TurtleGuide. */
const VARIANT_CLASSES: Record<AuthNoticeVariant, string> = {
  success:
    "border-l-4 border-brand-green bg-brand-green-soft/40 dark:border-l-4 dark:border-primary dark:bg-primary/10 text-brand-ink dark:text-foreground",
  error:
    "border-l-4 border-brand-danger bg-brand-danger-bg/40 dark:border-l-4 dark:border-destructive dark:bg-destructive/10 text-brand-ink dark:text-foreground",
  info:
    "border-l-4 border-brand-info bg-brand-info-bg/40 dark:border-l-4 dark:border-primary dark:bg-primary/10 text-brand-ink dark:text-foreground",
  warning:
    "border-l-4 border-brand-yellow bg-brand-yellow-bg/40 dark:border-l-4 dark:border-primary dark:bg-primary/10 text-brand-ink dark:text-foreground",
};

/**
 * Avis d'authentification global.
 *
 * Composant unique et réutilisable par tous les formulaires d'authentification
 * (connexion, inscription, mot de passe oublié, ...). Il s'adapte automatiquement
 * au type de message à afficher (succès, erreur, information, attention) et reprend
 * la charte visuelle TurtleGuide (encre de marque, vert, danger, info, jaune).
 *
 * Il complète les toasts sonner : le toast donne le retour immédiat et éphémère,
 * cet avis informe durablement l'utilisateur de sa situation dans la page.
 */
export default function AuthNotice({
  variant,
  title,
  description,
  onDismiss,
  className,
  duration,
}: AuthNoticeProps) {
  const Icon = VARIANT_ICONS[variant];
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    onDismiss?.();
  }, [onDismiss]);

  useEffect(() => {
    if (duration) {
      timerRef.current = setTimeout(dismiss, duration);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [duration, dismiss]);

  const ariaLabel = VARIANT_LABELS[variant];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex w-full items-start gap-3 p-3 rounded-md border bg-card shadow-sm",
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      <div className="flex h-5 w-5 items-center justify-center shrink-0">
        <Icon className="size-4" aria-hidden="true" />
      </div>
      <div className="flex flex-col leading-6">
        <h3 className="font-semibold text-brand-ink dark:text-foreground">
          {title}
        </h3>
        <p className="text-sm text-brand-ink-muted dark:text-muted-foreground">
          {description}
        </p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="ml-auto shrink-0 rounded-sm p-1.5 text-brand-ink-muted hover:bg-muted hover:text-brand-ink transition-colors"
        aria-label={`Fermer l'avis ${ariaLabel}`}
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}