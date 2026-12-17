import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const DIAS = 7;
const clave = () => process.env.PANEL_CLAVE || '';
export const claveLista = () => clave().length >= 10;
const hash = s => createHash('sha256').update(String(s)).digest();
const iguales = (a, b) => timingSafeEqual(hash(a), hash(b));
const firma = vence => createHmac('sha256', hash(`januka-panel:${clave()}`)).update(String(vence)).digest('hex');

export const claveCorrecta = c => claveLista() && typeof c === 'string' && iguales(c, clave());

const galleta = (valor, segundos) => `panel=${valor}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${segundos}`;
export function abrirSesion() {
  const vence = Date.now() + DIAS * 864e5;
  return galleta(`${vence}.${firma(vence)}`, DIAS * 86400);
}
export const cerrarSesion = () => galleta('', 0);

export function esAdmin(request) {
  if (!claveLista()) return false;
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)panel=(\d+)\.([0-9a-f]{64})(?:;|$)/);
  return !!m && Number(m[1]) > Date.now() && iguales(m[2], firma(m[1]));
}

// Solo se aceptan cambios que salgan de la propia página
export function mismoSitio(request) {
  const o = request.headers.get('origin');
  if (!o) return false;
  try { return new URL(o).host === (request.headers.get('x-forwarded-host') || request.headers.get('host')); } catch { return false; }
}

export const responder = (datos, estado = 200, cabeceras = {}) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cabeceras } });
