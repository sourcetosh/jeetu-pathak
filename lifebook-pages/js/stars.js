// The twenty-seven nakshatras as they stand in the sky: right ascension (hours), declination (degrees), brightness (magnitude), and the lines that join them.
const S = {
  ashwini: [[2.120, 23.46, 2.0], [1.911, 20.81, 2.6], [1.892, 19.29, 3.9]],
  bharani: [[2.724, 27.71, 4.7], [2.799, 29.25, 4.5], [2.833, 27.26, 3.6], '0-1-2-0'],
  krittika: [[3.791, 24.105, 2.9], [3.819, 24.053, 3.6], [3.748, 24.113, 3.7], [3.764, 24.368, 3.9], [3.772, 23.948, 4.2], [3.754, 24.467, 4.3], '1-0-4-2-5-3-0'],
  rohini: [[4.599, 16.51, 0.9], [4.478, 15.87, 3.4], [4.330, 15.63, 3.7], [4.382, 17.54, 3.8], [4.477, 19.18, 3.5]],
  mrigashira: [[5.586, 9.93, 3.5], [5.580, 9.49, 4.4], [5.615, 9.29, 4.1], '0-1-2-0'],
  ardra: [[5.919, 7.41, 0.5]],
  punarvasu: [[7.577, 31.89, 1.6], [7.755, 28.03, 1.1]],
  pushya: [[8.721, 21.47, 4.7], [8.745, 18.15, 3.9], [8.527, 18.09, 5.3]],
  ashlesha: [[8.923, 5.95, 3.1], [8.780, 6.42, 3.4], [8.628, 5.70, 4.1], [8.646, 3.34, 4.4], [8.720, 3.40, 4.3], [8.807, 5.84, 4.3], '0-1-2-3-4-5-0'],
  magha: [[10.140, 11.97, 1.4], [10.122, 16.76, 3.5], [10.333, 19.84, 2.0], [10.278, 23.42, 3.4], [9.879, 26.01, 3.9], [9.764, 23.77, 3.0]],
  purvaphalguni: [[11.235, 20.52, 2.6], [11.237, 15.43, 3.3]],
  uttaraphalguni: [[11.818, 14.57, 2.1], [11.800, 20.22, 4.5]],
  hasta: [[12.140, -24.73, 4.0], [12.169, -22.62, 3.0], [12.263, -17.54, 2.6], [12.498, -16.52, 2.9], [12.573, -23.40, 2.7], '0-1-2-3-4-1'],
  chitra: [[13.420, -11.16, 1.0]],
  swati: [[14.261, 19.18, 0]],
  vishakha: [[14.848, -16.04, 2.8], [15.283, -9.38, 2.6], [15.592, -14.79, 3.9], [15.204, -19.79, 4.5], '0-1-2-3-0'],
  anuradha: [[16.091, -19.81, 2.6], [16.006, -22.62, 2.3], [15.981, -26.11, 2.9]],
  jyeshtha: [[16.353, -25.59, 2.9], [16.490, -26.43, 1.0], [16.598, -28.22, 2.8]],
  mula: [[16.836, -34.29, 2.3], [16.864, -38.05, 3.0], [16.910, -42.36, 3.6], [17.203, -43.24, 3.3], [17.622, -43.00, 1.9], [17.793, -40.13, 3.0], [17.708, -39.03, 2.4], [17.560, -37.10, 1.6], [17.513, -37.30, 2.7]],
  purvaashadha: [[18.350, -29.83, 2.7], [18.403, -34.38, 1.9]],
  uttaraashadha: [[18.921, -26.30, 2.0], [19.044, -29.88, 2.6]],
  shravana: [[19.771, 10.61, 2.7], [19.846, 8.87, 0.8], [19.922, 6.41, 3.7]],
  dhanishta: [[20.661, 15.91, 3.8], [20.626, 14.60, 3.6], [20.724, 15.07, 4.4], [20.777, 16.12, 4.3], '0-1-2-3-0'],
  shatabhisha: [[22.877, -7.58, 3.7]],
  purvabhadrapada: [[23.079, 15.21, 2.5], [23.063, 28.08, 2.4]],
  uttarabhadrapada: [[0.221, 15.18, 2.8], [0.140, 29.09, 2.1]],
  revati: [[1.229, 7.58, 5.2]],
};
const key = t => t.toLowerCase().replace(/[^a-z]/g, ''), f = n => n.toFixed(2);

/** The stars of a nakshatra in gold, fitted into a circle of radius r about (cx, cy).  North is up and east is left, as you see them. */
export function nakshatra(name, cx, cy, r) {
  const want = key(name), id = Object.keys(S).find(k => want.startsWith(k)); if (!id) return '';
  const all = S[id], path = typeof all.at(-1) === 'string' ? all.at(-1).split('-').map(Number) : null, st = path ? all.slice(0, -1) : all, d0 = st.reduce((a, s) => a + s[1], 0) / st.length;
  let P = st.map(([ra, de]) => [-ra * 15 * Math.cos(d0 * Math.PI / 180), -de]); const mid = i => (Math.min(...P.map(p => p[i])) + Math.max(...P.map(p => p[i]))) / 2, m = [mid(0), mid(1)], R = Math.max(...P.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))) || 1, k = st.length > 1 ? r / R * (st.length < 3 ? .8 : 1) : 0;
  P = P.map(p => [cx + (p[0] - m[0]) * k, cy + (p[1] - m[1]) * k]);
  const ray = (x, y, l, w, a) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => `${f(x + u * c - v * s)} ${f(y + u * s + v * c)}`; return `M${q(l, 0)}Q${q(w, w)} ${q(0, l)}Q${q(-w, w)} ${q(-l, 0)}Q${q(-w, -w)} ${q(0, -l)}Q${q(w, -w)} ${q(l, 0)}Z`; };
  return `<defs><radialGradient id="glow"><stop offset="0" stop-color="#FFE7AE" stop-opacity=".55"/><stop offset=".35" stop-color="#FFD284" stop-opacity=".2"/><stop offset="1" stop-color="#FFC870" stop-opacity="0"/></radialGradient></defs><g class="stars">${st.length > 1 ? `<path class="ln" d="M${(path || P.map((_, i) => i)).map(i => `${f(P[i][0])} ${f(P[i][1])}`).join('L')}"/>` : ''}${P.map(([x, y], i) => { const l = (st.length === 1 ? 12.5 : 4.2) + (5.4 - st[i][2]) * (st.length === 1 ? 1.2 : 1.25); return `<circle class="halo" cx="${f(x)}" cy="${f(y)}" r="${f(l * 1.15)}"/><path class="ray" d="${ray(x, y, l * .5, l * .045, Math.PI / 4)}"/><path class="ray" d="${ray(x, y, l, l * .05, 0)}"/><circle class="core" cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(.7, l * .11))}"/>`; }).join('')}</g>`;
}
