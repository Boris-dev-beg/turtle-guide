export type AuthNoticeVariant = "success" | "error" | "info" | "warning";

export interface AuthNoticeConfig {
  variant: AuthNoticeVariant;
  title: string;
  description: string;
}

export interface AuthNoticeParams {
  signup?: string | null;
  oauth?: string | null;
  authError?: string | null;
  verified?: string | null;
}

/**
 * Transforme les paramètres de résultat d'authentification (query strings) en
 * configuration d'avis utilisateur.
 *
 * Ce mappage est partagé par toutes les pages d'authentification (connexion,
 * inscription, etc.) afin que, peu importe le formulaire, l'utilisateur reçoive
 * systématiquement le bon message avec la bonne sévérité.
 */
export function getAuthNoticeFromParams(
  params: AuthNoticeParams,
): AuthNoticeConfig | null {
  const { signup, oauth, authError, verified } = params;

  if (signup === "success") {
    return {
      variant: "info",
      title: "Compte créé",
      description:
        "Vérifiez votre email pour activer votre compte avant de vous connecter.",
    };
  }

  if (signup === "resume") {
    return {
      variant: "info",
      title: "Inscription déjà existante",
      description:
        "Cette inscription existe déjà. Un nouveau lien de vérification vient d'être envoyé à votre adresse.",
    };
  }

  if (oauth === "signup") {
    return {
      variant: "info",
      title: "Compte Google prêt",
      description: "Vérifiez votre email pour continuer.",
    };
  }

  if (oauth === "login") {
    return {
      variant: "success",
      title: "Connexion Google réussie",
      description: "Vous êtes connecté avec votre compte Google.",
    };
  }

  if (verified === "success") {
    return {
      variant: "success",
      title: "Email vérifié",
      description: "Votre email est vérifié. Vous pouvez vous connecter.",
    };
  }

  if (authError === "oauth") {
    return {
      variant: "error",
      title: "Connexion Google échouée",
      description: "La connexion avec Google n'a pas abouti. Réessayez.",
    };
  }

  return null;
}