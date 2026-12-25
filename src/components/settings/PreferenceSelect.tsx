"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PreferenceSelectProps<T extends string | number> {
  id: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function PreferenceSelect<T extends string | number>({
  id,
  value,
  options,
  onChange,
}: PreferenceSelectProps<T>) {
  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next !== null && next !== value) onChange(next);
      }}
    >
      <SelectTrigger id={id} aria-describedby={`${id}-description`} className="w-36 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
