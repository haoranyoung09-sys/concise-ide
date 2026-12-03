import * as monaco from "monaco-editor";
import { loader } from "@monaco-editor/react";
import editorWorker from "monaco-editor/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/language/json/json.worker?worker";
import cssWorker from "monaco-editor/language/css/css.worker?worker";
import htmlWorker from "monaco-editor/language/html/html.worker?worker";
import tsWorker from "monaco-editor/language/typescript/ts.worker?worker";

self.MonacoEnvironment = {
  getWorker(_workerId: string, label: string) {
    if (label === "json") {
      return new jsonWorker();
    }
    if (label === "css" || label === "scss" || label === "less") {
      return new cssWorker();
    }
    if (label === "html" || label === "handlebars" || label === "razor") {
      return new htmlWorker();
    }
    if (label === "typescript" || label === "javascript") {
      return new tsWorker();
    }
    return new editorWorker();
  },
};

loader.config({ monaco });

// Minimalist matte dark palette (no neon)
monaco.editor.defineTheme("ide-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "comment", foreground: "6b7280", fontStyle: "italic" },
    { token: "keyword", foreground: "d4d4d8", fontStyle: "bold" },
    { token: "string", foreground: "a8b5a0" },
    { token: "number", foreground: "c7b8a1" },
    { token: "type", foreground: "b0bec5" },
    { token: "function", foreground: "e4e4e7" },
  ],
  colors: {
    "editor.background": "#121212",
    "editor.foreground": "#e4e4e7",
    "editor.lineHighlightBackground": "#1a1a1a",
    "editorLineNumber.foreground": "#525252",
    "editorLineNumber.activeForeground": "#a3a3a3",
    "editor.selectionBackground": "#ffffff22",
    "editorCursor.foreground": "#e4e4e7",
    "editorIndentGuide.background1": "#242424",
    "editorIndentGuide.activeBackground1": "#3a3a3a",
    "editorGhostText.foreground": "#71717a",
    "editorGhostText.border": "#00000000",
  },
});

// Minimalist crisp light palette (no neon)
monaco.editor.defineTheme("ide-light", {
  base: "vs",
  inherit: true,
  rules: [
    { token: "comment", foreground: "8e8e93", fontStyle: "italic" },
    { token: "keyword", foreground: "18181b", fontStyle: "bold" },
    { token: "string", foreground: "3f6246" },
    { token: "number", foreground: "7c5333" },
    { token: "type", foreground: "3f556b" },
    { token: "function", foreground: "27272a" },
  ],
  colors: {
    "editor.background": "#ffffff",
    "editor.foreground": "#18181b",
    "editor.lineHighlightBackground": "#f7f7f8",
    "editorLineNumber.foreground": "#b4b4bb",
    "editorLineNumber.activeForeground": "#52525b",
    "editor.selectionBackground": "#18181b1a",
    "editorCursor.foreground": "#18181b",
    "editorIndentGuide.background1": "#ececef",
    "editorIndentGuide.activeBackground1": "#d4d4d8",
    "editorGhostText.foreground": "#a1a1aa",
    "editorGhostText.border": "#00000000",
  },
});

export { monaco };
