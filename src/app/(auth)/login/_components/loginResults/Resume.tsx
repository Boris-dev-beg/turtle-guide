import LoginResult from "./LoginResult";

export default function Resume({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  return (
    <LoginResult
      setVisible={setVisible}
      title="Connexion déjà existante !"
      subtitle="Cette inscription existe déjà. Un nouveau lien de vérification vient d'être envoyé à votre adresse."
    />
  );
}
