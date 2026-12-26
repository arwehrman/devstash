"use client";

import { createContext, useContext, useMemo, useState } from "react";

import type { EditorPreferences } from "@/lib/editor-preferences";

interface EditorPreferencesContextValue {
  preferences: EditorPreferences;
  // Only changes the state in this tab; the settings form saves to the database.
  setPreferences: (preferences: EditorPreferences) => void;
}

const EditorPreferencesContext = createContext<EditorPreferencesContextValue | null>(null);

interface EditorPreferencesProviderProps {
  initialPreferences: EditorPreferences;
  children: React.ReactNode;
}

export function EditorPreferencesProvider({
  initialPreferences,
  children,
}: EditorPreferencesProviderProps) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const value = useMemo(() => ({ preferences, setPreferences }), [preferences]);

  return <EditorPreferencesContext value={value}>{children}</EditorPreferencesContext>;
}

export function useEditorPreferences() {
  const context = useContext(EditorPreferencesContext);
  if (!context) {
    throw new Error("useEditorPreferences must be used inside EditorPreferencesProvider");
  }
  return context;
}
