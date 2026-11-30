import { Button } from "@/components/ui/button";
import { Pencil, Plus, Trash2 } from "lucide-react";

export default function ButtonsAction({
  btnAdd,
  extraLabelAdd,
  onClickAdd,
  onClickEdit,
  onClickRemove,
}: {
  btnAdd?: boolean;
  extraLabelAdd?: string;
  onClickAdd?: () => void;
  onClickEdit: () => void;
  onClickRemove: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 pl-11 lg:pl-0">
      {btnAdd && onClickAdd && (
        <Button
          type="button"
          variant="outline"
          onClick={onClickAdd}
          className="min-h-9 gap-1.5"
        >
          <Plus aria-hidden="true" className="size-5" />
          Ajouter {extraLabelAdd}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        onClick={onClickEdit}
        className="min-h-9 gap-1.5 text-brand-green"
      >
        <Pencil aria-hidden="true" className="size-5" />
        Modifier
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onClickRemove}
        className="text-brand-ink-muted hover:bg-brand-danger-bg hover:text-brand-danger"
      >
        <Trash2 aria-hidden="true" className="size-5.5" />
      </Button>
    </div>
  );
}
