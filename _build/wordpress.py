"""Pack the built site as a WordPress plugin: node _build/build.mjs, then python _build/wordpress.py  ->  _local/aa-new-website.zip
Pages are answered by the plugin; pictures, styles and scripts are plain files in a folder named after their contents, so a new build is never served from an old cache."""
import hashlib, html, json, os, re, shutil, subprocess, sys, time, zipfile
from posixpath import dirname, join, normpath

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.chdir(ROOT); NAME = 'aa-new-website'
SITE = json.load(open('_build/site.json', encoding='utf8')); HOST = SITE['url'].split('//')[1]
every = [f for f in subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True, encoding='utf8').stdout.split('\n') if f and os.path.isfile(f)]
static = [f for f in every if f.startswith(('assets/', 'journey/')) and not f.endswith('.html') and not f.startswith(('assets/js/lifebook', 'assets/css/lifebook', 'assets/img/lifebook'))]
moved = {k.strip('/'): v for k, v in SITE['moved'].items()}
pages = [f for f in every if f.endswith('.html') and not f.startswith(('_', '.')) and dirname(f) not in moved and f != '404.html']
h = hashlib.sha1(); [h.update(f.encode() + open(f, 'rb').read()) for f in sorted(static)]; V = h.hexdigest()[:8]; BASE = f'/wp-content/plugins/{NAME}/s{V}/'
unused = set(static); lost = []


def refs(s, page):  # point every picture, style and script at the plugin's folder; links between pages stay as they are
    d = '' if '<base href="/">' in s else dirname(page)
    def one(u):
        if u.startswith((SITE['url'] + '/assets/', )): p = u[len(SITE['url']) + 1:]
        elif re.match(r'[a-z]+:|//|#|$', u): return u
        else: p = normpath(join(d, u.split('?')[0].split('#')[0]))
        if p in static: unused.discard(p); return (SITE['url'] if u.startswith('http') else '') + BASE + p
        if re.search(r'\.(js|css|png|webp|aac|jpg|svg)$', p): lost.append((page, u))
        return u
    s = re.sub(r'\b(src|href|content|poster)="([^"]*)"', lambda m: f'{m[1]}="{one(m[2])}"', s)
    return re.sub(r'\bsrcset="([^"]*)"', lambda m: 'srcset="' + ', '.join(' '.join([one(x.split()[0])] + x.split()[1:]) for x in m[1].split(',')) + '"', s)


out = f'_local/{NAME}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(f'{out}/pages')
put = lambda rel, text: (os.makedirs(os.path.dirname(f'{out}/{rel}'), exist_ok=True), open(f'{out}/{rel}', 'w', encoding='utf8', newline='\n').write(text))
flat = lambda f: (dirname(f).replace('/', '--') or 'home') + '.html'
for f in pages: put('pages/' + flat(f), refs(open(f, encoding='utf8').read(), f))
put('pages/404.html', refs(open('404.html', encoding='utf8').read(), '404.html')); put('pages/sitemap.xml', open('sitemap.xml', encoding='utf8').read())
put('pages/robots.txt', f"User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n\nSitemap: {SITE['url']}/sitemap.xml\n")
for f in static: os.makedirs(os.path.dirname(f'{out}/s{V}/{f}'), exist_ok=True); shutil.copyfile(f, f'{out}/s{V}/{f}')
q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"; arr = lambda d: '[' + ', '.join(f'{q(k)} => {v if v.startswith("[") else q(v)}' for k, v in d.items()) + ']'
put('map.php', "<?php\n// Written by _build/wordpress.py\nif (!defined('ABSPATH')) exit;\nreturn [\n" + f"\t'host' => {q(HOST)},\n\t'pages' => {arr({dirname(f): flat(f) for f in pages})},\n\t'files' => " + arr({**{k: "['sitemap.xml', 'application/xml; charset=UTF-8']" for k in ('sitemap.xml', 'wp-sitemap.xml')}, 'robots.txt': "['robots.txt', 'text/plain; charset=UTF-8']"}) + f",\n\t'moved' => {arr(moved)},\n\t'patterns' => " + arr({r'#^wp-sitemap-.*\.(xml|xsl)$#': 'wp-sitemap.xml', '#^(category|tag|author)/#': 'reflections/', '#^favicon\\.ico$#': (BASE + 'assets/img/jp-mark-96.png')[1:]}) + ",\n\t'missing' => '404.html',\n];\n")
put(f'{NAME}.php', open('_build/wordpress/aa-new-website.php', encoding='utf8').read().replace('%VERSION%', time.strftime('1.%Y%m%d.%H%M'))); put('uninstall.php', "<?php\nif (!defined('WP_UNINSTALL_PLUGIN')) exit;\ndelete_option('jp_new_website_live');\n")
with zipfile.ZipFile(f'_local/{NAME}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for d, _, fs in os.walk(out): [z.write(os.path.join(d, f), os.path.relpath(os.path.join(d, f), '_local').replace('\\', '/')) for f in fs]
print(len(pages), 'pages,', len(static), 'files,', os.path.getsize(f'_local/{NAME}.zip') // 1024, 'KB, folder s' + V)
print('refs that lead nowhere:', lost or 'none')
if lost: sys.exit(1)
