import { Label } from "@/components/ui/label";

interface PreferenceRowProps {
  // The control's id. The description gets `${id}-description`.
  id: string;
  label: string;
  description: string;
  children: React.ReactNode;
}

export function PreferenceRow({ id, label, description, children }: PreferenceRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 p-4">
      <div>
        <Label htmlFor={id} className="text-base leading-normal">
          {label}
        </Label>
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}
