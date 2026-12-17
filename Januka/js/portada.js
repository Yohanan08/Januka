import { reloj, letra, traerEstudios } from './comun.js';
reloj(); letra();
const lista = document.getElementById('lista');
try {
  const estudios = await traerEstudios();
  lista.replaceChildren(...estudios.map((e, i) => {
    const li = document.createElement('li');
    li.innerHTML = '<a><span class="num"></span><h3></h3><span class="boton">Leer</span></a>';
    li.firstChild.href = `estudio.html?e=${encodeURIComponent(e.id)}`;
    li.querySelector('.num').textContent = i + 1;
    li.querySelector('h3').textContent = e.titulo;
    return li;
  }));
} catch {
  lista.innerHTML = '<li class="mensaje">No se pudieron cargar los estudios. Revise su conexión a internet y vuelva a abrir la página.</li>';
}
