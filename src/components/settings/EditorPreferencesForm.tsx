"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateEditorPreferences } from "@/actions/editor-preferences";
import { useEditorPreferences } from "@/components/editor/EditorPreferencesContext";
import { PreferenceRow } from "@/components/settings/PreferenceRow";
import { PreferenceSelect } from "@/components/settings/PreferenceSelect";
import { Switch } from "@/components/ui/switch";
import { settleAction } from "@/lib/action-result";
import {
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  type EditorPreferences,
  type EditorTheme,
} from "@/lib/editor-preferences";

// Reused by every successful save, so quick changes update one toast instead of stacking them.
const SAVED_TOAST_ID = "editor-preferences";

const FONT_SIZE_OPTIONS = EDITOR_FONT_SIZES.map((value) => ({ value, label: `${value}px` }));
const TAB_SIZE_OPTIONS = EDITOR_TAB_SIZES.map((value) => ({ value, label: `${value} spaces` }));
const THEME_OPTIONS: { value: EditorTheme; label: string }[] = [
  { value: "vs-dark", label: "VS Dark" },
  { value: "monokai", label: "Monokai" },
  { value: "github-dark", label: "GitHub Dark" },
];

// Saves on every change; there's no save button.
export function EditorPreferencesForm() {
  const router = useRouter();
  const { preferences, setPreferences } = useEditorPreferences();
  const savedPreferences = useRef(preferences);
  const latestSave = useRef(0);

  async function handleChange(change: Partial<EditorPreferences>) {
    const saveId = ++latestSave.current;
    setPreferences({ ...preferences, ...change });

    const result = await settleAction(
      updateEditorPreferences(change),
      "Couldn't save your editor preferences."
    );
    if (result.data) savedPreferences.current = result.data;
    // Show what's stored once the last save is done. That undoes failed changes and picks up
    // settings changed in another tab.
    if (saveId === latestSave.current) setPreferences(savedPreferences.current);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Editor preferences saved", { id: SAVED_TOAST_ID });
    // Clears cached pages, so going back to one doesn't bring back the old preferences.
    router.refresh();
  }

  return (
    <div className="divide-y rounded-xl border bg-card">
      <PreferenceRow id="editor-font-size" label="Font size" description="Size of the code text.">
        <PreferenceSelect
          id="editor-font-size"
          value={preferences.fontSize}
          options={FONT_SIZE_OPTIONS}
          onChange={(fontSize) => handleChange({ fontSize })}
        />
      </PreferenceRow>
      <PreferenceRow
        id="editor-tab-size"
        label="Tab size"
        description="Width of a tab, and how far the Tab key indents."
      >
        <PreferenceSelect
          id="editor-tab-size"
          value={preferences.tabSize}
          options={TAB_SIZE_OPTIONS}
          onChange={(tabSize) => handleChange({ tabSize })}
        />
      </PreferenceRow>
      <PreferenceRow id="editor-theme" label="Theme" description="Colors of the code editor.">
        <PreferenceSelect
          id="editor-theme"
          value={preferences.theme}
          options={THEME_OPTIONS}
          onChange={(theme) => handleChange({ theme })}
        />
      </PreferenceRow>
      <PreferenceRow
        id="editor-word-wrap"
        label="Word wrap"
        description="Wrap long lines instead of scrolling sideways."
      >
        <Switch
          id="editor-word-wrap"
          aria-describedby="editor-word-wrap-description"
          checked={preferences.wordWrap}
          onCheckedChange={(wordWrap) => handleChange({ wordWrap })}
        />
      </PreferenceRow>
      <PreferenceRow
        id="editor-minimap"
        label="Minimap"
        description="Show a small overview of the code beside it."
      >
        <Switch
          id="editor-minimap"
          aria-describedby="editor-minimap-description"
          checked={preferences.minimap}
          onCheckedChange={(minimap) => handleChange({ minimap })}
        />
      </PreferenceRow>
    </div>
  );
}
