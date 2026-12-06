#!/usr/bin/env python3
"""Migración única: parte las 48 páginas HTML de site/ en
   - src/_includes/base.njk  (plantilla común: cabecera, menú, pie, scripts)
   - src/_includes/hero-home.html  (slider de la portada)
   - src/<ruta>/index.html  (solo el contenido propio de cada página + datos de cabecera)
Uso: python3 -I scripts/to_eleventy.py site src
"""
import glob, os, re, sys, json

site, src = sys.argv[1], sys.argv[2]
pages = sorted(f for f in glob.glob(site + '/**/index.html', recursive=True) if 'wp-content' not in f)

MENU_RE = re.compile(r'<li id="menu-item-(\d+)" class="menu-item menu-item-type-post_type menu-item-object-page( current-menu-item page_item page-item-(\d+) current_page_item)? menu-item-\d+">')
HERO_START = '<div id="toggle-cover-pro"></div><!-- black screen covering on sidebar extend -->\n'
HERO_END = '\n<div class="clearfix"></div>\t\n\n\t\t\n\t\n<div id="main">'
CONTENT_OPEN = '<div class="content-page-pro">\n'
WIDGET = '\t<div id="pyre_homepage_media-widget-product-feat-1"'
COMMENTS_RE = re.compile(r'(<div id="comments" class="comments-area">.*?<!-- #comments -->\n\t<div class="clearfix"></div>\n)', re.S)
INTERIOR_HERO = re.compile(r'^\t\t\n\t<script type=\'text/javascript\'>jQuery\(document\)\.ready\(function\(\$\) \{  \'use strict\';  \$\("#page-title"\)\.backstretch\(\[ "([^"]+)" \],\{ fade: 750, centeredY:true, \}\); \}\); </script>\n\t\n\n<div id="header-title-container">\n\t<div id="page-title" class="content-container-pro">\n\t\t<div class="width-container">\n\t\t\t<h1>(.*?)</h1>\n\t\t</div>\n\t</div>\n</div>\t\n$', re.S)

def split(s):
    d = {}
    d['title'] = re.search(r'<title>(.*?)</title>', s, re.S).group(1)
    d['bodyClass'] = re.search(r'<body class="([^"]*)">', s).group(1)
    m = re.search(r'<link rel="canonical" href="([^"]*)" />', s); d['canon'] = m.group(1)
    d['headExtra'] = ''
    m = re.search(r'\t(<link rel="stylesheet" href="/css/formulario\.css[^>]*>)\n</head>', s)
    if m: d['headExtra'] = m.group(1)
    cur = re.search(r'<li id="menu-item-(\d+)" class="[^"]*current-menu-item', s)
    d['current'] = int(cur.group(1)) if cur else 0
    h0 = s.index(HERO_START) + len(HERO_START); h1 = s.index(HERO_END)
    hero = s[h0:h1]
    m = INTERIOR_HERO.match(hero)
    if m: d['heroImage'], d['h1'] = m.group(1), m.group(2); d['hero'] = ''
    else: d['hero'] = hero
    c0 = s.index(CONTENT_OPEN) + len(CONTENT_OPEN) if CONTENT_OPEN in s else None
    d['content'] = None
    if c0 is not None:
        w = s.index(WIDGET)
        body = s[c0:w]
        m = COMMENTS_RE.search(body)
        if m: d['comments'] = True; content = body[:m.start()]; tail = body[m.end():]
        else:  d['comments'] = False; content = body; tail = None
        d['content'], d['tail'] = content, tail
    return d, s

# ---- plantillas a partir de curriculum -----------------------------------------------------
ref = open(os.path.join(site, 'curriculum/index.html'), encoding='utf-8').read()
d0, _ = split(ref)
w = ref.index(WIDGET)
h0 = ref.index(HERO_START) + len(HERO_START)
top, mid, bottom = ref[:h0], ref[h0:w], ref[w:]

top = top.replace('<title>' + d0['title'] + '</title>', '<title>{{ title | safe }}</title>')
top = top.replace('<link rel="canonical" href="' + d0['canon'] + '" />', '<link rel="canonical" href="{{ page.url }}" />')
top = top.replace('\t</head>', '{% if headExtra %}\t{{ headExtra | safe }}\n{% endif %}\t</head>', 1)
top = top.replace('<body class="' + d0['bodyClass'] + '">', '<body class="{{ bodyClass }}">')
def menu_sub(m):
    i = m.group(1)
    return ('<li id="menu-item-%s" class="menu-item menu-item-type-post_type menu-item-object-page' % i
            + '{% if current == ' + i + ' %} current-menu-item page_item page-item-{{ pageId }} current_page_item{% endif %}'
            + ' menu-item-%s">' % i)
top = MENU_RE.sub(menu_sub, top)
PP = "<script type='text/javascript' src='/wp-content/plugins/prettyphoto-media/js/jquery.prettyPhoto.min.js"
assert bottom.count(PP) == 1
bottom = bottom.replace(PP, '{{ scriptsExtra | safe }}' + PP)
base = top + '{{ content | safe }}' + bottom

# mid (interior)
m = INTERIOR_HERO.match(mid[:mid.index('\n<div class="clearfix"></div>\t\n\n\t\t\n\t\n<div id="main">')+1])
assert m
mid = mid.replace('"' + m.group(1) + '"', '"{{ heroImage }}"', 1).replace('<h1>' + m.group(2) + '</h1>', '<h1>{{ h1 | safe }}</h1>', 1)
c0 = mid.index(CONTENT_OPEN) + len(CONTENT_OPEN)
body = mid[c0:]
mc = COMMENTS_RE.search(body)
mid = mid[:c0] + '{{ content | safe }}{% if comments %}' + mc.group(1).replace('/curriculum/', '{{ page.url }}') + '{% endif %}' + body[mc.end():]
interior = '---\nlayout: base.njk\n---\n' + mid

os.makedirs(os.path.join(src, '_includes'), exist_ok=True)
open(os.path.join(src, '_includes/base.njk'), 'w', encoding='utf-8').write(base)
open(os.path.join(src, '_includes/interior.njk'), 'w', encoding='utf-8').write(interior)

# ---- páginas ---------------------------------------------------------------------------------
HOME_EXTRA_RE = re.compile(r'(\t\t\t<script type="text/javascript">\n\t\t\t\tfunction revslider_showDoubleJqueryError.*?</script>\n\t\t\t)' + re.escape(PP), re.S)
n = 0
for p in pages:
    s = open(p, encoding='utf-8').read()
    rel = os.path.relpath(p, site)
    out = os.path.join(src, rel)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    title = re.search(r'<title>(.*?)</title>', s, re.S).group(1)
    bodyClass = re.search(r'<body class="([^"]*)">', s).group(1)
    cur = re.search(r'<li id="menu-item-(\d+)" class="[^"]*current-menu-item', s)
    pid = re.search(r'page-id-(\d+)', bodyClass).group(1)
    fm = ['---', 'layout: ' + ('base.njk' if rel == 'index.html' else 'interior.njk'),
          'title: ' + json.dumps(title, ensure_ascii=False), 'bodyClass: ' + json.dumps(bodyClass, ensure_ascii=False),
          'pageId: ' + pid, 'current: %d' % (int(cur.group(1)) if cur else 0),
          'permalink: ' + json.dumps('/' + rel[:-len('index.html')])]
    if rel == 'index.html':
        sp = s.index(HERO_START) + len(HERO_START); wp = s.index(WIDGET)
        mid_home = s[sp:wp]
        hm = HOME_EXTRA_RE.search(s[wp:])
        fm.append('scriptsExtra: ' + json.dumps(hm.group(1), ensure_ascii=False))
        content = mid_home
    else:
        d, _ = split(s)
        if d['headExtra']: fm.append('headExtra: ' + json.dumps(d['headExtra'], ensure_ascii=False))
        fm += ['heroImage: ' + json.dumps(d['heroImage']), 'h1: ' + json.dumps(d['h1'], ensure_ascii=False),
               'comments: ' + ('true' if d['comments'] else 'false')]
        content = d['content']
    fm.append('---')
    open(out, 'w', encoding='utf-8').write('\n'.join(fm) + '\n' + content)
    n += 1
print(n, 'páginas')
