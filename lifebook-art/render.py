"""Render one of the plates as a cut-out (its things and their shadow, on nothing) and save it as a PNG.

    python render.py beads out.png --size 1191x1240 -n 96 [--num 2] [--scale 1]
Needs the site served on http://localhost:4173. A headless Edge does the drawing and sends the pixels back here."""
import argparse, http.server, os, subprocess, tempfile, threading, urllib.parse, shutil
from PIL import Image

BROWSERS = [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe']

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('scene'); ap.add_argument('out'); ap.add_argument('--size', default='1270x678'); ap.add_argument('-n', type=int, default=96)
    ap.add_argument('--num', default='2'); ap.add_argument('--scale', default='1'); ap.add_argument('--extra', default=''); ap.add_argument('--wait', type=int, default=540)
    a = ap.parse_args(); w, h = a.size.split('x'); got, done = {}, threading.Event()
    class Take(http.server.BaseHTTPRequestHandler):
        def do_POST(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query); got.update(q=q, px=self.rfile.read(int(self.headers['Content-Length'])))
            self.send_response(204); self.send_header('Access-Control-Allow-Origin', '*'); self.end_headers(); done.set()
        def log_message(self, *_): pass
    srv = http.server.HTTPServer(('127.0.0.1', 0), Take); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://localhost:4173/lifebook-art/art.html?s={a.scene}&matte=1&w={w}&h={h}&n={a.n}&q={a.scale}&num={a.num}{a.extra}&v={os.getpid()}&post=' + urllib.parse.quote(f'http://127.0.0.1:{srv.server_port}/')
    prof = tempfile.mkdtemp(prefix='plate-'); exe = next(b for b in BROWSERS if os.path.exists(b))
    p = subprocess.Popen([exe, '--headless=new', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', f'--user-data-dir={prof}', '--no-first-run', '--disable-features=msEdgeSidebarV2', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ok = done.wait(a.wait); p.terminate(); srv.shutdown()
    try: p.wait(10)
    except Exception: p.kill()
    shutil.rmtree(prof, ignore_errors=True)
    if not ok: raise SystemExit('nothing came back in time')
    W, H = int(got['q']['w'][0]), int(got['q']['h'][0]); print(got['q'].get('note', [''])[0])
    Image.frombuffer('RGBA', (W, H), got['px'], 'raw', 'RGBA', 0, -1).save(a.out); print(a.out, W, H)

if __name__ == '__main__': main()
