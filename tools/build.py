# Buduje index.html i sw.js w repozytorium z części w src/
import re,os,hashlib,base64
from zloz import zloz
repo=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
s=zloz(repo)
ver=re.search(r"const VER='([^']+)'",s).group(1)
s=s.replace('<title>Dziennik siłowy 2</title>','<title>Dziennik siłowy 2</title>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">',1)
tail='\ninstallAll();\nmigrate();\nrender();\n</script>'
assert s.count(tail)==1
s=s.replace(tail,"\ninstallAll();\nmigrate();\nrender();\nif('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').then(r=>{window.__swr=r;r.update().catch(()=>{})}).catch(()=>{});\n  let hadCtl=!!navigator.serviceWorker.controller,rl=false;\n  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadCtl||rl)return;rl=true;save();if(typeof rt!=='undefined'&&rt&&!rt.done)return toast('Pobrano nową wersję. Zamknij i otwórz aplikację po rozgrzewce.');if(Object.values(S.starts||{}).some(t=>Date.now()-t<5*3600e3)){window.__upd=true;return toast('Pobrano nową wersję. Wczyta się po zapisaniu treningu.')}location.reload()});\n  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&window.__swr)window.__swr.update().catch(()=>{})})}\ntry{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}\n</script>")
# Zasady bezpieczeństwa strony. Wykona się tylko skrypt aplikacji (rozpoznany po skrócie SHA-256) i pliki z tego samego adresu, więc kod wstrzyknięty w treść strony nie ruszy.
# Połączenia: własny adres i API GitHuba (potrzebne do kopii). To drugie nie chroni samo z siebie, bo przez GitHuba też można wysłać dane.
js=re.findall(r'<script>(.*?)</script>',s,re.S);assert len(js)==1
sha=base64.b64encode(hashlib.sha256(js[0].encode('utf8')).digest()).decode()
CSP="default-src 'self'; script-src 'self' 'sha256-"+sha+"' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob: https://api.github.com; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'"
assert s.count('<meta charset="utf-8">')==1
s=s.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+CSP+'">',1)
open(repo+'/index.html','w',encoding='utf8',newline='\n').write(s)
w=open(repo+'/sw.js').read()
w=re.sub(r"const C='dziennik2-app-[^']+';",f"const C='dziennik2-app-{ver}';",w)
open(repo+'/sw.js','w').write(w)
print('built',ver)
