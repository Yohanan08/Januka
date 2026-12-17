import { aviso } from './comun.js';
import { aHtml, desdeHtml, desdeTexto } from './formato.js';
const $ = id => document.getElementById(id);
const area = $('contenido-estudio');
let estudios = [], editando = null, guardado = '';

function ver(cual) {
  for (const v of ['entrada', 'inicio', 'editor']) $(v).hidden = v !== cual;
  $('error').hidden = true; scrollTo(0, 0);
}
function fallo(t) { $('error').textContent = t; $('error').hidden = false; $('error').scrollIntoView({ block: 'center' }); }
async function pedir(dir, metodo = 'GET', datos) {
  let r;
  try {
    r = await fetch(dir, { method: metodo, headers: datos ? { 'Content-Type': 'application/json' } : {}, body: datos && JSON.stringify(datos), cache: 'no-store' });
  } catch { throw new Error('No hay conexión a internet. Intente de nuevo.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    const e = new Error(j?.error || 'El panel solo funciona en la página ya publicada en Vercel.');
    e.codigo = r.status; throw e;
  }
  return j;
}
function manejar(e) {
  if (e.codigo === 401 && $('editor').hidden) { ver('entrada'); return; }
  fallo(e.codigo === 401 ? 'Su sesión se venció. Copie el texto, vuelva a abrir el panel y entre de nuevo.' : e.message);
}

async function cargar() { estudios = await pedir('/api/estudios?panel=1'); pintar(); ver('inicio'); }
function pintar() {
  $('filas').replaceChildren(...estudios.map((e, i) => {
    const li = document.createElement('li');
    const t = document.createElement('strong'); t.textContent = `${i + 1}. ${e.titulo}`;
    const d = document.createElement('div'); d.className = 'botones';
    const b = (n, f, off) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'boton claro'; x.textContent = n; x.disabled = !!off; x.setAttribute('aria-label', `${n}: ${e.titulo}`); x.onclick = f; d.append(x); };
    b('Editar', () => abrir(e));
    b('Mover arriba', () => accion({ accion: 'mover', id: e.id, paso: -1 }), i === 0);
    b('Mover abajo', () => accion({ accion: 'mover', id: e.id, paso: 1 }), i === estudios.length - 1);
    b('Borrar', () => { if (confirm(`¿Borrar "${e.titulo}"? No se puede recuperar.`)) accion({ accion: 'borrar', id: e.id }, 'Estudio borrado'); });
    li.append(t, d); return li;
  }));
}
async function accion(datos, ok) {
  $('filas').querySelectorAll('button').forEach(b => { b.disabled = true; });
  try { estudios = await pedir('/api/estudios', 'POST', datos); $('error').hidden = true; if (ok) aviso(ok); } catch (e) { manejar(e); }
  pintar();
}

const foto = () => $('titulo').value + '\n' + area.value;
function abrir(e) {
  editando = e?.id || null;
  $('etitulo').textContent = e ? 'Editar estudio' : 'Subir estudio nuevo';
  $('publicar').textContent = e ? 'Guardar cambios' : 'Publicar estudio';
  $('titulo').value = e?.titulo || ''; area.value = e?.contenido || ''; $('archivo').value = '';
  guardado = foto(); vista(); ver('editor'); $('titulo').focus();
}
const hayCambios = () => !$('editor').hidden && foto() !== guardado;
addEventListener('beforeunload', e => { if (hayCambios()) e.preventDefault(); });
function vista() { $('vista').innerHTML = area.value.trim() ? aHtml(area.value) : '<p>Aquí aparecerá el estudio.</p>'; }
area.addEventListener('input', vista);

function insertar(t) {
  area.focus();
  const [a, b] = [area.selectionStart, area.selectionEnd];
  area.setRangeText(t, a, b, 'end'); vista();
}
// Al pegar desde Word o una página se conservan títulos, listas y negritas
area.addEventListener('paste', ev => {
  const h = ev.clipboardData.getData('text/html');
  if (!h || !/<(p|h[1-6]|li|table|blockquote)\b/i.test(h)) return;
  const t = desdeHtml(h); if (!t) return;
  ev.preventDefault();
  const antes = area.value.slice(0, area.selectionStart);
  insertar((antes.trim() && !/\n\s*\n$/.test(antes) ? '\n\n' : '') + t);
});
$('herramientas').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const v = area.value, a = area.selectionStart, z = area.selectionEnd;
  if ('negrita' in b.dataset) {
    if (a === z) { aviso('Primero seleccione las palabras que van en negrita.'); return; }
    insertar(`**${v.slice(a, z).trim()}**`); return;
  }
  const ini = v.lastIndexOf('\n', a - 1) + 1;
  let fin = v.indexOf('\n', a); if (fin < 0) fin = v.length;
  const l = v.slice(ini, fin), p = b.dataset.pone, sin = l.replace(/^(#{2,3}|>|-) /, '');
  area.setRangeText(l.startsWith(p) ? sin : p + sin, ini, fin, 'end'); area.focus(); vista();
};

$('archivo').onchange = async () => {
  const f = $('archivo').files[0]; if (!f) return;
  if (area.value.trim() && !confirm('El cuadro ya tiene texto. ¿Reemplazarlo con el archivo?')) { $('archivo').value = ''; return; }
  try {
    const ext = f.name.split('.').pop().toLowerCase();
    let t;
    if (ext === 'docx') t = desdeHtml((await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() })).value);
    else if (/^html?$/.test(ext)) t = desdeHtml(await f.text());
    else if (/^(txt|md)$/.test(ext)) t = desdeTexto(await f.text());
    else throw 0;
    if (!t) throw 0;
    if (!$('titulo').value.trim()) {
      const m = t.match(/^#{2,3} (.+)(\n+|$)/);
      $('titulo').value = (m ? m[1] : f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')).slice(0, 200);
      if (m) t = t.slice(m[0].length);
    }
    area.value = t; vista(); $('error').hidden = true; aviso('Archivo cargado. Revíselo y publíquelo.');
  } catch { fallo('No se pudo leer ese archivo. Use Word (.docx), .txt o .html, o copie y pegue el texto.'); }
};

$('editor').onsubmit = async ev => {
  ev.preventDefault();
  const b = $('publicar'), n = b.textContent, era = editando; b.disabled = true; b.textContent = 'Guardando…';
  try {
    estudios = await pedir('/api/estudios', 'POST', { accion: 'guardar', id: editando, titulo: $('titulo').value, contenido: area.value });
    pintar(); ver('inicio');
    aviso(era ? 'Cambios guardados. Se verán en la página en unos 5 minutos.' : 'Estudio publicado. Se verá en la página en unos 5 minutos.');
  } catch (e) { manejar(e); }
  b.disabled = false; b.textContent = n;
};
$('cancelar').onclick = () => { if (!hayCambios() || confirm('¿Salir sin guardar los cambios?')) { guardado = foto(); ver('inicio'); } };
$('nuevo').onclick = () => abrir(null);
$('copia').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(estudios, null, 1)], { type: 'application/json' }));
  a.download = 'estudios.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('salir').onclick = async () => { try { await pedir('/api/sesion', 'DELETE'); ver('entrada'); } catch (e) { manejar(e); } };
$('entrada').onsubmit = async ev => {
  ev.preventDefault();
  try { await pedir('/api/sesion', 'POST', { clave: $('clave').value }); $('clave').value = ''; await cargar(); } catch (e) { fallo(e.message); }
};
cargar().catch(e => { ver('entrada'); if (e.codigo !== 401) fallo(e.message); });
