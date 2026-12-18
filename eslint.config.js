import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// MVVM layer import rules
const MODEL = ["**/model", "**/model/**"];
const VIEWMODEL = ["**/viewmodel", "**/viewmodel/**"];
const VIEW = ["**/view", "**/view/**"];
const REACT = ["react", "react-dom", "react-dom/*", "mobx-react-lite", "recharts"];

const rule = (message, groups, allowTypeImports = false) => ({
  group: groups.flat(),
  message,
  allowTypeImports,
});

const restrict = (...patterns) => ({
  "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
});

export default tseslint.config(
  { ignores: ["dist", "node_modules", "coverage"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  // View: no model imports
  {
    files: ["src/view/**/*.{ts,tsx}"],
    rules: restrict(rule("View must not import from model/. Go through the ViewModel.", MODEL)),
  },
  // ViewModel: only model types
  {
    files: ["src/viewmodel/**/*.ts"],
    rules: restrict(
      rule("ViewModel must not import React or view/.", [...VIEW, REACT]),
      rule(
        "ViewModel may use only `import type` from model/ (e.g. the DataSource interface), never a concrete class.",
        MODEL,
        true,
      ),
    ),
  },
  // Model: no upper layers
  {
    files: ["src/model/**/*.ts"],
    rules: restrict(rule("Model must not import from viewmodel/, view/ or React.", [...VIEWMODEL, ...VIEW, REACT])),
  },
);
