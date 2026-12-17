// Reloj de Yerushaláyim (incluye el cambio de horario de verano de Israel)
const zona = 'Asia/Jerusalem';
const fHora = new Intl.DateTimeFormat('en-US', { timeZone: zona, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
const fFecha = new Intl.DateTimeFormat('es-CO', { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export function reloj() {
  const h = document.querySelector('[data-hora]'), f = document.querySelector('[data-fecha]');
  const poner = () => {
    const a = new Date();
    if (h) h.textContent = fHora.format(a).replace(/\s?AM/, ' a. m.').replace(/\s?PM/, ' p. m.');
    if (f) f.textContent = fFecha.format(a);
  };
  poner();
  setInterval(poner, 1000);
}

// Tamaño de letra, se recuerda en cada aparato
const pasos = [0.85, 1, 1.15, 1.3, 1.5];
export function letra() {
  let i = 1;
  try { const g = parseInt(localStorage.getItem('letra'), 10); if (g >= 0 && g < pasos.length) i = g; } catch {}
  const menos = document.querySelector('[data-menos]'), mas = document.querySelector('[data-mas]');
  const poner = () => {
    document.documentElement.style.setProperty('--zoom', pasos[i]);
    menos.disabled = i === 0; mas.disabled = i === pasos.length - 1;
    try { localStorage.setItem('letra', i); } catch {}
  };
  menos.onclick = () => { i--; poner(); };
  mas.onclick = () => { i++; poner(); };
  poner();
}

export async function traerEstudios() {
  for (const dir of ['/api/estudios', 'datos/estudios.json']) {
    try {
      const r = await fetch(dir);
      if (r.ok) { const l = await r.json(); if (Array.isArray(l)) return l; }
    } catch {}
  }
  throw new Error('sin estudios');
}

let reloj2;
export function aviso(t) {
  let a = document.querySelector('.aviso');
  if (!a) { a = document.createElement('div'); a.className = 'aviso'; a.setAttribute('role', 'status'); document.body.append(a); }
  a.textContent = t; a.hidden = false;
  clearTimeout(reloj2); reloj2 = setTimeout(() => { a.hidden = true; }, 4500);
}
