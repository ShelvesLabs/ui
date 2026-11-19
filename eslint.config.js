import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

// Only the React Compiler rules; Biome does the rest.
const {
  "react-hooks/rules-of-hooks": _r,
  "react-hooks/exhaustive-deps": _e,
  ...compilerRules
} = reactHooks.configs.recommended.rules;

export default [
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } },
    },
    plugins: { "react-hooks": reactHooks },
    rules: compilerRules,
  },
];
