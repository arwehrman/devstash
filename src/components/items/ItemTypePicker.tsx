import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import type { CreatableItemTypeName } from "@/lib/items";
import type { DashboardItemType } from "@/types/items";

interface ItemTypePickerProps {
  types: DashboardItemType[];
  value: CreatableItemTypeName;
  onChange: (value: CreatableItemTypeName) => void;
  disabled?: boolean;
}

// Radio group of item types, styled as icon tiles. Native radios keep arrow-key navigation.
export function ItemTypePicker({ types, value, onChange, disabled }: ItemTypePickerProps) {
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">Type</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {types.map((type) => (
          <label
            key={type.id}
            className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border p-2.5 text-xs transition-colors hover:bg-muted/50 has-checked:border-primary has-checked:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50"
          >
            <input
              type="radio"
              name="item-type"
              value={type.name}
              checked={value === type.name}
              onChange={() => onChange(type.name as CreatableItemTypeName)}
              className="sr-only"
            />
            <ItemTypeIcon icon={type.icon} color={type.color} className="size-4" />
            <span className="capitalize">{type.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
