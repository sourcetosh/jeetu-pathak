"""Turn a reading document (.docx) into the data file the Life Book is built from.

    python tools/make_book.py "<reading>.docx" --id client-name

The document is the single source of every word in the book.  This script only recognises
its structure (chapters, tables, lists, notes, verses), reads the chart data out of its tables
so that charts can be drawn natively, and decides which pieces get the book's art pages.
Nothing is written or re-worded here."""
import argparse, json, os, re, sys, zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import docx_read

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
ABBR = {s[:3]: i + 1 for i, s in enumerate(SIGNS)}
PL = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']
PK = {'Sun': 'su', 'Moon': 'mo', 'Mars': 'ma', 'Mercury': 'me', 'Jupiter': 'ju', 'Venus': 've', 'Saturn': 'sa', 'Rahu': 'ra', 'Ketu': 'ke'}
PA = {'Sun': 'Su', 'Moon': 'Mo', 'Mars': 'Ma', 'Mercury': 'Me', 'Jupiter': 'Ju', 'Venus': 'Ve', 'Saturn': 'Sa', 'Rahu': 'Ra', 'Ketu': 'Ke'}
PDEVA = {'Sun': 'सूर्य', 'Moon': 'चन्द्र', 'Mars': 'मङ्गल', 'Mercury': 'बुध', 'Jupiter': 'गुरु', 'Venus': 'शुक्र', 'Saturn': 'शनि', 'Rahu': 'राहु', 'Ketu': 'केतु'}
MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec'

# Where the caption pair sits on each planet plate (points on the page; taken from the plates themselves).
PLATE_CAPS = {'su': ('right', 321.9, 97.8, 180.2), 'mo': ('left', 285.1, 93.1, 185.0), 'ma': ('right', 309.2, 93.1, 185.0),
              'me': ('left', 285.1, 93.1, 185.0), 'ju': ('right', 309.2, 93.1, 185.0), 've': ('left', 285.1, 93.1, 185.0),
              'sa': ('right', 271.3, 107.3, 170.8), 'ra': ('left', 285.1, 93.1, 185.0), 'ke': ('right', 309.2, 93.1, 185.0)}

# Chapter furniture: a Devanagari word for the running head, matched on the chapter title.
DEVA = [('one page', 'सार'), ('panchang', 'पञ्चाङ्ग'), ('main charts', 'ग्रह'), ('divisional', 'षोडशवर्ग'), ('ashtakavarga', 'अष्टकवर्ग'),
        ('strength', 'बल'), ('jaimini', 'जैमिनि'), ('dasha', 'दशा'), ('calendar', 'गोचर'), ('life chapters', 'जीवन'),
        ('numerology', 'अङ्क ज्योतिष'), ('sade sati', 'साढ़े साती'), ('remedies', 'उपाय'), ('closing', 'समापन')]
# Life chapters: which plate opens each, its Devanagari word and the house it lights in the small chart.
LIFE = [('nature', 'self', 'स्वभाव', [1]), ('health', 'health', 'आरोग्य', [6]), ('education', 'creativity', 'विद्या', [5]),
        ('career', 'career', 'कर्म', [10]), ('money', 'wealth', 'धन', [2, 11]), ('love', 'love', 'विवाह', [7]),
        ('parents', 'home', 'परिवार', [4, 9]), ('travel', 'mind', 'यात्रा', [9, 12]), ('spiritual', 'dharma', 'धर्म', [9])]
ORD = lambda n: f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


# ------------------------------------------------------------------ text
def typo(h):
    """Typographic tidy-up only: real quotes and primes, and dates that do not break across lines."""
    if not h: return h
    parts = re.split(r'(<[^>]+>)', h)
    for i in range(0, len(parts), 2):
        t = parts[i]
        t = re.sub(r"(?<=\d)'", '′', t); t = re.sub(r'(?<=\d)"', '″', t)
        t = re.sub(r'(^|[\s(\[—–])"', r'\1“', t); t = t.replace('"', '”')
        t = re.sub(r"(^|[\s(\[—–“])'", r'\1‘', t); t = t.replace("'", '’')
        t = re.sub(r'\b(\d{1,2}) (%s)\b' % MONTHS, '\\1\u00a0\\2', t)
        t = re.sub(r'[\u0900-\u097F]+(?:[ \u00a0]+[\u0900-\u097F]+)*', lambda m: '<span lang="hi">' + m.group(0) + '</span>', t)
        parts[i] = t
    out = ''.join(parts)
    # a quote that opens right after a tag
    out = re.sub(r'(<[bi]>)”', r'\1“', out)
    return out


plain = lambda h: re.sub(r'<[^>]+>', '', h or '').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>').strip()
cell = lambda c: plain(c['html'])
is_bold_only = lambda h: bool(re.fullmatch(r'<b>[^<]+</b>', h or ''))


def table_rows(b):
    return [[typo(c['html']) for c in r] for r in b['rows']]


def header(b):
    return [cell(c).lower() for c in b['rows'][0]]


def sign_no(name):
    name = name.strip()
    if name in SIGNS: return SIGNS.index(name) + 1
    return ABBR.get(name[:3])


# ------------------------------------------------------------------ chart data
def read_chart(blocks, when):
    """Everything the charts and planet pages need, read from the document's own tables."""
    C = {'planets': {}, 'vargas': {}, 'varga_dignity': {}, 'houses': {}}
    section = ''
    for i, b in enumerate(blocks):
        if b['t'] == 'h2': section = b['text']
        if b['t'] != 'table' or len(b['rows']) < 2: continue
        h = header(b); R = b['rows']
        if h[:4] == ['planet', 'house', 'sign', 'degree']:
            for r in R[1:]:
                v = [cell(c) for c in r]
                C['planets'][v[0]] = {'house': int(v[1]), 'sign': sign_no(v[2]), 'signName': v[2], 'degree': typo(v[3]), 'nakshatra': v[4],
                                      'starLord': v[5], 'dignity': v[6], 'state': v[7], 'rules': v[8]}
        elif h[:2] == ['house', 'sign'] and len(h) >= 6:
            for r in R[1:]:
                v = [cell(c) for c in r]
                C['houses'][int(v[0])] = {'sign': v[1], 'lord': v[2], 'inside': v[3], 'aspects': v[4], 'bindus': v[5], 'rank': v[6] if len(v) > 6 else ''}
        elif h[:2] == ['chara karaka', 'planet']:
            C['karakas'] = {cell(r[1]): (cell(r[0]), cell(r[2])) for r in R[1:]}
        elif h[0] == 'planet' and h[1].startswith('by age'):
            C['avasthas'] = {cell(r[0]): [cell(c) for c in r[1:]] for r in R[1:]}
        elif h[:2] == ['planet', 'role for you']:
            C['roles'] = {cell(r[0]): cell(r[1]) for r in R[1:]}
        elif h[:3] == ['chart', 'lagna', 'su'] and 'signs' not in C.get('_seen', ''):
            for r in R[1:]:
                v = [cell(c) for c in r]
                C['vargas'][v[0]] = dict(zip(['Lagna'] + list(PA.values()), [int(x) for x in v[1:]]))
            C['_seen'] = 'signs'
        elif h[0] == 'planet' and h[1].startswith('exalted or own'):
            C['vargaStrength'] = {cell(r[0]): (cell(r[3]), cell(r[4])) for r in R[1:]}
            C['vargaStrengthOf'] = (re.search(r'out of (\d+)', h[3]) or [0, '20'])[1]
        elif h[:5] == ['planet', 'sign', 'house', 'in this sign', 'what it says here']:
            m = re.match(r'(D\d+):', section)
            if m: C['varga_dignity'][m.group(1)] = {cell(r[0]): cell(r[3]) for r in R[1:]}
        elif h[:2] == ['house', 'bindus']:
            C['sav'] = {int(re.match(r'\d+', cell(r[0])).group(0)): int(cell(r[1])) for r in R[1:] if re.match(r'\d+', cell(r[0]))}
        elif h[0] == 'pada' and 'al' in h:
            names = [cell(c) for c in R[0][1:]]
            signs = [sign_no(cell(c)) for c in R[1][1:]]
            C['arudha'] = list(zip(names, signs))
        elif h[:3] == ['upagraha', 'mark', 'house']:
            C['upagraha'] = [(cell(r[1]), int(cell(r[2]))) for r in R[1:]]
        elif h[:3] == ['plane', 'numbers', 'present']:
            grid = {}
            for r in R[1:4]:
                for d in re.findall(r'\d+', cell(r[2])): grid[d[0]] = d
            C['loshu'] = grid
        elif h[0].startswith('number and planet') and h[1] == 'from':
            for r in R[1:]:
                v = [cell(c) for c in r]
                try:
                    a, z = parse_date(v[1]), parse_date(v[2])
                    if when and a <= when < z: C['numberPeriod'] = v[0].split(',')[0].strip()
                except Exception: pass
        elif h[0] == 'planet' and h[1].startswith('when it needs care'):
            C['care'] = {cell(r[0]): [typo(c['html']) for c in r[1:]] for r in R[1:]}
            C['careHead'] = [cell(c) for c in R[0][1:]]
    C.pop('_seen', None)
    return C


def parse_date(s):
    m = re.search(r'(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})', s)
    mo = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].index(m.group(2).lower())
    return (int(m.group(3)), mo + 1, int(m.group(1)))


def rasi(C, title, sub, lagna, signs, retro=(), size=None):
    """A chart: house -> labels, from a {label: sign} map and the sign on the first house."""
    cells = {}
    for lab, s in signs:
        hno = (s - lagna) % 12 + 1
        cells.setdefault(hno, []).append(lab + ('ᴿ' if lab in retro else ''))
    ch = {'kind': 'rasi', 'title': title, 'sub': sub, 'lagna': lagna, 'cells': cells}
    if size: ch['size'] = size
    return ch


def varga_chart(C, code, title=None, sub='', lagna=None, retro=False):
    v = C['vargas'][code]
    order = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
    rt = [PA[p] for p, d in C['planets'].items() if 'retro' in d.get('state', '').lower() and p in PA] if retro else []
    return rasi(C, title or code, sub, lagna or v['Lagna'], [(k, v[k]) for k in order], rt)


def loshu(C, extra=''):
    g = dict(C.get('loshu', {}))
    for d in extra: g[d] = g.get(d, '') + d
    rows = [['4', '9', '2'], ['3', '5', '7'], ['8', '1', '6']]
    return {'kind': 'loshu', 'cells': [[g.get(d, '') for d in r] for r in rows], 'added': list(extra)}


# ------------------------------------------------------------------ blocks
def convert(blocks, C, media_out, zf):
    """Document blocks -> book blocks, chapter by chapter."""
    # title block
    first_h1 = next(i for i, b in enumerate(blocks) if b['t'] == 'h1')
    T = [b for b in blocks[:first_h1]]
    tp = [plain(b['html']) for b in T if b['t'] == 'p']
    imgs = [b['src'] for b in T if b['t'] == 'img']
    title = {'om': tp[0], 'invocation': tp[1], 'title': tp[2], 'sub': tp[3], 'name': tp[4], 'lines': tp[5:8], 'chartLabel': tp[8] if len(tp) > 8 else '',
             'by': tp[9] if len(tp) > 9 else '', 'bless': tp[10] if len(tp) > 10 else '', 'date': tp[11] if len(tp) > 11 else ''}
    logo = imgs[-1] if len(imgs) > 1 else None
    if logo:
        os.makedirs(media_out, exist_ok=True)
        open(os.path.join(media_out, 'monogram.png'), 'wb').write(zf.read('word/media/' + logo))
        title['logo'] = 'monogram.png'

    chapters, cur = [], None
    h2 = ''
    img_n = 0
    i = first_h1
    B = blocks
    while i < len(B):
        b = B[i]
        if b['t'] == 'h1':
            m = re.match(r'(\d+)\.\s*(.+)', b['text'])
            cur = {'num': int(m.group(1)) if m else None, 'title': (m.group(2) if m else b['text']).strip(), 'blocks': []}
            cur['deva'] = next((d for k, d in DEVA if k in cur['title'].lower()), '')
            chapters.append(cur); h2 = ''; img_n = 0; i += 1; continue
        out = cur['blocks']; low = cur['title'].lower()
        if b['t'] == 'h2':
            h2 = b['text']
            mv = re.match(r'(D\d+):\s*(.+)', h2)
            if mv and B[i + 1]['t'] == 'img' and B[i + 2]['t'] == 'table':
                code = mv.group(1)
                glance = [[typo(c['html']) for c in r] for r in B[i + 2]['rows']]
                out.append({'t': 'varga', 'code': code, 'title': mv.group(2).strip(), 'chart': varga_chart(C, code, code, mv.group(2).strip(), retro=(code == 'D1')),
                            'glanceHead': glance[0], 'glance': glance[1:]})
                i += 3; continue
            if 'nine planets' in h2.lower():
                items, j = [], i + 1
                while j < len(B) and B[j]['t'] not in ('h1', 'h2'):
                    if B[j]['t'] == 'h3': items.append({'title': B[j]['text'], 'intro': [], 'points': []})
                    elif items and B[j]['t'] == 'p': items[-1]['intro'].append(typo(B[j]['html']))
                    elif items and B[j]['t'] == 'li':
                        mm = re.match(r'<b>([^<]+?):?</b>:?\s*(.*)', B[j]['html'], re.S)
                        items[-1]['points'].append({'label': mm.group(1).strip() if mm else '', 'html': typo(mm.group(2) if mm else B[j]['html'])})
                    j += 1
                out.append({'t': 'planets', 'title': h2, 'items': [planet_page(C, it, k, len(items)) for k, it in enumerate(items)]})
                i = j; continue
            if 'life chapters' in low:
                key = next((L for L in LIFE if L[0] in h2.lower()), None)
                op = {'t': 'opener', 'title': h2, 'kicker': f'LIFE CHAPTER {len([x for x in out if x["t"] == "opener"]) + 1}'}
                if key:
                    hs = key[3]
                    op.update({'plate': f'img/areas/{key[1]}.jpg', 'deva': key[2], 'houses': hs})
                    op['houseNote'] = [f"{ORD(n).upper()} HOUSE · {C['houses'][n]['sign'].upper()}" for n in hs if n in C['houses']]
                    op['houseSub'] = [('with ' + C['houses'][n]['inside'] if C['houses'][n]['inside'] not in ('—', '') else 'no planet inside') + ' · lord ' + C['houses'][n]['lord'] for n in hs if n in C['houses']]
                out.append(op); i += 1; continue
            out.append({'t': 'h2', 'text': h2}); i += 1; continue
        if b['t'] == 'h3':
            out.append({'t': 'h3', 'text': b['text']}); i += 1; continue
        if b['t'] == 'img':
            img_n += 1
            fig = None
            if 'main charts' in low:
                if img_n == 1:
                    fig = [varga_chart(C, 'D1', 'Lagna Chart (D1)', 'birth chart', retro=True)]
                    if B[i + 1]['t'] == 'img':
                        fig += [varga_chart(C, 'D1', 'Chandra (Moon) Chart', 'houses counted from the Moon', lagna=C['vargas']['D1']['Mo'], retro=True),
                                varga_chart(C, 'D9', 'Navamsha (D9)', 'marriage, dharma, inner strength')]
                        i += 1
            elif 'ashtakavarga' in low and C.get('sav'):
                fig = [{'kind': 'sav', 'title': 'Sarvashtakavarga', 'sub': 'total bindus in each house', 'lagna': C['vargas']['D1']['Lagna'], 'values': C['sav']}]
            elif 'jaimini' in low:
                if 'arudha' in h2.lower() and C.get('arudha'):
                    fig = [rasi(C, 'Arudha Chart', 'AL image, UL Upapada, A2 to A11 the other houses', C['vargas']['D1']['Lagna'], C['arudha'])]
                elif 'upagraha' in h2.lower() and C.get('upagraha'):
                    L = C['vargas']['D1']['Lagna']
                    fig = [rasi(C, 'Upagraha Chart', '', L, [(m, (L + hno - 2) % 12 + 1) for m, hno in C['upagraha']])]
                elif C.get('karakas'):
                    ak = next((p for p, (k, _) in C['karakas'].items() if k.lower().startswith('atma')), None)
                    if ak:
                        ks = C['vargas']['D9'][PA[ak]]
                        fig = [varga_chart(C, 'D1', 'Karakamsha Chart', f'birth chart read from {SIGNS[ks - 1]}', lagna=ks, retro=True),
                               varga_chart(C, 'D9', 'Swamsha Chart', f'navamsha read from {SIGNS[ks - 1]}', lagna=ks)]
            elif 'numerology' in low and C.get('loshu'):
                first = not any(x['t'] == 'charts' for x in out)
                fig = [loshu(C) if first else loshu(C, C.get('numberPeriod', ''))]
            if fig: out.append({'t': 'charts', 'items': fig})
            else:
                src = b['src']
                if src == logo: src = 'monogram.png'
                else:
                    os.makedirs(media_out, exist_ok=True)
                    open(os.path.join(media_out, src), 'wb').write(zf.read('word/media/' + src))
                out.append({'t': 'image', 'src': src, 'w': b['w'], 'h': b['h']})
            i += 1; continue
        if b['t'] == 'table':
            R = b['rows']
            if len(R) == 1 and len(R[0]) == 1:
                lines = [typo(x) for x in re.split(r'<br>', R[0][0]['html']) if plain(x)]
                deva = [l for l in lines if re.search(r'[\u0900-\u097F]', l)]   # the verse itself
                if deva:
                    rest = [l for l in lines if l not in deva]
                    out.append({'t': 'verse', 'deva': [plain(l) for l in deva], 'lines': [re.sub(r'^<i>(.*)</i>$', r'\1', l) for l in rest]})
                else:
                    out.append({'t': 'callout', 'lines': [re.sub(r'^<i>(.*)</i>$', r'\1', l) for l in lines]})
                i += 1; continue
            rows = table_rows(b)
            n = len(rows[0])
            grid = b['grid'][:n] if len(b['grid']) >= n else []
            tot = sum(grid) or 1
            body = [plain(c) for r in rows[1:] for c in r[1:]]
            numeric = sum(1 for c in body if len(c) <= 6) / max(1, len(body)) > .8 and n >= 6
            longest = max((len(c) for c in body), default=0)
            kind = 'num' if numeric else 'kv' if n == 2 and longest <= 64 else 'wide'
            out.append({'t': 'table', 'kind': kind, 'head': rows[0], 'rows': rows[1:], 'widths': [round(g / tot * 100, 1) for g in grid]})
            i += 1; continue
        if b['t'] == 'li':
            out.append({'t': 'li', 'html': typo(b['html']), **({'ordered': True} if b.get('ordered') else {})}); i += 1; continue
        # paragraphs
        h = b['html']
        if b.get('size', 11) <= 9.5 and b.get('align') != 'center':
            out.append({'t': 'note', 'html': typo(re.sub(r'^<i>(.*)</i>$', r'\1', h))})
        elif is_bold_only(h) and len(plain(h)) < 70 and b.get('align') != 'center':
            out.append({'t': 'h4', 'text': plain(h).rstrip(':')})
        elif b.get('align') == 'center':
            out.append({'t': 'center', 'html': typo(h), 'size': b.get('size', 11)})
        else:
            out.append({'t': 'p', 'html': typo(h)})
        i += 1
    return title, chapters


def planet_page(C, it, k, n):
    name = it['title'].split()[0]
    P = C['planets'].get(name, {})
    key = PK.get(name, name.lower()[:2])
    al, cx, y1, y2 = PLATE_CAPS.get(key, ('left', 285.1, 93.1, 185.0))
    deg = re.match(r'(\d+)°(\d+)', P.get('degree', ''))
    degs = f"{int(deg.group(1))}°{deg.group(2)}′" if deg else ''
    kar = C.get('karakas', {}).get(name)
    caps = [{'x': cx, 'y': y1, 'align': al, 'label': f"{P.get('signName', '').upper()} {degs} · {ORD(P.get('house', 0)).upper()} HOUSE", 'note': P.get('nakshatra', '').replace(', ', ' ')
             + (f" · {P['dignity'].lower()}" if P.get('dignity') not in (None, '—', '') else '')}]
    rules = P.get('rules', '—')
    if rules not in ('—', ''):
        hs = [int(x) for x in re.findall(r'\d+', rules)]
        caps.append({'x': cx, 'y': y2, 'align': al, 'label': 'LORD OF THE ' + ' AND '.join(ORD(x).upper() for x in hs), 'note': (kar[0] + ' · ' + kar[1]) if kar else C.get('roles', {}).get(name, '')})
    elif kar:
        caps.append({'x': cx, 'y': y2, 'align': al, 'label': kar[0].upper(), 'note': kar[1]})
    facts = [['SIGN', f"{P.get('signName', '')} {degs}"], ['HOUSE', f"{ORD(P.get('house', 0))} from the Lagna"], ['NAKSHATRA', f"{P.get('nakshatra', '')} · lord {P.get('starLord', '')}"]]
    if P.get('dignity') not in (None, '—', ''): facts.append(['IN THIS SIGN', P['dignity']])
    if P.get('state') not in (None, '—', ''): facts.append(['STATE', P['state']])
    if rules not in ('—', ''): facts.append(['RULES', 'house ' + rules if ',' not in rules else 'houses ' + rules])
    if kar: facts.append(['KARAKA', f'{kar[0]} · {kar[1]}'])
    if C.get('roles', {}).get(name): facts.append(['FOR YOUR LAGNA', C['roles'][name]])
    av = C.get('avasthas', {}).get(name)
    if av: facts.append(['AVASTHA', '; '.join(a.split(',')[0] for a in av[:2])])
    hb = C['houses'].get(P.get('house'))
    if hb and hb.get('bindus'): facts.append(['BINDUS', f"{hb['bindus']} in this house"])
    vs = C.get('vargaStrength', {}).get(name)
    d1 = C['vargas'].get('D1', {}).get(PA.get(name))
    vg = []
    for code, v in C['vargas'].items():
        s = v.get(PA.get(name))
        dg = C['varga_dignity'].get(code, {}).get(name, '').lower()
        state = 'strong' if dg in ('exalted', 'own', 'own sign', 'moolatrikona') else 'weak' if dg == 'debilitated' else 'same' if (code != 'D1' and s == d1) else ''
        vg.append({'d': code, 'sign': s, 'abbr': SIGNS[s - 1][:3], 'note': dg if state in ('strong', 'weak') else '', 'state': state})
    return {'key': key, 'name': name, 'deva': PDEVA.get(name, ''), 'n': k + 1, 'of': n, 'title': it['title'], 'intro': it['intro'], 'points': it['points'],
            'house': P.get('house'), 'captions': caps, 'facts': facts, 'vargas': vg,
            'care': [{'label': l, 'html': h} for l, h in zip(C.get('careHead', []), C.get('care', {}).get(name, []))],
            'strength': {'value': float(vs[0]), 'of': int(C.get('vargaStrengthOf', 20)), 'level': vs[1]} if vs else None}


# ------------------------------------------------------------------ book
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('docx'); ap.add_argument('--id', required=True)
    ap.add_argument('--order', default='kundli-first', help='"kundli-first": numerology becomes the second section; "document": chapters stay in document order')
    a = ap.parse_args()
    blocks = docx_read.read(a.docx)
    zf = zipfile.ZipFile(a.docx)
    tdate = None
    for b in blocks[:16]:
        try: tdate = parse_date(plain(b.get('html', '')))
        except Exception: pass
    C = read_chart(blocks, tdate)
    media = os.path.join(ROOT, 'data', a.id)
    title, chapters = convert(blocks, C, media, zf)
    name = title['name']
    num = [c for c in chapters if 'numerology' in c['title'].lower()]
    closing = [c for c in chapters if c['title'].lower().startswith('closing')]
    kundli = [c for c in chapters if c not in num and c not in closing]
    P = [{'type': 'cover', 'image': f'data/{a.id}/cover.jpg'}, {'type': 'titlepage', **title, 'chart': varga_chart(C, 'D1', retro=True)}, {'type': 'contents'}]
    def chap(c, n=None):
        return {'type': 'chapter', 'n': n, 'title': c['title'], 'deva': c['deva'], 'blocks': c['blocks'], 'docNum': c['num']}
    if a.order == 'document' or not num:
        for k, c in enumerate([c for c in chapters if c not in closing]): P.append(chap(c, k + 1))
    else:
        P.append({'type': 'section', 'n': 'ONE', 'title': title['title'], 'deva': 'जन्म कुण्डली'})
        for k, c in enumerate(kundli): P.append(chap(c, k + 1))
        for c in num:
            t1, _, t2 = c['title'].partition(':')
            P.append({'type': 'section', 'n': 'TWO', 'title': t1.strip(), 'sub': t2.strip(), 'deva': c['deva'], 'art': 'numerology'})
            P.append({**chap(c), 'nohead': True})
    for c in closing: P.append({'type': 'closing', 'title': c['title'], 'deva': c['deva'], 'blocks': c['blocks'], 'logo': title.get('logo')})
    book = {'id': a.id, 'person': {'name': name, 'first': name.split()[0]}, 'media': f'data/{a.id}/', 'chart': {'lagna': C['vargas']['D1']['Lagna'], 'planets': C['planets']}, 'pages': P}
    out = os.path.join(ROOT, 'data', a.id + '.json')
    json.dump(book, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    kinds = {}
    for p in P:
        for b in p.get('blocks', []): kinds[b['t']] = kinds.get(b['t'], 0) + 1
    print('wrote', out, os.path.getsize(out) // 1024, 'KB;', len(P), 'items;', kinds)
    print('chart data:', {k: (len(v) if hasattr(v, '__len__') else v) for k, v in C.items()})


if __name__ == '__main__': main()
