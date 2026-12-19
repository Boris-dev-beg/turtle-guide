import LoginResult from "./LoginResult";

export default function VerifySuccess({
  setVisible,
}: {
  setVisible: (val: boolean) => void;
}) {
  return (
    <LoginResult
      setVisible={setVisible}
      title="Email est vérifié !"
      subtitle="Votre email est vérifié. Vous pouvez vous connecter."
    />
  );
}
