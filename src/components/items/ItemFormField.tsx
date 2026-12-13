import { Label } from "@/components/ui/label";

interface ItemFormFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}

// Label, input and optional hint, shared by the item create and edit forms.
export function ItemFormField({ label, htmlFor, hint, children }: ItemFormFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
