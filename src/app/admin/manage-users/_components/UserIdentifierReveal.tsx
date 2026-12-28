"use client";

import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { revealAdminUserIdentifier } from "@/lib/admin-users";

/** Révèle un identifiant uniquement après confirmation de son écriture au journal admin. */
export default function UserIdentifierReveal({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [identifier, setIdentifier] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const reveal = async () => {
    if (pending) return;
    if (identifier) {
      setIdentifier(null);
      return;
    }
    setPending(true);
    try {
      const result = await revealAdminUserIdentifier({ userId });
      if (result.success) {
        setIdentifier(result.identifier);
        toast.success("Consultation enregistrée dans le journal d’audit.");
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("La consultation n'a pas pu être enregistrée. Réessayez.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-w-36 items-center gap-2">
      <code className="max-w-44 truncate rounded-sm bg-muted px-2 py-1 text-xs text-brand-ink">
        {identifier ?? "••••••••••••"}
      </code>
      <button
        type="button"
        onClick={() => void reveal()}
        disabled={pending}
        aria-label={identifier ? `Masquer l’identifiant de ${userName}` : `Voir l’identifiant de ${userName}`}
        title={identifier ? "Masquer l’identifiant" : "Voir l’identifiant (consultation journalisée)"}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm border border-border text-brand-ink-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : identifier ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {pending ? "Enregistrement de la consultation." : identifier ? "Identifiant révélé et consultation enregistrée." : ""}
      </span>
    </div>
  );
}
