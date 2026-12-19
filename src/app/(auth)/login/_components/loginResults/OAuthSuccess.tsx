import LoginResult from "./LoginResult";

export default function OAuthSuccess({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  return (
    <LoginResult
      setVisible={setVisible}
      title="Connexion réussie !"
      subtitle="Connexion avec Google réussie."
    />
  );
}
