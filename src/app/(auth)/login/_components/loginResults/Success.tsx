import LoginResult from "./LoginResult";

export default function Success({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  return (
    <LoginResult
      setVisible={setVisible}
      title="Connexion réussie !"
      subtitle="Vérifiez votre email pour activer votre compte."
    />
  );
}
