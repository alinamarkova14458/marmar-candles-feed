# Saliek WordPress spraudni marmar-ielugumi no konstruktors.src.html: python3 build_plugin.py
import re, pathlib
here = pathlib.Path(__file__).parent
out = here / '../../wp-plugins/marmar-ielugumi/assets'
src = (here / 'konstruktors.src.html').read_text(encoding='utf8')
css = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
css = css.replace('/*FONTS*/', '')
css = re.sub(r':root\{([^}]*)\}', r'.mmi{\1}', css)
css = re.sub(r'\*\{box-sizing:border-box\}\n', '.mmi *{box-sizing:border-box}\n', css)
css = re.sub(r'body\{[^}]*\}\n', '', css)
css = css.replace('.mmi{max-width:1080px;margin:0 auto;padding:24px 16px 48px}', '.mmi{max-width:1080px;margin:0 auto;padding:0 0 24px;font-family:Figtree,system-ui,sans-serif;color:var(--ink);line-height:1.5}')
css += '.mmi .mmi-cands{margin:8px 0 0}.mmi .mmi-cands h2{text-align:center;margin-bottom:14px}.mmi .msg:empty{display:none}\n'
mk = re.search(r'(<div class="mmi" id="mmi">.*?)\n<script>', src, re.S).group(1)
mk = re.sub(r'\s*<h1>.*?</h1>', '', mk)
CAT = 'https://marmarcandles.com/lv/product-category/tortes-sveces/'
mk = mk.replace('https://marmarcandles.com/lv/?s=ciparu+sveces&post_type=product', CAT)
mk = mk.replace('<span><b>Svecītes tortei šai ballītei</b>Ciparu sveces un svecītes kūkai</span>', '<span><b>Svecītes tortei šai ballītei</b>Ciparu sveces un svecītes tortei no 1,90 €</span>')
assert mk.count(CAT) == 2
js = re.search(r'<script>\n(.*?)</script>', src, re.S).group(1)
# Fonti eksportam: ielādē woff2 no MarMar Design un iebūvē base64 (lai PNG ir ar fontiem).
js = js.replace('const FONTCSS=/*FONTCSS_JSON*/;', '''let FONTCSS='';const FB=(window.MMI&&MMI.fonts)||'';
const FONTS=FB?Promise.all([['Marcellus','400','marcellus-latin-ext','U+0100-02AF,U+1E00-1EFF'],['Marcellus','400','marcellus-latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122'],['Figtree','300 900','figtree-latin-ext','U+0100-02AF,U+1E00-1EFF'],['Figtree','300 900','figtree-latin','U+0000-00FF,U+2000-206F,U+20AC,U+2122']].map(([f,w,n,r])=>fetch(FB+n+'.woff2').then(x=>x.blob()).then(b=>new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(`@font-face{font-family:${f};font-weight:${w};src:url(${fr.result}) format("woff2");unicode-range:${r}}`);fr.readAsDataURL(b)})))).then(a=>{FONTCSS=a.join('')}).catch(()=>{}):Promise.resolve();''')
js = js.replace(" $('msg').textContent='';\n const tmp=", " $('msg').textContent='';\n await FONTS;\n const tmp=")
js = js.replace("$('msg').style.color='#2c6b3a';$('msg').textContent='Gatavs! Ielūgums ir lejupielādēts.';};",
                "$('msg').style.color='#2c6b3a';$('msg').textContent='Gatavs! Ielūgums ir lejupielādēts.';ga('download');};")
js = js.replace("try{await navigator.share({files:[new File([r.blob],r.name,{type:'image/png'})]})}catch(e){}",
                "try{await navigator.share({files:[new File([r.blob],r.name,{type:'image/png'})]});ga('share')}catch(e){}")
js = js.replace("const $=id=>document.getElementById(id);", "const $=id=>document.getElementById(id);\nif(!$('mmi'))return;\nconst ga=m=>{try{window.gtag&&gtag('event','invitation_download',{design:cur.id,method:m})}catch(e){}};")
for a in ("await FONTS;", "ga('download')", "ga('share')", "if(!$('mmi'))return;"):
    assert a in js, a
(out / 'ielugumi.css').write_text(css, encoding='utf8')
(out / 'ielugumi.js').write_text(js, encoding='utf8')
(out / 'markup.html').write_text(mk, encoding='utf8')
print('ok', len(css), len(js), len(mk))
