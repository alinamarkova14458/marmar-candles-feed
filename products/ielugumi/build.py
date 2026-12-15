# Saliek vienu failu konstruktors.html ar iebūvētiem fontiem: python3 build.py
import base64, json, pathlib
here = pathlib.Path(__file__).parent
fonts = here / '../../wp-plugins/marmar-design/assets/fonts'
LAT = 'U+0000-00FF,U+2000-206F,U+20AC,U+2122'
EXT = 'U+0100-02AF,U+1E00-1EFF'
css = ''
for fam, stem, wt in (('Marcellus', 'marcellus', '400'), ('Figtree', 'figtree', '300 900')):
    for sub, rng in (('latin-ext', EXT), ('latin', LAT)):
        b = base64.b64encode((fonts / f'{stem}-{sub}.woff2').read_bytes()).decode()
        css += f'@font-face{{font-family:{fam};font-weight:{wt};src:url(data:font/woff2;base64,{b}) format("woff2");unicode-range:{rng}}}'
src = (here / 'konstruktors.src.html').read_text(encoding='utf8')
out = src.replace('/*FONTS*/', css).replace('/*FONTCSS_JSON*/', json.dumps(css))
(here / 'konstruktors.html').write_text(out, encoding='utf8')
print(len(out) // 1024, 'KB')
