import LoginResult from "./LoginResult";

export default function OAuthError({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  return (
    <LoginResult
      setVisible={setVisible}
      title="Echec de connexion !"
      subtitle="La connexion Google n'a pas abouti. Réessayez."
    />
  );
}
