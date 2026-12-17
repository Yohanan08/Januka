import { esAdmin, mismoSitio, responder } from './_sesion.js';
import { cambiar, hayAlmacen, leerActual, leerPublico } from './_almacen.js';

class Aviso extends Error {}

export async function GET(request) {
  const panel = new URL(request.url, 'http://local').searchParams.has('panel');
  try {
    if (panel) {
      if (!esAdmin(request)) return responder({ error: 'Entre con su clave.' }, 401);
      return responder((await leerActual()).lista);
    }
    return responder(await leerPublico(), 200, { 'Cache-Control': 'public, max-age=0, s-maxage=300' });
  } catch (e) {
    console.error(e);
    return responder({ error: 'No se pudieron leer los estudios guardados. En Vercel, revise que el almacén Blob sea Private y esté conectado a este proyecto.' }, 503);
  }
}

export async function POST(request) {
  if (!mismoSitio(request)) return responder({ error: 'Entre desde la página del panel.' }, 403);
  if (!esAdmin(request)) return responder({ error: 'Entre con su clave.' }, 401);
  if (!hayAlmacen()) return responder({ error: 'Falta conectar el almacén en Vercel: Storage, Create, Blob (Private). Después haga Redeploy.' }, 503);
  const d = await request.json().catch(() => null);
  try {
    return responder(await cambiar(lista => aplicar(lista, d || {})));
  } catch (e) {
    if (e instanceof Aviso) return responder({ error: e.message }, 400);
    console.error(e);
    return responder({ error: 'No se pudo guardar. Intente otra vez; si sigue igual, revise en Vercel que el almacén Blob sea Private y esté conectado a este proyecto.' }, 502);
  }
}

function aplicar(lista, d) {
  const i = lista.findIndex(e => e.id === d.id);
  if (d.accion === 'guardar') {
    const titulo = String(d.titulo || '').replace(/\s+/g, ' ').trim();
    const contenido = String(d.contenido || '').trim();
    if (!titulo || titulo.length > 200) throw new Aviso('Escriba un título de hasta 200 letras.');
    if (!contenido) throw new Aviso('El estudio no tiene texto.');
    if (contenido.length > 300000) throw new Aviso('El estudio es demasiado largo. Divídalo en dos.');
    if (d.id) {
      if (i < 0) throw new Aviso('Ese estudio ya no existe.');
      return lista.map((e, n) => (n === i ? { ...e, titulo, contenido } : e));
    }
    return [...lista, { id: nuevoId(titulo, lista), titulo, contenido }];
  }
  if (i < 0) throw new Aviso('Ese estudio ya no existe.');
  if (d.accion === 'borrar') return lista.filter((_, n) => n !== i);
  if (d.accion === 'mover') {
    const j = i + (d.paso === -1 ? -1 : 1);
    if (j < 0 || j >= lista.length) return lista;
    const l = [...lista]; [l[i], l[j]] = [l[j], l[i]]; return l;
  }
  throw new Aviso('Acción desconocida.');
}

function nuevoId(titulo, lista) {
  const base = titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'estudio';
  let id = base;
  for (let n = 2; lista.some(e => e.id === id); n++) id = `${base}-${n}`;
  return id;
}
