import { readdirSync } from "node:fs";

import js from "@eslint/js";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-config-prettier";
import jsdoc from "eslint-plugin-jsdoc";
import noUnsanitized from "eslint-plugin-no-unsanitized";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import regexp from "eslint-plugin-regexp";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";

/*
 * Every feature folder of either app, read from disk so a new feature is
 * fenced off from the others without editing this file.
 */
const featureNames = [
  ...new Set(
    ["travel-map", "travel-map-editor"].flatMap((app) =>
      readdirSync(`${import.meta.dirname}/apps/${app}/src/features`),
    ),
  ),
].sort();

const documentationSpacing = {
  rules: {
    "blank-line-before-jsdoc": {
      meta: {
        type: "layout",
        docs: {
          description: "Require a blank line before every JSDoc block.",
        },
        fixable: "whitespace",
        messages: {
          missingBlankLine: "Add a blank line before this JSDoc block.",
        },
        schema: [],
      },

      /**
       * Creates visitors that enforce the repository's JSDoc spacing.
       * @param {import("eslint").Rule.RuleContext} context - The ESLint rule context
       * @returns {import("eslint").Rule.RuleListener} The rule listeners
       */
      create(context) {
        const sourceCode = context.sourceCode;

        return {
          /**
           * Checks every JSDoc block once the complete program is available.
           * @returns {void}
           */
          "Program:exit"() {
            for (const comment of sourceCode.getAllComments()) {
              if (comment.type !== "Block" || !comment.value.startsWith("*")) {
                continue;
              }

              const previousToken = sourceCode.getTokenBefore(comment, {
                includeComments: true,
              });
              if (
                !previousToken ||
                ["{", "[", "("].includes(previousToken.value) ||
                comment.loc.start.line - previousToken.loc.end.line > 1
              ) {
                continue;
              }

              context.report({
                loc: comment.loc,
                messageId: "missingBlankLine",
                fix: (fixer) => fixer.insertTextBefore(comment, "\n"),
              });
            }
          },
        };
      },
    },
    "no-line-comments": {
      meta: {
        type: "suggestion",
        docs: {
          description:
            "Forbid human-authored line comments, which the repository writes as own-line block comments.",
        },
        messages: {
          lineComment:
            "Write rationale as an own-line block comment, not a // comment.",
        },
        schema: [],
      },

      /**
       * Creates visitors that reject prose written as line comments.
       * @param {import("eslint").Rule.RuleContext} context - The ESLint rule context
       * @returns {import("eslint").Rule.RuleListener} The rule listeners
       */
      create(context) {
        const sourceCode = context.sourceCode;
        /*
         * Syntax that only exists as a line comment: TypeScript and ESLint
         * directives, triple-slash references, and Prettier's ignore marker.
         */
        const directive =
          /^\s*(?:@ts-(?:expect-error|ignore|nocheck)|eslint-(?:disable|enable)|eslint\s|globals?\s|prettier-ignore|\/\s*<reference)/;

        return {
          /**
           * Checks every line comment once the complete program is available.
           * @returns {void}
           */
          "Program:exit"() {
            for (const comment of sourceCode.getAllComments()) {
              if (comment.type !== "Line" || directive.test(comment.value))
                continue;

              context.report({ loc: comment.loc, messageId: "lineComment" });
            }
          },
        };
      },
    },
  },
};

export default [
  { ignores: ["**/dist/**", "**/node_modules/**"] },
  js.configs.recommended,
  reactHooks.configs.flat.recommended,
  ...typescriptEslint.configs["flat/recommended"],
  prettier,
  {
    plugins: {
      jsdoc,
      documentation: documentationSpacing,
      react,
      regexp,
      nounsanitized: noUnsanitized,
      "simple-import-sort": simpleImportSort,
    },

    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },

      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },

    settings: {
      jsdoc: {
        mode: "typescript",
        structuredTags: {
          component: {
            required: [],
          },
        },
      },
      react: {
        version: "19.3",
      },
    },

    rules: {
      "regexp/no-super-linear-backtracking": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react/jsx-pascal-case": "error",
      "react/button-has-type": "error",
      "react/jsx-no-script-url": "error",
      "react/no-children-prop": "error",
      "react/no-danger": "error",
      "react/no-danger-with-children": "error",

      "react/no-unstable-nested-components": [
        "error",
        {
          allowAsProps: true,
        },
      ],

      "react/jsx-fragments": "error",

      "react/destructuring-assignment": [
        "error",
        "always",
        {
          destructureInSignature: "always",
        },
      ],

      "react/jsx-no-leaked-render": [
        "error",
        {
          validStrategies: ["ternary"],
        },
      ],

      "react/jsx-key": [
        "error",
        {
          checkFragmentShorthand: true,
          checkKeyMustBeforeSpread: true,
          warnOnDuplicates: true,
        },
      ],

      "react/jsx-no-useless-fragment": "warn",
      "react/jsx-curly-brace-presence": "warn",
      "react/no-typos": "warn",
      "react/display-name": "warn",
      "react/self-closing-comp": "warn",
      "react/jsx-sort-props": "warn",
      "react/react-in-jsx-scope": "off",

      "@typescript-eslint/no-unused-expressions": "off",
      "@typescript-eslint/no-floating-promises": "error",
      /*
       * React ignores what an event handler returns, and the async handlers
       * here catch their own failures.
       */
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/no-unnecessary-type-assertion": "error",

      "jsdoc/check-alignment": "error",
      "jsdoc/check-param-names": "error",
      "jsdoc/check-property-names": "error",
      "jsdoc/check-tag-names": [
        "error",
        {
          definedTags: ["component"],
          typed: false,
        },
      ],
      "jsdoc/check-types": "error",
      "jsdoc/empty-tags": "error",
      "jsdoc/multiline-blocks": [
        "error",
        {
          noFinalLineText: true,
          noSingleLineBlocks: false,
          noZeroLineText: true,
        },
      ],
      "jsdoc/match-description": [
        "error",
        {
          contexts: ["FunctionDeclaration[id.name=/^[A-Z]/]"],
          mainDescription: {
            match:
              "^(?![\\s\\S]*\\n\\s*\\n)[A-Z][A-Za-z0-9]* component(?:\\n|$)",
            message:
              "Component JSDoc must start with '<ComponentName> component' and contain no blank lines.",
          },
        },
      ],
      "jsdoc/no-blank-block-descriptions": "error",
      "jsdoc/no-blank-blocks": "error",
      "jsdoc/no-multi-asterisks": "error",
      "jsdoc/no-undefined-types": "error",
      "jsdoc/reject-any-type": "error",
      "jsdoc/require-description": ["error", { contexts: ["any"] }],
      "jsdoc/require-hyphen-before-param-description": [
        "error",
        "always",
        { tags: { property: "always", returns: "never" } },
      ],
      /*
       * Only what a module exports needs a JSDoc block, and a block needs no
       * tag the TypeScript signature already states. Private helpers explain
       * themselves through names, with a block comment only for a real "why".
       */
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          contexts: [
            "ClassDeclaration",
            "FunctionDeclaration",
            "MethodDefinition",
            "Property[method=true]",
            "TSInterfaceDeclaration",
            "TSTypeAliasDeclaration",
            "TSEnumDeclaration",
          ],
          require: {
            ArrowFunctionExpression: false,
            ClassDeclaration: false,
            ClassExpression: false,
            FunctionDeclaration: false,
            FunctionExpression: false,
            MethodDefinition: false,
          },
        },
      ],
      "jsdoc/require-param": "off",
      "jsdoc/require-param-name": "error",
      "jsdoc/require-param-type": "off",
      "jsdoc/require-property": "off",
      "jsdoc/require-property-description": "error",
      "jsdoc/require-property-name": "error",
      "jsdoc/require-property-type": "off",
      "jsdoc/require-returns": "off",
      "jsdoc/require-returns-check": "error",
      "jsdoc/require-returns-description": "error",
      "jsdoc/require-returns-type": "off",
      "jsdoc/tag-lines": [
        "error",
        "never",
        {
          endLines: 0,
          startLines: 0,
        },
      ],
      "jsdoc/valid-types": "error",
      "no-inline-comments": "error",

      "documentation/blank-line-before-jsdoc": "error",
      "documentation/no-line-comments": "error",

      "nounsanitized/method": "error",
      "nounsanitized/property": "error",

      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/components/*", "@/hooks/*", "@/utils/*"],
              message: "Import from the owning app, feature, or shared module.",
            },
          ],
        },
      ],

      "simple-import-sort/imports": "warn",
      "simple-import-sort/exports": "warn",
    },
  },
  {
    files: ["apps/*/src/shared/**/*.ts", "apps/*/src/shared/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/app/*",
                "@/components/*",
                "@/features/*",
                "@/hooks/*",
                "@/utils/*",
              ],
              message:
                "Shared modules cannot depend on app or feature internals.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/*/src/features/**/*.ts", "apps/*/src/features/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/app/*",
                "@/components/*",
                "@/features/*",
                "@/hooks/*",
                "@/utils/*",
              ],
              message:
                "Features use relative imports internally and cannot depend on app or other feature internals.",
            },
            {
              regex: `^(?:\\.\\./)+(?:${featureNames.join("|")})/`,
              message:
                "Features cannot import another feature's private modules.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/*/src/data/**/*.ts", "apps/*/src/data/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/app/*", "@/features/*", "@/shared/*"],
              message:
                "The data boundary may only depend on static data and core.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/ui/src/**/*.ts", "packages/ui/src/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "@app/*", "**/apps/**"],
              message:
                "The shared UI package cannot depend on either application.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/core/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "@app/*", "**/apps/**"],
              message:
                "The shared domain package cannot depend on either application.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["apps/*/vite/**/*.ts"],
    rules: {
      /*
       * Connect ignores what a middleware returns; each handler answers its
       * own failures through sendError.
       */
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { arguments: false, attributes: false } },
      ],
    },
  },
  {
    /* Scripts and hooks outside any tsconfig are linted without types. */
    files: ["**/*.mjs", "**/scripts/**", "**/.claude/**", "**/.cursor/**"],
    ...typescriptEslint.configs["flat/disable-type-checked"],
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx"],
    rules: {
      /*
       * A test's name states the behaviour it pins down; repeating that as a
       * JSDoc block above every case adds nothing a reader can use.
       */
      "jsdoc/require-jsdoc": "off",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[object.name=/^(it|test|describe)$/][property.name=/^(only|skip)$/]",
          message:
            "Commit runnable tests; focused and skipped suites hide regressions.",
        },
      ],
    },
  },
];
