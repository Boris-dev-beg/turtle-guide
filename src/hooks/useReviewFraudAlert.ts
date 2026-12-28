"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  updatePublishedFraudAlert,
  withdrawPublishedFraudAlert,
} from "@/lib/admin-fraud-alerts";
import type { FraudAlertReviewInput } from "@/lib/schemas/fraud-alert-review.schema";

export function useReviewFraudAlert() {
  const router = useRouter();
  const update = useMutation({
    mutationFn: async (input: FraudAlertReviewInput) => {
      const result = await updatePublishedFraudAlert(input);
      if (!result.success) throw new Error(result.message);
      return result.message;
    },
    onSuccess: () => router.refresh(),
  });
  const withdraw = useMutation({
    mutationFn: async (alertId: string) => {
      const result = await withdrawPublishedFraudAlert({ alertId });
      if (!result.success) throw new Error(result.message);
      return result.message;
    },
    onSuccess: () => router.refresh(),
  });

  return {
    updatePublished: update.mutateAsync,
    withdrawPublished: withdraw.mutateAsync,
    isReviewing: update.isPending || withdraw.isPending,
  };
}
