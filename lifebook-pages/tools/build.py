"""Print a Life Book to PDF with headless Edge or Chrome.

    python tools/build.py -d <id>              the whole book     -> out/<id>.pdf
    python tools/build.py -d <id> -p 8-9,34    some pages         -> out/<id>-pages.pdf
The book is served from the site root on http://localhost:4173 (python -m http.server 4173)."""
import argparse, os, re, subprocess, sys, html, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
BROWSERS = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
            r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('-d', '--data', required=True, help='the id given to make_book.py')
    ap.add_argument('-p', '--pages', default='')
    ap.add_argument('-o', '--out', default='')
    ap.add_argument('--pick', default='', help='only the pages that hold these things, e.g. planet:su|varga:D9')
    ap.add_argument('--base', default='http://localhost:4173/lifebook-pages/')
    a = ap.parse_args()
    exe = next((b for b in BROWSERS if os.path.exists(b)), None)
    if not exe: sys.exit('no Edge or Chrome found')
    out = a.out or os.path.join(ROOT, 'out', a.data + ('-pages' if a.pages or a.pick else '') + '.pdf')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    url = f'{a.base}book.html?d={a.data}' + (f'&p={a.pages}' if a.pages else '') + ('&pick=' + urllib.parse.quote(a.pick) if a.pick else '') + f'&v={os.getpid()}'
    common = [exe, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=60000']
    dom = subprocess.run(common + ['--dump-dom', url], capture_output=True, text=True, encoding='utf8', errors='replace').stdout
    ready = '<title>ready</title>' in dom
    log = re.search(r'<pre id="log"[^>]*>(.*?)</pre>', dom, re.S)
    msgs = html.unescape(log.group(1)).strip() if log else ''
    n = re.search(r'data-pages="(\d+)"', dom)
    if msgs: print(msgs)
    if not ready: sys.exit('the book did not finish building')
    if os.path.exists(out): os.remove(out)
    subprocess.run(common + ['--no-pdf-header-footer', f'--print-to-pdf={out}', url], capture_output=True)
    if not os.path.exists(out): sys.exit('no PDF was written')
    print(f'{n.group(1) if n else "?"} pages -> {out} ({os.path.getsize(out) // 1024} KB)')
    if 'ERROR' in msgs or 'OVERFLOW' in msgs: sys.exit(2)


if __name__ == '__main__': main()
