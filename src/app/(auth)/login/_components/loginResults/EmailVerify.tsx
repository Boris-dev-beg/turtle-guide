import LoginResult from "./LoginResult";

export default function EmailVerify({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  return (
    <LoginResult
      setVisible={setVisible}
      title="Connexion reussie !"
      subtitle="Votre compte Google est prêt. Vérifiez votre email pour continuer."
    />
  );
}
