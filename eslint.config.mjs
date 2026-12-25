import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import jsdoc from "eslint-plugin-jsdoc";
import globals from "globals";

export default defineConfig(
  globalIgnores(["dist/**"]),
  js.configs.recommended,
  {
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-var": "error",
      "prefer-const": "warn",
      eqeqeq: ["error", "smart"],
      curly: ["error", "all"],
    },
  },
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: globals.browser },
    plugins: { jsdoc },
    settings: { jsdoc: { mode: "typescript" } },
    rules: {
      "jsdoc/check-param-names": ["error", { checkDestructured: false }],
      "jsdoc/require-param": [
        "error",
        { checkDestructured: false, enableFixer: false },
      ],
      "jsdoc/multiline-blocks": [
        "error",
        {
          noSingleLineBlocks: true,
          singleLineTags: ["extends", "import", "template", "type", "typedef"],
        },
      ],
    },
  },
  {
    files: ["eslint.config.mjs", "internal/**/*.mjs", "tests/**/*.js"],
    languageOptions: { globals: globals.node },
  },
);
