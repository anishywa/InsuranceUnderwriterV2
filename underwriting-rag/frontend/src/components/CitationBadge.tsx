import { Badge } from "@/components/ui/badge";

interface Props {
  label: string;
  onClick: () => void;
}

export function CitationBadge({ label, onClick }: Props) {
  return (
    <Badge
      variant="secondary"
      className="cursor-pointer mx-0.5 hover:bg-primary hover:text-primary-foreground transition-colors"
      onClick={onClick}
    >
      {label}
    </Badge>
  );
}
