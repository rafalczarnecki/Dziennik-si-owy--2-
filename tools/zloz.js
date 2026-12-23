// To samo co zloz.py, dla testów.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),r=p=>fs.readFileSync(path.join(R,p),'utf8');
module.exports=()=>{const js=fs.readdirSync(path.join(R,'src/js')).filter(f=>f.endsWith('.js')).sort().map(f=>r('src/js/'+f)).join('');
  return r('src/szablon.html').replace('/*STYLE*/\n',()=>r('src/style.css')).replace('/*SKRYPT*/\n',()=>js)};
