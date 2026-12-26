import { Layers } from "lucide-react";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 to-violet-600 text-white">
        <Layers className="size-4" aria-hidden />
      </span>
      <span className="text-lg font-semibold">DevStash</span>
    </span>
  );
}
