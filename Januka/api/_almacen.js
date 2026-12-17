import { readFileSync } from 'node:fs';
import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';

const ARCHIVO = 'januka/estudios.json';
// Los 11 estudios originales: se usan mientras no se haya guardado nada desde el panel
const originales = () => JSON.parse(readFileSync(new URL('../datos/estudios.json', import.meta.url), 'utf8'));
export const hayAlmacen = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

async function bajar(useCache) {
  const r = await get(ARCHIVO, { access: 'private', useCache });
  return r && r.stream ? JSON.parse(await new Response(r.stream).text()) : null;
}

export async function leerPublico() {
  return (hayAlmacen() && await bajar(true)) || originales();
}

// Lectura para el panel: siempre la última versión
export async function leerActual() {
  if (!hayAlmacen()) return { lista: originales(), etag: null };
  let etag;
  try { etag = (await head(ARCHIVO)).etag; } catch (e) {
    if (e instanceof BlobNotFoundError) return { lista: originales(), etag: null };
    throw e;
  }
  const lista = await bajar(false);
  if (!lista) throw new Error('No se pudo leer la lista guardada');
  return { lista, etag };
}

// Aplica un cambio; si alguien guardó al mismo tiempo, vuelve a leer y lo intenta otra vez
export async function cambiar(fn) {
  for (let intento = 0; ; intento++) {
    const { lista, etag } = await leerActual();
    const nueva = fn(lista);
    try {
      await put(ARCHIVO, JSON.stringify(nueva), {
        access: 'private', contentType: 'application/json', addRandomSuffix: false, cacheControlMaxAge: 60,
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      });
      return nueva;
    } catch (e) {
      if (!(e instanceof BlobPreconditionFailedError) || intento >= 2) throw e;
    }
  }
}
