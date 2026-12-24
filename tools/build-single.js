// Menggabungkan index.html + css + data JSON + js menjadi satu file dist/pulmonology-single.html
// Pakai: node tools/build-single.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(root,f),'utf8');
const man=JSON.parse(rd('data/manifest.json'));
const data={}; man.files.forEach(f=>data[f]=JSON.parse(rd('data/'+f+'.json')));
const safe=s=>s.replace(/<\/script/gi,'<\\/script');
let html=rd('index.html');
html=html.replace('<link rel="stylesheet" href="css/app.css">',()=>'<style>\n'+rd('css/app.css')+'</style>');
html=html.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n/g,'');
html=html.replace('<script src="js/boot.js"></script>',()=>'<script>window.PFD_DATA='+safe(JSON.stringify(data))+';</script>\n<script>\n'+safe(rd('js/app.js'))+'</script>');
fs.mkdirSync(path.join(root,'dist'),{recursive:true});
fs.writeFileSync(path.join(root,'dist/pulmonology-single.html'),html);
console.log('Selesai: dist/pulmonology-single.html ('+Math.round(html.length/1024)+' KB)');
