#!/bin/sh
# Builds the game from src/ into:
#   index.html, manifest.webmanifest, sw.js   the installable web app served by GitHub Pages (repo root)
#   artifact/index.html                       single-file copy for the Claude artifact (no manifest, no service worker; not committed)
cd "$(dirname "$0")"
python3 - <<'PY'
import base64, hashlib, os, urllib.parse, json
URL='https://rookie4693.github.io/puncak-nusantara/'
b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
fontD=b64('src/fonts/gabarito.woff2');fontB=b64('src/fonts/onest.woff2')
# city photos: separate files on Pages (cached by the service worker), data URIs inside the single-file artifact
import glob,shutil
imgs=sorted(glob.glob('src/img/*.webp'))
os.makedirs('img',exist_ok=True)
for f in imgs: shutil.copy(f,'img/'+os.path.basename(f))
name=lambda f:os.path.basename(f)[:-5]
imgFiles=json.dumps({name(f):'img/'+os.path.basename(f) for f in imgs})
imgData=json.dumps({name(f):'data:image/webp;base64,'+b64(f) for f in imgs})
# precached for offline: the default route and the question photos; other routes are cached when picked
pre=[f for f in imgs if name(f)[0] in 'cq']
t=open('src/page.html').read()
nusa=urllib.parse.quote(' '.join(open('src/nusa.svg').read().split()),safe=' =:/').replace(' ','%20')
js=open('src/app.js').read().replace('/*EXTRA*/',open('src/extra.js').read()+open('src/more.js').read()+open('src/music.js').read()+open('src/online.js').read())
t=t.replace('/*STYLE*/',open('src/style.css').read().replace('/*FONT_D*/',fontD).replace('/*FONT_B*/',fontB).replace('/*NUSA*/',nusa))
for k,f in (('BANK','bank'),('FFBANK','ffbank'),('SIKAP','sikap'),('CREDITS','credits'),('ROUTES','routes'),('SEASON','season'),('MIRING','miring')):
    t=t.replace('/*'+k+'*/',open('src/'+f+'.json').read())
t=t.replace('/*SCRIPT*/',js)
os.makedirs('artifact',exist_ok=True)
# folk-song recordings: files beside the page on the web; left out of the single-file artifact (too large to embed)
music=json.load(open('src/music.json')) if os.path.exists('src/music.json') else []
os.makedirs('music',exist_ok=True)
for m in music: shutil.copy('src/music/'+m['id']+'.m4a','music/'+m['id']+'.m4a')
for m in music: m['file']='music/'+m['id']+'.m4a'
duel=json.load(open('src/duel.json'))['url'] if os.path.exists('src/duel.json') else ''
open('artifact/index.html','w').write(t.replace('/*DUELURL*/""','""').replace('<!--PWA-->','').replace('/*IMGS*/',imgData).replace('/*MUSIC*/','[]'))
head=f'''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0A6E7A" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0B5F69" media="(prefers-color-scheme: dark)">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Puncak">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<meta property="og:title" content="Puncak Nusantara">
<meta property="og:description" content="Kuis 15 persinggahan dari Titik Nol Sabang sampai Puncak Jaya. Sejarah, budaya, nalar, dan latihan ujian.">
<meta property="og:image" content="{URL}icons/og.png">
<meta property="og:url" content="{URL}">
<meta property="og:type" content="website">'''
page=t.replace('/*DUELURL*/""',json.dumps(duel)).replace('<!--PWA-->',head).replace('/*IMGS*/',imgFiles).replace('/*MUSIC*/',json.dumps(music,ensure_ascii=False))
open('index.html','w').write(page)
json.dump({"name":"Puncak Nusantara","short_name":"Puncak","description":"Kuis Indonesia dari Sabang sampai Puncak Jaya.","lang":"id","start_url":"./","scope":"./","display":"standalone","orientation":"any","background_color":"#FFFFFF","theme_color":"#0A6E7A",
  "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icons/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},
  open('manifest.webmanifest','w'),ensure_ascii=False,indent=1)
ver=hashlib.sha1(page.encode()+b''.join(open(f,'rb').read() for f in imgs)).hexdigest()[:10]
open('sw.js','w').write(open('src/sw.js').read().replace('__VER__',ver).replace('"__IMGS__"',', '.join('"img/%s"'%os.path.basename(f) for f in pre)))
print('built',len(page)//1024,'KB')
PY
