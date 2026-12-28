"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { moderateFraudAlert } from "@/lib/admin-fraud-alerts";
import type { FraudAlertDecision } from "@/lib/schemas/fraud-alert-moderation.schema";

export function useModerateFraudAlert() {
  const router = useRouter();
  const moderation = useMutation({
    mutationFn: async ({ alertId, status }: { alertId: string; status: FraudAlertDecision }) => {
      const result = await moderateFraudAlert({ alertId, status });
      if (!result.success) throw new Error(result.message);
      return result.message;
    },
    onSuccess: () => router.refresh(),
  });

  return {
    moderate: moderation.mutateAsync,
    isModerating: moderation.isPending,
  };
}
