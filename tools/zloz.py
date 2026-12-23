# Składa jeden plik HTML z części w src/. Kolejność plików js wg numerów w nazwach.
import glob,os
def zloz(repo):
    r=lambda p:open(os.path.join(repo,p),encoding='utf8').read()
    js=''.join(open(p,encoding='utf8').read() for p in sorted(glob.glob(os.path.join(repo,'src/js/*.js'))))
    return r('src/szablon.html').replace('/*STYLE*/\n',r('src/style.css'),1).replace('/*SKRYPT*/\n',js,1)
