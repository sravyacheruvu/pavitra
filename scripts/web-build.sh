#!/usr/bin/env bash
# Pavitra web/PWA build: export, make asset paths relative, inject PWA tags.
# Usage: bash scripts/web-build.sh
set -e
cd "$(dirname "$0")/.."
echo "→ expo export (web)"; rm -rf dist; npx expo export --platform web >/dev/null 2>&1
cd dist
mv _expo expo
# rewrite bundler path _expo -> expo
grep -rl "_expo" . --include=*.html --include=*.js --include=*.css 2>/dev/null | while read -r f; do sed -i 's#/_expo/#/expo/#g; s#_expo/#expo/#g' "$f"; done
# make index + runtime asset refs document-relative (so it works at any base path)
sed -i 's#/expo/#./expo/#g; s#href="/favicon#href="./favicon#g; s#src="/expo#src="./expo#g' index.html
for f in $(ls expo/static/js/web/index-*.js) $(ls expo/static/css/*.css); do sed -i 's#"/assets/#"./assets/#g; s#'"'"'/assets/#'"'"'./assets/#g' "$f"; done
# inject PWA tags + service-worker registration
python3 - <<'PY'
p='index.html'; h=open(p).read()
inject='''  <link rel="manifest" href="./manifest.webmanifest">
  <meta name="theme-color" content="#3A2A20">
  <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Pavitra">
  <script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}</script>
'''
if 'manifest.webmanifest' not in h:
    h=h.replace('</head>', inject+'</head>',1)
    open(p,'w').write(h)
    print('  injected PWA tags')
else:
    print('  PWA tags already present')
PY
echo "→ build done. PWA files in dist:"; ls manifest.webmanifest sw.js icons/ 2>/dev/null | sed 's#^#    #'
