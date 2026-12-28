"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LockKeyhole, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { changeAdminUserStatus } from "@/lib/admin-users";

export default function UserAccountStatusControl({
  userId,
  userName,
  suspended,
}: {
  userId: string;
  userName: string;
  suspended: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  const submit = () => {
    startTransition(async () => {
      const result = await changeAdminUserStatus({
        userId,
        suspended: !suspended,
        reason: reason.trim(),
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setOpen(false);
      setReason("");
      router.refresh();
    });
  };

  return (
    <>
      <Button type="button" variant={suspended ? "outline" : "destructive"} size="sm" disabled={pending} onClick={() => setOpen(true)}>
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : suspended ? <RotateCcw className="size-4" aria-hidden="true" /> : <LockKeyhole className="size-4" aria-hidden="true" />}
        {pending ? "En cours…" : suspended ? "Réactiver" : "Suspendre"}
      </Button>
      <Dialog open={open} onOpenChange={(nextOpen) => { if (!pending) setOpen(nextOpen); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{suspended ? "Réactiver ce compte ?" : "Suspendre ce compte ?"}</DialogTitle>
            <DialogDescription>
              {suspended
                ? `${userName} pourra de nouveau se connecter à TurtleGuide.`
                : `${userName} sera déconnecté et ne pourra plus ouvrir de session.`}
            </DialogDescription>
          </DialogHeader>
          {!suspended && (
            <label className="grid gap-2 text-sm font-medium text-brand-ink">
              Motif de suspension
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                required
                rows={3}
                placeholder="Expliquez brièvement la raison…"
                className="w-full rounded-sm border border-input bg-background px-3 py-2 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>Annuler</Button>
            <Button type="button" variant={suspended ? "default" : "destructive"} disabled={pending || (!suspended && !reason.trim())} onClick={submit}>
              {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {pending ? "En cours…" : suspended ? "Réactiver le compte" : "Confirmer la suspension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
