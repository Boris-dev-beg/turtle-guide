import { ArrowRight } from "lucide-react";

export function ActionButton() {
  return (
    <span className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xs border border-brand-green px-3 text-base font-semibold text-brand-green transition-colors duration-300 group-hover:bg-brand-green group-hover:text-primary-foreground">
      Voir les détails
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
    </span>
  );
}
