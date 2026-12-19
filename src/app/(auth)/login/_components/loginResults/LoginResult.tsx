export default function LoginResult({
  setVisible,
  title,
  subtitle,
  className,
}: {
  setVisible: (val: boolean) => void;
  title: string;
  subtitle: string;
  className?: string;
}) {
  return (
    <div className="absolute w-full h-full inset-0 flex items-center justify-center">
      <button
        className="w-full h-full bg-brand-ink-muted/20"
        onClick={() => setVisible(false)}
      />
      <div className={`turtle-card flex-col p-2 ${className}`}>
        <h2 className="text-xl font-semibold text-brand-ink">{title}</h2>
        <p className="text-brand-ink">{subtitle}</p>

        <div className="flex gap-2 items-center justify-center p-1">
          <button
            className="btn bg-secondary"
            onClick={() => setVisible(false)}
          >
            Fermer
          </button>
          <button className="btn bg-secondary">Fermer</button>
        </div>
      </div>
    </div>
  );
}
