import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // domain은 바깥 계층과 프레임워크를 모른다
  {
    files: ["src/features/*/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["@supabase/*", "next", "next/*", "react", "react-dom", "**/data/*", "@/app/*", "@/components/*", "@/lib/supabase/*", "@/lib/member", "@/lib/auth"],
          message: "domain은 Supabase·Next·React·data에 의존하지 않아요.",
        }],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
