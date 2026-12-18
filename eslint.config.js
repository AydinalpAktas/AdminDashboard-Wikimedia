import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// MVVM dependency rules (CLAUDE.md section 4), enforced by `npm run lint`.
// Each layer may depend only on its neighbour:  View -> ViewModel -> Model.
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
  // View talks only to the ViewModel, never to the Model.
  {
    files: ["src/view/**/*.{ts,tsx}"],
    rules: restrict(rule("View must not import from model/. Go through the ViewModel.", MODEL)),
  },
  // ViewModel: no React, no view/, and only *types* (interfaces) from model/, never concrete classes.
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
  // Model is the bottom layer and knows nothing above it.
  {
    files: ["src/model/**/*.ts"],
    rules: restrict(rule("Model must not import from viewmodel/, view/ or React.", [...VIEWMODEL, ...VIEW, REACT])),
  },
);
