import base64, io, json, sys, html
from PIL import Image, ImageOps

S = '/tmp/claude-0/s/921979434065/scratchpad/'

def img(path, size, q=70, center=(.5, .5), fit=True):
    im = Image.open(path).convert('RGB')
    im = ImageOps.fit(im, size, centering=center) if fit else (im.thumbnail(size) or im)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

def logo(path):
    im = Image.open(path).convert('RGBA'); im.thumbnail((180, 180))
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

e = html.escape

def build(c):
    d = S + 'dl-' + c['key'] + '/'
    hero = img(d + c['hero'], (840, 1000), 68, c.get('hero_center', (.5, .5)))
    lg = f'<img class="lg" src="{logo(d + c["logo"])}" alt="{e(c["name"])}">' if c.get('logo') else f'<span class="wm">{e(c["name"])}</span>'
    prods = ''
    for p in c['products']:
        src = img(d + p['img'], (520, 520), 70, p.get('center', (.5, .5)))
        price = f'<div class="pr">{e(p["price"])}</div>' if p.get('price') else '<div class="pr na">cenu pievienosiet jūs</div>'
        desc = f'<p class="ds">{e(p["desc"])}</p>' if p.get('desc') else ''
        prods += f'<div class="card"><img src="{src}" alt="{e(p["name"])}"><h3>{e(p["name"])}</h3>{desc}{price}<button class="add">Pievienot grozam</button></div>'
    P = c['pdp']
    pimg = img(d + P['img'], (640, 640), 72, P.get('center', (.5, .5)))
    field = f'<label for="pers">{e(P["field"])}</label><input id="pers" maxlength="30" placeholder="{e(P["ph"])}"><div class="hint">{e(P["hint"])}</div>' if P.get('field') else ''
    chips = ''.join(f'<span>{e(x)}</span>' for x in c['chips'])
    ship = ''.join(f'<span>{e(x)}</span>' for x in c['ship'])
    trust = ''.join(f'<div><b>{e(a)}</b><span>{e(b)}</span></div>' for a, b in c['trust'])
    about_img = img(d + c['about_img'], (640, 640), 70, c.get('about_center', (.5, .5)))
    about = ''.join(f'<p>{e(x)}</p>' for x in c['about'])
    k = c['col']
    t = open(S + 'mk/tpl.html').read()
    rep = {
        'TITLE': e(c['name']) + ' paraugs', 'FONTS': c['fonts'], 'HF': c['hf'], 'HW': c['hw'],
        'BG': k['bg'], 'INK': k['ink'], 'MUT': k['mut'], 'MAIN': k['main'], 'ACC': k['acc'], 'SOFT': k['soft'], 'LINE': k['line'], 'TRUSTSUB': k['trustsub'],
        'NAME': e(c['name']), 'LOGO': lg, 'H1': e(c['h1']), 'LEAD': e(c['lead']), 'CHIPS': chips, 'HERO': hero, 'HEROALT': e(c['hero_alt']),
        'TRUST': trust, 'PTITLE': e(c['ptitle']), 'PRODUCTS': prods, 'COLS': str(min(len(c['products']), 5)),
        'PIMG': pimg, 'PCRUMB': e(P['crumb']), 'PNAME': e(P['name']), 'PPRICE': e(P['price']), 'PDESC': e(P['desc']), 'FIELD': field, 'SHIP': ship,
        'ABOUTIMG': about_img, 'ABOUT': about, 'IG': e(c['ig']), 'FOOT': e(c['foot']), 'ABOUTH': e(c.get('abouth','Par mani')), 'PERSLINK': e(c.get('perslink', 'Personalizācija')),
    }
    for a, b in rep.items():
        t = t.replace('%%' + a + '%%', b)
    assert '%%' not in t
    out = S + 'mk/' + c['key'] + '.html'
    open(out, 'w').write(t)
    print(out, len(t) // 1024, 'KB')

for c in json.load(open(S + 'mk/configs.json')):
    build(c)
