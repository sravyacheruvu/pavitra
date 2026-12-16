#!/usr/bin/env bash
# Pavitra web/PWA build: export, make asset paths relative, inject PWA tags.
# Usage: bash scripts/web-build.sh
set -e
cd "$(dirname "$0")/.."
echo "→ expo export (web)"; rm -rf dist; npx expo export --platform web
cd dist
mv _expo expo
# rewrite bundler path _expo -> expo
grep -rl "_expo" . --include=*.html --include=*.js --include=*.css 2>/dev/null | while read -r f; do sed -i 's#/_expo/#/expo/#g; s#_expo/#expo/#g' "$f"; done
# make index + runtime asset refs document-relative (so it works at any base path)
sed -i 's#/expo/#./expo/#g; s#href="/favicon#href="./favicon#g; s#src="/expo#src="./expo#g' index.html
for f in $(ls expo/static/js/web/index-*.js) $(ls expo/static/css/*.css); do sed -i 's#"/assets/#"./assets/#g; s#'"'"'/assets/#'"'"'./assets/#g' "$f"; done
# inject PWA tags + service-worker registration (Node.js — works in any CI container)
node -e '
const fs = require("node:fs");
const p = "index.html";
let h = fs.readFileSync(p, "utf8");
const inject = `  <meta name="description" content="Pavitra — The Digital Veranda. Location-accurate daily panchangam, personalized sankalpam, guided festival poojas, and family Janma Tithi vault across 10 Indian scripts.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://pavitra.app">
  <meta property="og:title" content="Pavitra — The Digital Veranda">
  <meta property="og:description" content="Daily panchangam, personalized sankalpam, guided festival poojas, and family tithi vault across 10 Indian scripts. Launching for Makara Sankranthi.">
  <meta property="og:image" content="https://pavitra.app/icons/icon-512.png">
  <link rel="manifest" href="./manifest.webmanifest">
  <meta name="theme-color" content="#2D1E12">
  <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Pavitra">
  <script>if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(){});});}</script>
`;
h = h.replace(/<title>[^<]*<\/title>/, "<title>Pavitra — The Digital Veranda | Daily Panchangam, Sankalpam &amp; Guided Poojas</title>");
if (!h.includes("manifest.webmanifest")) {
  h = h.replace("</head>", inject + "</head>");
  fs.writeFileSync(p, h);
  console.log("  injected SEO, OG & PWA tags");
} else {
  console.log("  PWA tags already present");
}
'
echo "→ build done. PWA files in dist:"; ls manifest.webmanifest sw.js privacy.html support.html delete-account.html icons/ 2>/dev/null | sed 's#^#    #'
