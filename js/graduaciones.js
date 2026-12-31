const $ = (s) => document.querySelector(s);
const crear = (etiqueta, datos = {}) => Object.assign(document.createElement(etiqueta), datos);
const plano = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const plural = (n, palabra) => `${n} ${palabra}${n === 1 ? '' : 's'}`;
const esFoto = (r) => Boolean(r.foto);

// Lista de álbumes
const cuantos = (album) => {
  const fotos = album.recuerdos.filter(esFoto).length;
  const videos = album.recuerdos.length - fotos;
  return [fotos && plural(fotos, 'foto'), videos && plural(videos, 'video')].filter(Boolean).join(' y ');
};
const pintarLista = () => {
  const busca = plano($('#buscar').value.trim());
  const hallados = ALBUMES.filter((a) => plano(`${a.titulo} ${a.detalle}`).includes(busca));
  $('.albumes__lista').replaceChildren(...hallados.map((a) => {
    const tarjeta = crear('a', { className: 'album', href: `#${a.id}` });
    const marco = crear('span', { className: 'album__foto' });
    marco.append(crear('img', { src: `${a.carpeta}/${a.portada}`, alt: '', loading: 'lazy' }));
    tarjeta.append(marco, crear('h2', { textContent: a.titulo }), crear('p', { textContent: a.detalle }), crear('p', { textContent: cuantos(a) }));
    return tarjeta;
  }));
  $('#sin-resultados').textContent = hallados.length ? '' : 'No encontramos ese álbum. Prueba con otra escuela o generación.';
};
$('#buscar').addEventListener('input', pintarLista);

// Álbum abierto
let album;
let visibles = [];
const filtros = [...document.querySelectorAll('.filtros button')];
const pintarAlbum = (tipo) => {
  filtros.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tipo === tipo));
  visibles = album.recuerdos.filter((r) => tipo === 'todo' || esFoto(r) === (tipo === 'foto'));
  $('.recuerdos').replaceChildren(...visibles.map((r, i) => {
    const boton = crear('button', { type: 'button', className: esFoto(r) ? '' : 'es-video', onclick: () => abrir(i) });
    boton.setAttribute('aria-label', `${esFoto(r) ? 'Ver foto' : 'Ver video'} ${i + 1} de ${visibles.length}`);
    boton.append(crear('img', { src: `${album.carpeta}/${r.foto || r.portada}`, alt: '', loading: 'lazy' }));
    return boton;
  }));
};
filtros.forEach((b) => b.addEventListener('click', () => pintarAlbum(b.dataset.tipo)));

// Visor
const visor = $('.visor');
const medio = $('.visor__medio');
let actual = 0;
const mostrar = (i) => {
  actual = (i + visibles.length) % visibles.length;
  const r = visibles[actual];
  const archivo = r.youtube ? '' : `${album.carpeta}/${r.foto || r.video}`;
  let pieza;
  if (r.foto) pieza = crear('img', { src: archivo, alt: `Foto ${actual + 1} de ${album.titulo}` });
  else if (r.video) pieza = crear('video', { src: archivo, controls: true, playsInline: true, poster: `${album.carpeta}/${r.portada}` });
  else pieza = crear('iframe', { src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(r.youtube)}`, title: `Video de ${album.titulo}`, allow: 'fullscreen; encrypted-media; picture-in-picture', referrerPolicy: 'strict-origin-when-cross-origin' });
  medio.replaceChildren(pieza);
  $('.visor__cuenta').textContent = `${actual + 1} de ${visibles.length}`;
  $('.visor__descarga').style.visibility = archivo ? '' : 'hidden';
  $('.visor__descarga').href = archivo;
};
const abrir = (i) => { mostrar(i); visor.showModal(); };
const acciones = { cerrar: () => visor.close(), anterior: () => mostrar(actual - 1), siguiente: () => mostrar(actual + 1) };
visor.addEventListener('click', (e) => acciones[e.target.dataset.visor]?.());
visor.addEventListener('close', () => medio.replaceChildren());
visor.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'VIDEO') return;
  if (e.key === 'ArrowLeft') acciones.anterior();
  if (e.key === 'ArrowRight') acciones.siguiente();
});
let inicioX;
medio.addEventListener('touchstart', (e) => { inicioX = e.touches.length === 1 && e.target.tagName === 'IMG' ? e.touches[0].clientX : null; }, { passive: true });
medio.addEventListener('touchend', (e) => {
  if (inicioX == null) return;
  const paso = e.changedTouches[0].clientX - inicioX;
  if (Math.abs(paso) > 50) mostrar(actual + (paso < 0 ? 1 : -1));
});

// Cada álbum tiene su enlace: graduaciones.html#id
const ruta = (e) => {
  if (visor.open) visor.close();
  album = ALBUMES.find((a) => a.id === location.hash.slice(1));
  $('#vista-lista').hidden = Boolean(album);
  $('#vista-album').hidden = !album;
  if (album) {
    $('#vista-album h1').textContent = album.titulo;
    $('#vista-album .albumes__intro').textContent = album.detalle;
    pintarAlbum('todo');
  }
  if (e) {
    scrollTo({ top: 0, behavior: 'instant' });
    $(album ? '#vista-album h1' : '#vista-lista h1').focus({ preventScroll: true });
  }
};
addEventListener('hashchange', ruta);
pintarLista();
ruta();
