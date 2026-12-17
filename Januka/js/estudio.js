import { reloj, letra, traerEstudios, aviso } from './comun.js';
import { aHtml, aTexto } from './formato.js';
reloj(); letra();
const $ = id => document.getElementById(id);
const id = new URLSearchParams(location.search).get('e');
try {
  const lista = await traerEstudios();
  const i = lista.findIndex(e => e.id === id);
  if (i < 0) {
    $('titulo').textContent = 'Este estudio no está disponible';
    $('cuerpo').innerHTML = '<p>Puede que haya cambiado de lugar. Búsquelo en la lista de todos los estudios.</p><p><a class="boton" href="./">Ver todos los estudios</a></p>';
  } else {
    const e = lista[i];
    document.title = `${e.titulo} | Januká`;
    $('titulo').textContent = e.titulo;
    $('cuerpo').innerHTML = aHtml(e.contenido);
    const url = location.href.split('#')[0];
    const c = encodeURIComponent;
    $('wa').href = `https://wa.me/?text=${c(`*${e.titulo}*\n\n${url}\n\n_Januká - Yeshúa la Torá Viviente_`)}`;
    $('tg').href = `https://t.me/share/url?url=${c(url)}&text=${c(e.titulo)}`;
    $('fb').href = `https://www.facebook.com/sharer/sharer.php?u=${c(url)}`;
    const copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); aviso(ok); } catch { aviso('No se pudo copiar en este navegador.'); } };
    $('enlace').onclick = () => copiar(url, 'Enlace copiado');
    $('texto').onclick = () => copiar(`${e.titulo}\n\n${aTexto(e.contenido)}\n\nJanuká - Yeshúa la Torá Viviente\n${url}`, 'Texto copiado. Ya lo puede pegar.');
    document.querySelectorAll('[data-pdf]').forEach(b => {
      b.onclick = async () => {
        const n = b.textContent; b.disabled = true; b.textContent = 'Preparando el PDF…';
        try { const { descargarPdf } = await import('./pdf.js'); await descargarPdf(e); aviso('PDF descargado. Búsquelo en sus descargas.'); }
        catch (x) { console.error(x); aviso('No se pudo crear el PDF. Revise su conexión e intente de nuevo.'); }
        b.disabled = false; b.textContent = n;
      };
    });
    $('bajar').hidden = false;
    $('compartir').hidden = false;
    const vecino = (n, t) => {
      if (!lista[n]) return;
      const a = document.createElement('a');
      a.href = `estudio.html?e=${c(lista[n].id)}`;
      const s = document.createElement('span'); s.textContent = t;
      a.append(s, lista[n].titulo); $('seguir').append(a);
    };
    vecino(i + 1, 'Estudio siguiente'); vecino(i - 1, 'Estudio anterior');
  }
} catch {
  $('titulo').textContent = 'No se pudo cargar el estudio';
  $('cuerpo').innerHTML = '<p>Revise su conexión a internet y vuelva a abrir la página.</p>';
}
