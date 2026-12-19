"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import Success from "./loginResults/Success";
import Resume from "./loginResults/Resume";
import EmailVerify from "./loginResults/EmailVerify";
import OAuthSuccess from "./loginResults/OAuthSuccess";
import VerifySuccess from "./loginResults/VerifySuccess";
import OAuthError from "./loginResults/OAuthError";

export function AuthRedirectNotice() {
  const [visible, setVisible] = useState(false);

  if (visible) {
    return <AuthRedirection setVisible={setVisible} />;
  }

  return null;
}

export function AuthRedirection({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  const searchParams = useSearchParams();
  const [result, setResult] = useState("");

  useEffect(() => {
    const signup = searchParams.get("signup");
    const oauth = searchParams.get("oauth");
    const authError = searchParams.get("authError");
    const verified = searchParams.get("verified");

    const changeState = (val: string) => setResult(val);
    if (signup === "success") {
      toast.info("Vérifiez votre email pour activer votre compte.");
      changeState("success");
    } else if (signup === "resume") {
      toast.info(
        "Cette inscription existe déjà. Un nouveau lien de vérification vient d'être envoyé à votre adresse.",
      );
      changeState("resume");
    } else if (oauth === "signup") {
      toast.info(
        "Votre compte Google est prêt. Vérifiez votre email pour continuer.",
      );
      changeState("signup");
    } else if (oauth === "login") {
      toast.success("Connexion Google réussie.");
      changeState("login");
    } else if (verified === "success") {
      toast.success("Votre email est vérifié. Vous pouvez vous connecter.");
      changeState("verify success");
    } else if (authError === "oauth") {
      toast.error("La connexion Google n'a pas abouti. Réessayez.");
      changeState("error");
    }
  }, [searchParams]);

  if (result == "success") {
    return <Success setVisible={setVisible} />;
  } else if (result == "resume") {
    return <Resume setVisible={setVisible} />;
  } else if (result == "signup") {
    return <EmailVerify setVisible={setVisible} />;
  } else if (result == "login") {
    return <OAuthSuccess setVisible={setVisible} />;
  } else if (result == "verify success") {
    return <VerifySuccess setVisible={setVisible} />;
  } else if (result == "error") {
    return <OAuthError setVisible={setVisible} />;
  }
  return null;
}
