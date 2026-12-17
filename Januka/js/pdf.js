// Arma el PDF de un estudio en el propio aparato de quien lee
import { aHtml } from './formato.js';
const AZUL = '#0038b8', TINTA = '#0b1b3f', CIELO = '#e6eeff';

const cargarScript = src => new Promise((ok, mal) => {
  if (window.pdfMake) return ok();
  const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.append(s);
});
async function base64(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url);
  const b = new Uint8Array(await r.arrayBuffer()); let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
}
let listo;
function preparar() {
  listo ??= (async () => {
    const n = ['texto', 'negrita', 'titulo', 'hebreo'];
    const [, ...f] = await Promise.all([cargarScript('js/pdfmake.min.js'), ...n.map(x => base64(`fuentes/pdf-${x}.ttf`))]);
    const uno = (a, b = a) => ({ normal: a, bold: b, italics: a, bolditalics: b });
    return { vfs: Object.fromEntries(n.map((x, i) => [`${x}.ttf`, f[i]])),
      fuentes: { Texto: uno('texto.ttf', 'negrita.ttf'), Titulo: uno('titulo.ttf'), Hebreo: uno('hebreo.ttf') } };
  })().catch(e => { listo = null; throw e; });
  return listo;
}

const sinEmojis = s => s.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F]/gu, '');
function tramos(nodo, estilo = {}) {
  const r = [];
  nodo.childNodes.forEach(h => {
    if (h.nodeType === 3) { const t = sinEmojis(h.nodeValue); if (t) r.push({ ...estilo, text: t }); }
    else if (h.tagName === 'BR') r.push({ ...estilo, text: '\n' });
    else if (h.classList.contains('he')) r.push({ ...estilo, font: 'Hebreo', text: h.textContent.split(/ +/).reverse().join(' ') });
    else if (h.tagName === 'STRONG') r.push(...tramos(h, { ...estilo, bold: true }));
    else if (h.tagName === 'A') r.push(...tramos(h, { ...estilo, link: h.href, color: AZUL }));
    else r.push(...tramos(h, estilo));
  });
  return r;
}
function titulo(h, extra) {
  const t = tramos(h); if (t[0]) t[0].text = t[0].text.trimStart();
  return { text: t, font: 'Titulo', color: AZUL, lineHeight: 1.1, ...extra };
}
function bloque(h) {
  switch (h.tagName) {
    case 'H2': return titulo(h, { fontSize: 20, margin: [0, 18, 0, 8] });
    case 'H3': return titulo(h, { fontSize: 17, margin: [0, 12, 0, 6] });
    case 'BLOCKQUOTE': return { table: { widths: ['*'], body: [[{ text: tramos(h), fillColor: CIELO, margin: [10, 8, 10, 6] }]] }, layout: 'noBorders', margin: [0, 4, 0, 12] };
    case 'UL': return { ul: [...h.children].map(li => ({ text: tramos(li), margin: [0, 0, 0, 7] })), markerColor: AZUL, margin: [0, 0, 0, 6] };
    case 'HR': return { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 496, y2: 0, lineWidth: 2, lineColor: AZUL }], margin: [0, 8, 0, 12] };
    default:
      if (h.classList.contains('numerado')) return { columns: [{ width: 24, text: h.children[0].textContent, font: 'Titulo', color: AZUL }, { width: '*', text: tramos(h.children[1]) }], margin: [0, 0, 0, 9] };
      return { text: tramos(h), margin: [0, 0, 0, 10] };
  }
}

// Cada título va pegado a lo que le sigue, para que nunca quede solo al final de la hoja
function juntar(nodos) {
  const r = [];
  let grupo = [];
  for (const h of nodos) {
    const esTitulo = /^H[23]$/.test(h.tagName);
    if (!esTitulo && !grupo.length) { r.push(bloque(h)); continue; }
    if (!esTitulo && (h.tagName === 'UL' || h.textContent.length > 900)) { r.push({ stack: grupo, unbreakable: true }, bloque(h)); grupo = []; continue; }
    grupo.push(bloque(h));
    if (!esTitulo) { r.push({ stack: grupo, unbreakable: true }); grupo = []; }
  }
  return r.concat(grupo);
}

export async function descargarPdf(e) {
  const { vfs, fuentes } = await preparar();
  const caja = new DOMParser().parseFromString(aHtml(e.contenido), 'text/html').body;
  const cabeza = new DOMParser().parseFromString(aHtml(`## ${e.titulo}`), 'text/html').querySelector('h2');
  // Si el estudio ya trae la despedida, no se repite
  const yaFirmado = /compa[ñn]ero de labores en Adonai/i.test(e.contenido.normalize('NFC').slice(-800));
  const doc = {
    pageSize: 'LETTER', pageMargins: [58, 62, 58, 62],
    info: { title: e.titulo, author: 'Yeshúa la Torá Viviente' },
    defaultStyle: { font: 'Texto', fontSize: 15, lineHeight: 1.3, color: TINTA },
    background: (_, t) => ({ canvas: [{ type: 'rect', x: 0, y: 18, w: t.width, h: 16, color: AZUL }, { type: 'rect', x: 0, y: t.height - 18, w: t.width, h: 18, color: AZUL }] }),
    footer: (p, n) => ({ columns: [{ text: 'januka.vercel.app', link: 'https://januka.vercel.app' }, { text: `Página ${p} de ${n}`, alignment: 'right' }], fontSize: 11, margin: [58, 14, 58, 0] }),
    content: [
      { text: 'Yeshúa la Torá Viviente, Ministerio Judío Mesiánico', fontSize: 12, margin: [0, 0, 0, 8] },
      titulo(cabeza, { fontSize: 27, margin: [0, 0, 0, 16] }),
      ...juntar([...caja.children]),
      ...(yaFirmado ? [] : [{ unbreakable: true, margin: [0, 18, 0, 0], stack: [
        { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 496, y2: 0, lineWidth: 3, lineColor: AZUL }], margin: [0, 0, 0, 10] },
        { text: 'Yohanan ben Israel compañero de labores en Adonai Yeshúa Melej Hamashiaj', bold: true },
        { text: 'https://biblioteca-mesianica.vercel.app/', link: 'https://biblioteca-mesianica.vercel.app/', color: AZUL }] }]),
    ],
  };
  const blob = await new Promise((ok, mal) => { try { window.pdfMake.createPdf(doc, null, fuentes, vfs).getBlob(ok); } catch (x) { mal(x); } });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${e.titulo.replace(/[^\p{L}\p{N} .-]+/gu, '').replace(/\s+/g, ' ').trim().slice(0, 120)}.pdf`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
