import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import hooks from "eslint-plugin-react-hooks";

const base = { ecmaVersion: 2023, sourceType: "module" };

export default [
  { ignores: ["**/node_modules/**", "**/dist/**", "**/coverage/**", "backend/storage/**"] },
  js.configs.recommended,
  { rules: { "no-unused-vars": ["error", { argsIgnorePattern: "^_", ignoreRestSiblings: true }] } },
  {
    files: ["backend/**/*.js", "compartilhado/**/*.js", "eslint.config.js"],
    languageOptions: { ...base, globals: globals.node },
  },
  {
    files: ["frontend/**/*.{js,jsx}"],
    plugins: { react, "react-hooks": hooks },
    languageOptions: { ...base, parserOptions: { ecmaFeatures: { jsx: true } }, globals: globals.browser },
    settings: { react: { version: "detect" } },
    rules: {
      "react/jsx-uses-vars": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  { files: ["frontend/vite.config.js"], languageOptions: { ...base, globals: globals.node } },
];
