"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Actualise la page pendant qu'un paiement attend sa confirmation prestataire. */
export function PurchasedDocumentsRefresh({ pending }: { pending: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!pending) return;

    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      router.refresh();
      if (attempts >= 12) window.clearInterval(interval);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [pending, router]);

  return null;
}
