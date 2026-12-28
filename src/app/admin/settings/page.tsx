import ThemeToggle from "@/components/shared/ThemeToggle";

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <header>
        <p className="text-sm font-semibold text-primary">Administration</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
          Paramètres
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Ajustez l’apparence de TurtleGuide sur cet appareil.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-card-foreground">
              Thème de l’application
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Le choix clair ou sombre est mémorisé et s’applique à
              l’administration ainsi qu’à l’espace utilisateur.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </section>
    </div>
  );
}
