"use client";
import Link from "next/link";
import { EntryZone } from "../../../_components/shared/entry";
import Form_layout from "../layout/form_layout";
import { ArrowRight, ChevronLeft, Mail } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import {
  AccountVerificationSchema,
  AccountVerificationSchemaType,
} from "@/app/(auth)/forgotPassword/schema/forgotPassword.schema";
import { useAuth } from "@/hooks/useAuth";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForgotPasswordStore } from "../../_store/forgotPassword.store";
import { toast } from "sonner";
import AuthNotice from "@/components/auth/AuthNotice";
import type { AuthNoticeVariant } from "@/lib/auth/auth-notice";

export default function AccountVerification({
  OnClick,
}: {
  OnClick: () => void;
}) {
  // ! States
  const setEmail = useForgotPasswordStore((state) => state.setEmail);
  const [notice, setNotice] = useState<{
    variant: AuthNoticeVariant;
    title: string;
    description: string;
  } | null>(null);
  const form = useForm<AccountVerificationSchemaType>({
    resolver: zodResolver(AccountVerificationSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
    },
  });

  // ! Functions
  const { requestPasswordReset } = useAuth();

  const handleSubmit = async (data: AccountVerificationSchemaType) => {
    setNotice(null);
    toast.loading("Envoi de la demande de réinitialisation...", {
      id: "password-reset",
    });
    try {
      await requestPasswordReset.mutateAsync(data.email);

      setEmail(data.email);
      setNotice({
        variant: "success",
        title: "Lien envoyé",
        description:
          "Un code de réinitialisation vient d'être envoyé à votre adresse.",
      });
      toast.success(
        "Un code de réinitialisation vient d'être envoyé à votre adresse.",
        {
          id: "password-reset",
        },
      );
      OnClick();
    } catch (error) {
      setNotice({
        variant: "error",
        title: "Échec d'envoi",
        description:
          "Impossible d'envoyer le code. Vérifiez votre adresse et réessayez.",
      });
      toast.error(
        "Impossible d'envoyer le code. Vérifiez votre adresse et réessayez.",
        {
          id: "password-reset",
        },
      );
      console.error(error);
    }
  };

  // ! Render
  return (
    <Form_layout
      title="Vérification de votre compte"
      description="Entrez votre email ou votre numéro de téléphone pour recevoir un lien 
          de réinitialisation."
      icon={Mail}
    >
      {notice && <AuthNotice {...notice} onDismiss={() => setNotice(null)} />}
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <>
              <EntryZone
                placeholder="example@emai.com"
                label="Email"
                field={field}
                fieldState={fieldState}
                icon={Mail}
                type="email"
              />
              <button
                type="submit"
                disabled={
                  !field.value ||
                  fieldState.invalid ||
                  requestPasswordReset.isPending
                }
                className="btn btn-primary flex h-12 w-full items-center justify-center gap-2 disabled:cursor-not-allowed!"
              >
                {requestPasswordReset.isPending
                  ? "Envoie..."
                  : "Envoyer le lien de réinitialisation"}
                <ArrowRight className="size-5" />
              </button>
            </>
          )}
        />
        <Link
          href="/login"
          className="btn btn-outline flex h-12 w-full items-center justify-center gap-2"
        >
          <ChevronLeft />
          Retour à la connexion
        </Link>
      </form>
    </Form_layout>
  );
}
