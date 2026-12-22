import { readFileSync } from "node:fs";

import type { HtmlTagDescriptor, Plugin } from "vite";

/**
 * Reads the site's policy out of the Nginx headers file, so the static build
 * and the Docker image cannot drift apart. `frame-ancestors` is dropped: a
 * browser ignores it, with a warning, anywhere but in a header.
 * @param {string} headers - The Nginx `add_header` lines
 * @returns {string} The policy for a `<meta>` tag
 */
export function metaPolicy(headers: string): string {
  const policy = /Content-Security-Policy "([^"]+)"/.exec(headers)?.[1];
  if (!policy) throw new Error("No Content-Security-Policy header found.");
  return policy
    .split(";")
    .map((directive) => directive.trim())
    .filter(
      (directive) => directive && !directive.startsWith("frame-ancestors"),
    )
    .join("; ");
}

/**
 * Puts the content security policy into the built page, for hosts such as
 * GitHub Pages that cannot send headers. The dev server is left alone, since
 * its hot reload needs inline scripts.
 * @param {string} headersPath - The Nginx headers file
 * @returns {Plugin} Build-only Vite plugin
 */
export function contentSecurityPolicy(headersPath: string): Plugin {
  return {
    name: "content-security-policy",
    apply: "build",

    /**
     * Adds the policy before anything it governs.
     * @returns {HtmlTagDescriptor[]} The meta tag
     */
    transformIndexHtml(): HtmlTagDescriptor[] {
      return [
        {
          attrs: {
            content: metaPolicy(readFileSync(headersPath, "utf8")),
            "http-equiv": "Content-Security-Policy",
          },
          injectTo: "head-prepend",
          tag: "meta",
        },
      ];
    },
  };
}
