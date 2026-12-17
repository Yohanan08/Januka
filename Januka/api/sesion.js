import { abrirSesion, cerrarSesion, claveCorrecta, claveLista, mismoSitio, responder } from './_sesion.js';

export async function POST(request) {
  if (!mismoSitio(request)) return responder({ error: 'Entre desde la página del panel.' }, 403);
  if (!claveLista()) return responder({ error: 'Falta crear la clave del panel en Vercel: variable PANEL_CLAVE, de 10 caracteres o más. Después haga Redeploy.' }, 503);
  const datos = await request.json().catch(() => null);
  if (!claveCorrecta(datos?.clave)) {
    await new Promise(r => setTimeout(r, 1500)); // frena a quien intente adivinar
    return responder({ error: 'La clave no es correcta.' }, 401);
  }
  return responder({ ok: true }, 200, { 'Set-Cookie': abrirSesion() });
}

export async function DELETE(request) {
  if (!mismoSitio(request)) return responder({ error: 'Entre desde la página del panel.' }, 403);
  return responder({ ok: true }, 200, { 'Set-Cookie': cerrarSesion() });
}
