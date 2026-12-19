import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

// Keep in sync with supportedLanguages in src/i18n.ts
const languages = ["en", "fr", "de", "it", "es", "pt"] as const;
type Lang = (typeof languages)[number];

const ogLocales: Record<Lang, string> = {
  en: "en_US",
  fr: "fr_FR",
  de: "de_DE",
  it: "it_IT",
  es: "es_ES",
  pt: "pt_PT",
};

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function loadSeo(lng: Lang): { title: string; description: string } {
  const common = JSON.parse(readFileSync(resolve(__dirname, `public/locales/${lng}/common.json`), "utf-8"));
  return { title: common.seo.homeTitle, description: common.seo.homeDescription };
}

function setMeta(html: string, attr: "name" | "property", key: string, value: string) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`localizedHtml: <meta ${attr}="${key}"> not found in index.html`);
  return html.replace(re, `$1${escapeAttr(value)}$2`);
}

// Rewrites the static head of index.html for one language. Link-preview crawlers
// (WhatsApp, Slack, iMessage, ...) do not execute JS, so the client-side <Seo>
// component is not enough: they only see what the server sends.
function localizeHtml(html: string, lng: Lang) {
  const { title, description } = loadSeo(lng);
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${lng}"`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`);
  html = setMeta(html, "name", "description", description);
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", description);
  html = setMeta(html, "property", "og:locale", ogLocales[lng]);
  html = html.replace(/(<meta\s+property="og:url"\s+content="[^"]*\/)en(")/, `$1${lng}$2`);
  return html;
}

function langFromUrl(url: string | undefined): Lang {
  const segment = url?.split(/[/?#]/)[1];
  return (languages as readonly string[]).includes(segment ?? "") ? (segment as Lang) : "en";
}

function localizedIndexHtml(): Plugin {
  let outDir = "build";
  return {
    name: "localized-index-html",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    // Dev server: localize according to the requested URL
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        return ctx.server ? localizeHtml(html, langFromUrl(ctx.originalUrl)) : html;
      },
    },
    // Build: emit build/<lng>/index.html, served by nginx for /<lng>/*
    closeBundle() {
      const html = readFileSync(resolve(outDir, "index.html"), "utf-8");
      for (const lng of languages) {
        mkdirSync(resolve(outDir, lng), { recursive: true });
        writeFileSync(resolve(outDir, lng, "index.html"), localizeHtml(html, lng));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), localizedIndexHtml()],
  build: {
    sourcemap: false,
    outDir: "build",
  },
});
