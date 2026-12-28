import Link from "next/link";
import LoginForm from "./_components/form";
import SocialNetwork from "./_components/SocialNetwork";
import AuthNotice from "@/components/auth/AuthNotice";
import { AuthNoticeToast } from "@/components/auth/AuthNoticeToast";
import { getAuthNoticeFromParams } from "@/lib/auth/auth-notice";
import { getSafeCallbackUrl } from "@/lib/auth/callback-url";

/** Valide la destination de retour avant de la transmettre aux composants client du formulaire. */
export default async function page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const rawCallback = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;
  const callbackUrl = rawCallback ? getSafeCallbackUrl(rawCallback) : undefined;

  const asString = (value: string | string[] | undefined): string | undefined =>
    Array.isArray(value) ? value[0] : value;

  /* Avis global d'authentification : même composant, message adapté au résultat (query params). */
  const authNotice = getAuthNoticeFromParams({
    signup: asString(params.signup),
    oauth: asString(params.oauth),
    authError: asString(params.authError),
    verified: asString(params.verified),
  });

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col gap-4 rounded-sm border border-border bg-card p-5 sm:p-8">
      {authNotice && (
        <>
          <AuthNoticeToast
            variant={authNotice.variant}
            title={authNotice.title}
            description={authNotice.description}
          />
          <AuthNotice {...authNotice} />
        </>
      )}
      {/* Header */}
      <div className="space-y-2">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl text-center">
            Connexion
          </h1>

          <p className="mt-1 text-[17px] leading-6 text-muted-foreground">
            Connectez-vous pour accéder à votre espace personnel.
          </p>
        </div>
      </div>

      <LoginForm callbackUrl={callbackUrl ?? "/"} />

      <div className="flex items-center gap-3">
        <span className="h-0.5 flex-1 bg-border" />
        <span className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
          ou
        </span>
        <span className="h-0.5 flex-1 bg-border" />
      </div>

      {/* Login with social network */}
      <SocialNetwork callbackUrl={callbackUrl} />

      <p className="text-center text-muted-foreground">
        Vous n&apos;avez pas encore de compte ?{" "}
        <Link
          href={callbackUrl ? `/signup?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/signup"}
          className="font-semibold text-primary hover:underline"
        >
          Creer un compte
        </Link>
      </p>
    </div>
  );
}
