// Formato sencillo de los estudios:
//   ## Título    ### Subtítulo    > Cita de la Palabra    - Punto de lista    1. Punto numerado    **negrita**
const escapar = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function linea(s) {
  return escapar(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/https?:\/\/[^\s<]+[^\s<.,;:)]/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`)
    .replace(/[\u0590-\u05FF\uFB1D-\uFB4F]+(?:[ \u05BE]+[\u0590-\u05FF\uFB1D-\uFB4F]+)*/g, h => `<span class="he" lang="he" dir="rtl">${h}</span>`);
}

export function aHtml(texto) {
  const partes = [];
  let lista = [];
  const cerrar = () => { if (lista.length) partes.push(`<ul>${lista.join('')}</ul>`); lista = []; };
  // Un título, cita o punto empieza bloque nuevo aunque no tenga línea en blanco antes
  const bloques = String(texto).replace(/\r/g, '').replace(/\u0648/g, '\u05D5').replace(/\n(?=(#{2,3}|>|-|\d{1,2}\.) )/g, '\n\n').replace(/^(#{2,3} .*)\n(?!\n)/gm, '$1\n\n').split(/\n\s*\n/);
  for (const bruto of bloques) {
    const b = bruto.trim();
    if (!b) continue;
    let m;
    if (b.startsWith('- ')) { lista.push(`<li>${linea(b.slice(2)).replace(/\n/g, '<br>')}</li>`); continue; }
    cerrar();
    const con = s => linea(s).replace(/\n/g, '<br>');
    if (b.startsWith('### ')) partes.push(`<h3>${con(b.slice(4))}</h3>`);
    else if (b.startsWith('## ')) partes.push(`<h2>${con(b.slice(3))}</h2>`);
    else if (b.startsWith('> ')) partes.push(`<blockquote>${con(b.slice(2))}</blockquote>`);
    else if (/^(---+|___+)$/.test(b)) partes.push('<hr>');
    else if ((m = b.match(/^(\d{1,2}\.) ([\s\S]+)$/))) partes.push(`<p class="numerado"><b>${m[1]}</b><span>${con(m[2])}</span></p>`);
    else partes.push(`<p>${con(b)}</p>`);
  }
  cerrar();
  return partes.join('\n');
}

export const aTexto = t => String(t).replace(/\u0648/g, '\u05D5').replace(/^#{2,3} /gm, '').replace(/^> /gm, '').replace(/^- /gm, '• ').replace(/\*\*/g, '');

// Texto corrido pegado o de un archivo .txt
export function desdeTexto(t) {
  t = t.replace(/\r/g, '').replace(/^\uFEFF/, '').replace(/^[ \t]*[•·▪] */gm, '- ').replace(/^[_\-=]{4,}$/gm, '').replace(/^# /gm, '## ');
  if (!/\n\s*\n/.test(t.trim())) t = t.replace(/\n/g, '\n\n');
  return t.replace(/\n{3,}/g, '\n\n').trim();
}

// Contenido con formato (Word, página web o archivo .html)
export function desdeHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,head,nav,button,svg,img,iframe,form,title').forEach(e => e.remove());
  const salida = [];
  const limpio = s => s.replace(/[\s\u00a0]+/g, ' ').trim();
  const negrita = e => /^(B|STRONG)$/.test(e.tagName) && !/font-weight:\s*(normal|400)/.test(e.getAttribute('style') || '');
  const enLinea = nodo => {
    let s = '';
    nodo.childNodes.forEach(h => {
      if (h.nodeType === 3) s += h.nodeValue.replace(/\s+/g, ' ');
      else if (h.nodeType === 1) {
        if (h.tagName === 'BR') { s += '\n'; return; }
        if (/^(UL|OL|TABLE)$/.test(h.tagName)) return;
        const x = enLinea(h);
        s += negrita(h) && x.trim() && !x.includes('**') ? x.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3') : x;
      }
    });
    return s.replace(/\*\*\*\*/g, '');
  };
  const linea = e => enLinea(e).replace(/[ \u00a0\t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
  const sinNegrita = s => s.replace(/\*\*/g, '');
  const poner = s => { if (s && !/^[_\-=\s]{3,}$/.test(s)) salida.push(s); };
  const bloque = 'P,DIV,H1,H2,H3,H4,H5,H6,UL,OL,TABLE,BLOCKQUOTE,SECTION,ARTICLE,MAIN,HEADER,FOOTER,DETAILS,FIGURE,HR';
  const recorrer = nodo => {
    let suelto = null;
    const cerrar = () => { if (suelto) { poner(linea(suelto)); suelto = null; } };
    [...nodo.childNodes].forEach(h => {
      if (h.nodeType === 8) return;
      const esBloque = h.nodeType === 1 && (h.matches(bloque) || h.querySelector?.(bloque));
      if (!esBloque) { suelto ??= doc.createElement('p'); suelto.append(h.cloneNode(true)); return; }
      cerrar();
      const t = h.tagName;
      if (/^H[1-3]$/.test(t)) { const s = sinNegrita(limpio(linea(h))); if (s) poner((t === 'H3' ? '### ' : '## ') + s); }
      else if (/^H[4-6]$/.test(t)) { const s = sinNegrita(limpio(linea(h))); if (s) poner('### ' + s); }
      else if (t === 'P') parrafo(h);
      else if (t === 'UL' || t === 'OL') listar(h, t === 'OL');
      else if (t === 'TABLE') tabla(h);
      else if (t === 'BLOCKQUOTE') { const s = limpio(linea(h)); if (s) poner('> ' + s); }
      else if (t !== 'HR') recorrer(h);
    });
    cerrar();
  };
  const parrafo = p => {
    let s = linea(p);
    const word = /MsoList/i.test(p.className) || /mso-list/i.test(p.getAttribute('style') || '');
    if (word || /^[•·▪§]\s/.test(s)) {
      s = s.replace(/^[•·▪§o]\s+/, '');
      return poner(/^\d{1,2}[.)]\s/.test(s) ? s.replace(/^(\d+)[.)]\s+/, '$1. ') : '- ' + s);
    }
    const todo = s.match(/^\*\*([^*\n]+)\*\*$/);
    if (todo && todo[1].length < 130 && !/[.,;:]$/.test(todo[1])) return poner('## ' + limpio(todo[1]));
    poner(s);
  };
  const listar = (l, num) => [...l.children].forEach((li, i) => {
    const s = linea(li).replace(/\n+/g, ' ');
    if (s) poner((num ? `${i + 1}. ` : '- ') + s);
    li.querySelectorAll(':scope > ul, :scope > ol').forEach(x => listar(x, x.tagName === 'OL'));
  });
  const tabla = t => {
    const filas = [...t.rows].map(r => [...r.cells].map(c => limpio(linea(c))));
    const cab = filas.length > 1 ? filas.shift().map(sinNegrita) : [];
    filas.forEach(f => f.forEach((c, i) => c && poner(cab[i] && f.length === cab.length ? `**${cab[i].replace(/:$/, '')}:** ${c}` : c)));
  };
  recorrer(doc.body);
  return salida.join('\n\n');
}
