"""Read a reading document (.docx) into a flat list of blocks:
   h1/h2/h3, p, li, table, img.  Inline bold and italic survive as <b>/<i>; nothing else of Word's styling does."""
import zipfile, re, html, os, json, sys

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def _on(rpr, tag):
    m = re.search(r'<w:%s(?: w:val="([^"]+)")?/>' % tag, rpr)
    return bool(m) and m.group(1) not in ('0', 'false')


def _runs(p):
    """Inline HTML of a paragraph."""
    out = ''
    for m in re.finditer(r'<w:r[ >].*?</w:r>|<w:hyperlink.*?</w:hyperlink>', p, re.S):
        r = m.group(0)
        rpr = (re.search(r'<w:rPr>.*?</w:rPr>', r, re.S) or re.search('', '')).group(0)
        t = ''
        for piece in re.finditer(r'<w:t(?: [^>]*)?>([^<]*)</w:t>|<w:tab/>|<w:br/>|<w:noBreakHyphen/>', r):
            g = piece.group(0)
            t += ' ' if g == '<w:tab/>' else '\n' if g == '<w:br/>' else '\u2011' if g.startswith('<w:noBreak') else html.unescape(piece.group(1))
        if not t: continue
        e = html.escape(t, quote=False)
        if _on(rpr, 'i'): e = f'<i>{e}</i>'
        if _on(rpr, 'b'): e = f'<b>{e}</b>'
        if re.search(r'<w:vertAlign w:val="superscript"/>', rpr): e = f'<sup>{e}</sup>'
        out += e
    out = re.sub(r'</b>(\s*)<b>', r'\1', out); out = re.sub(r'</i>(\s*)<i>', r'\1', out)
    return out.strip()


def _para(p, num):
    st = re.search(r'<w:pStyle w:val="([^"]+)"', p)
    st = st.group(1) if st else ''
    h = _runs(p)
    plain = re.sub(r'<[^>]+>', '', h)
    b = {'t': 'p', 'html': h}
    m = re.fullmatch(r'Heading(\d)', st)
    if m: b = {'t': 'h' + m.group(1), 'text': html.unescape(plain)}
    npr = re.search(r'<w:numPr>.*?</w:numPr>', p, re.S)
    if npr and not m:
        nid = re.search(r'<w:numId w:val="(\d+)"', npr.group(0)); lvl = re.search(r'<w:ilvl w:val="(\d+)"', npr.group(0))
        b = {'t': 'li', 'html': h, 'ordered': num.get((nid.group(1), lvl.group(1) if lvl else '0'), 'bullet') != 'bullet', 'level': int(lvl.group(1)) if lvl else 0, 'list': nid.group(1)}
    jc = re.search(r'<w:jc w:val="([^"]+)"', p)
    if jc and jc.group(1) in ('center', 'right'): b['align'] = jc.group(1)
    sz = re.findall(r'<w:sz w:val="(\d+)"', p)
    if sz: b['size'] = max(int(s) for s in sz) / 2
    col = re.findall(r'<w:color w:val="([0-9a-fA-F]{6})"', p)
    if col: b['color'] = max(set(col), key=col.count).lower()
    shd = re.search(r'<w:pPr>.*?<w:shd [^>]*w:fill="([0-9a-fA-F]{6})"', p, re.S)
    if shd and shd.group(1).lower() != 'ffffff': b['fill'] = shd.group(1).lower()
    if re.search(r'<w:pBdr>', p): b['border'] = True
    imgs = [(m.group(1), int(m.group(2)) / 12700, int(m.group(3)) / 12700) for m in re.finditer(r'<wp:extent cx="(\d+)" cy="(\d+)".*?r:embed="([^"]+)"', p, re.S) for m in [re.match(r'', '')] if False]
    return b


def read(path):
    z = zipfile.ZipFile(path)
    x = z.read('word/document.xml').decode('utf8')
    body = x[x.index('<w:body>'):]
    rels = z.read('word/_rels/document.xml.rels').decode('utf8')
    rid = {}
    for m in re.finditer(r'<Relationship [^>]*>', rels):
        i = re.search(r'Id="([^"]+)"', m.group(0)); t = re.search(r'Target="([^"]+)"', m.group(0))
        if i and t: rid[i.group(1)] = t.group(1)
    num = {}
    if 'word/numbering.xml' in z.namelist():
        nx = z.read('word/numbering.xml').decode('utf8')
        absn = {}
        for m in re.finditer(r'<w:abstractNum [^>]*w:abstractNumId="(\d+)".*?</w:abstractNum>', nx, re.S):
            for l in re.finditer(r'<w:lvl [^>]*w:ilvl="(\d+)".*?<w:numFmt w:val="([^"]+)"', m.group(0), re.S): absn[(m.group(1), l.group(1))] = l.group(2)
        for m in re.finditer(r'<w:num [^>]*w:numId="(\d+)".*?<w:abstractNumId w:val="(\d+)"', nx, re.S):
            for (a, l), fmt in absn.items():
                if a == m.group(2): num[(m.group(1), l)] = fmt
    blocks = []
    for m in re.finditer(r'<w:tbl>.*?</w:tbl>|<w:p[ >].*?</w:p>|<w:p/>', body, re.S):
        blk = m.group(0)
        if blk.startswith('<w:tbl>'):
            grid = [int(w) / 20 for w in re.findall(r'<w:gridCol w:w="(\d+)"', blk)]
            rows = []
            for row in re.findall(r'<w:tr[ >].*?</w:tr>', blk, re.S):
                cells = []
                for c in re.findall(r'<w:tc>.*?</w:tc>', row, re.S):
                    ps = [_runs(p) for p in re.findall(r'<w:p[ >].*?</w:p>', c, re.S)]
                    cell = {'html': '<br>'.join(p for p in ps if p)}
                    fill = re.search(r'<w:tcPr>.*?<w:shd [^>]*w:fill="([0-9a-fA-F]{6})"', c, re.S)
                    if fill and fill.group(1).lower() not in ('ffffff',): cell['fill'] = fill.group(1).lower()
                    span = re.search(r'<w:gridSpan w:val="(\d+)"', c)
                    if span: cell['span'] = int(span.group(1))
                    if re.search(r'<w:jc w:val="center"', c): cell['align'] = 'center'
                    cells.append(cell)
                rows.append(cells)
            blocks.append({'t': 'table', 'grid': grid, 'rows': rows})
            continue
        for d in re.finditer(r'<w:drawing>.*?</w:drawing>', blk, re.S):
            e = re.search(r'<wp:extent cx="(\d+)" cy="(\d+)"', d.group(0)); r = re.search(r'r:embed="([^"]+)"', d.group(0))
            blocks.append({'t': 'img', 'src': os.path.basename(rid.get(r.group(1), '')), 'w': round(int(e.group(1)) / 12700, 1), 'h': round(int(e.group(2)) / 12700, 1)})
        if blk == '<w:p/>': continue
        b = _para(blk, num)
        if (b.get('html') or b.get('text')): blocks.append(b)
    return blocks


if __name__ == '__main__':
    bl = read(sys.argv[1])
    json.dump(bl, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    import collections
    print(len(bl), 'blocks', dict(collections.Counter(b['t'] for b in bl)))
