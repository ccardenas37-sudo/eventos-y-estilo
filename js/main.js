// Menú en celular
const botonMenu = document.querySelector('.menu__boton');
const enlaces = document.querySelector('.menu__enlaces');
if (botonMenu) {
  const abrir = (si) => {
    enlaces.classList.toggle('abierto', si);
    botonMenu.setAttribute('aria-expanded', si);
  };
  botonMenu.addEventListener('click', () => abrir(!enlaces.classList.contains('abierto')));
  enlaces.addEventListener('click', () => abrir(false));
}

// Celebraciones: cambia la foto al pasar el cursor, tocar o usar las flechas
const opciones = [...document.querySelectorAll('.opciones button')];
const elegir = (opcion) => {
  opciones.forEach((o) => {
    const activa = o === opcion;
    o.setAttribute('aria-selected', activa);
    o.tabIndex = activa ? 0 : -1;
    document.getElementById(o.getAttribute('aria-controls')).classList.toggle('activa', activa);
  });
};
opciones.forEach((o, i) => {
  o.addEventListener('mouseenter', () => elegir(o));
  o.addEventListener('click', () => elegir(o));
  o.addEventListener('keydown', (e) => {
    const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    const otra = opciones[(i + paso + opciones.length) % opciones.length];
    elegir(otra);
    otra.focus();
  });
});

// Formulario
const formulario = document.querySelector('#formulario');
if (formulario) {
  formulario.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { destino } = formulario.dataset;
    const boton = formulario.querySelector('button');
    const error = formulario.querySelector('.error');
    error.hidden = true;
    boton.disabled = true;
    try {
      if (destino) {
        const r = await fetch(destino, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(formulario),
        });
        if (!r.ok) throw new Error(r.status);
      } else {
        const d = Datos.leer();
        d.solicitudes.unshift({ ...Object.fromEntries(new FormData(formulario)), id: Datos.id(), estado: 'Nueva' });
        if (!Datos.guardar(d)) throw new Error('Sin almacenamiento');
      }
      location.href = 'enviada.html';
    } catch {
      error.hidden = false;
      boton.disabled = false;
    }
  });
}
