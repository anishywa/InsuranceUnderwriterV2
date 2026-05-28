import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import type { Citation } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  label: string;
  citation: Citation | null;
}

export function CitationPanel({ open, onClose, label, citation }: Props) {
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" className="w-[440px] sm:max-w-[440px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{label}</SheetTitle>
          {citation && (
            <SheetDescription>
              <span className="font-medium">{citation.doc}</span>
              {" · page "}{citation.page}
              {citation.section ? ` · §${citation.section}` : ""}
            </SheetDescription>
          )}
        </SheetHeader>
        {citation && (
          <div className="mt-4 space-y-3">
            <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
              {citation.text}
            </p>
          </div>
        )}
        {!citation && (
          <p className="mt-4 text-sm text-muted-foreground">No citation data available.</p>
        )}
      </SheetContent>
    </Sheet>
  );
}
