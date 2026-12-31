const $ = (s, en = document) => en.querySelector(s);
let D = Datos.leer();
const guardar = () => { if (!Datos.guardar(D)) avisar('Este navegador no permite guardar. Los cambios se perderán al cerrar.'); };

// Plantillas: todo valor se escapa, salvo el HTML creado con h``
class Html { constructor(t) { this.t = t; } toString() { return this.t; } }
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pieza = (v) => (Array.isArray(v) ? v.map(pieza).join('') : v instanceof Html ? v.t : v === false || v == null ? '' : esc(v));
const h = (t, ...v) => new Html(t.reduce((s, p, i) => s + pieza(v[i - 1]) + p));

// Formatos
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const aFecha = (s) => new Date(`${s}T12:00:00`);
const sumar = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); };
const hoy = () => iso(new Date());
const corta = (s) => { if (!s) return 'Sin fecha'; const [a, m, d] = s.split('-'); return `${d} ${MESES[m - 1].slice(0, 3)} ${a}`; };
const larga = (s) => { const [a, m, d] = s.split('-'); return `${+d} de ${MESES[m - 1]} de ${a}`; };
const dinero = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: D.ajustes.moneda, currencyDisplay: 'narrowSymbol', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
const plural = (n, uno, varios) => (n === 1 ? uno : varios);

// Catálogos y relaciones
const TIPOS = { Bodas: ['Boda', 'bodas'], 'XV años': ['XV años', 'xv'], Cumpleaños: ['Cumpleaños', 'cumpleanos'], Empresariales: ['Empresarial', 'empresariales'], Graduaciones: ['Graduación', 'graduaciones'], Sociales: ['Social', 'sociales'] };
const FUERTES = ['Confirmado', 'Activo', 'Aceptada', 'Completada', 'Nueva', 'Realizado'];
const buscar = (lista, id) => D[lista].find((x) => x.id === id);
const nombreCliente = (id) => buscar('clientes', id)?.nombre ?? 'Sin cliente';
const nombreEvento = (e) => (e ? `${TIPOS[e.tipo]?.[0] ?? e.tipo} · ${nombreCliente(e.clienteId)}` : 'General');
const porFecha = (a, b) => (a.fecha || '9').localeCompare(b.fecha || '9');
const eventos = () => [...D.eventos].sort(porFecha);
const proximos = () => eventos().filter((e) => e.fecha >= hoy() && !['Cancelado', 'Realizado'].includes(e.estado));
const importe = (q) => {
  const suma = q.conceptos.reduce((s, c) => s + c.cantidad * c.precio, 0);
  const base = Math.max(0, suma - q.descuento);
  return { suma, iva: base * q.iva / 100, total: base * (1 + q.iva / 100) };
};
const horario = (e) => [e.inicio && (e.fin ? `${e.inicio} a ${e.fin}` : e.inicio), e.montaje && `Montaje ${e.montaje}`].filter(Boolean).join(' · ') || 'Horario por definir';
const lugar = (e) => `${e.lugar || 'Lugar por definir'} · ${e.invitados ? `${e.invitados} invitados` : 'invitados por definir'}`;

// Piezas de interfaz
const boton = (texto, accion, id = '', clase = '') => h`<button type="button" class="boton ${clase}" data-a="${accion}" data-id="${id}">${texto}</button>`;
const pastilla = (e) => h`<span class="pastilla ${FUERTES.includes(e) ? 'pastilla--fuerte' : ''}">${e}</span>`;
const cabeza = (titulo, ...acciones) => h`<div class="cabeza"><h1>${titulo}</h1><div class="acciones">${acciones}</div></div>`;
const tabla = (columnas, filas, vacio) => (filas.length
  ? h`<div class="tarjeta"><table><thead><tr>${columnas.map((c) => h`<th scope="col">${c}</th>`)}</tr></thead><tbody>${filas.map((f) => h`<tr class="${f.elegida ? 'elegida' : ''}">${f.celdas.map((c, i) => h`<td data-l="${columnas[i]}">${i === 0 && f.accion ? h`<button type="button" class="fila" data-a="${f.accion}" data-id="${f.id}">${c}</button>` : c}</td>`)}</tr>`)}</tbody></table></div>`
  : h`<div class="tarjeta"><p class="vacio">${vacio}</p></div>`);
let reloj;
const avisar = (t) => { const a = $('.aviso'); a.textContent = t; a.classList.add('visible'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('visible'), 4500); };

// Selección de cada apartado
const elegido = {};
const actual = (seccion, lista) => { const x = lista.find((i) => i.id === elegido[seccion]) ?? lista[0]; elegido[seccion] = x?.id; return x; };
let vista = 'mes';
let cursor;

const paginas = {
  inicio() {
    const prox = proximos();
    const nuevas = D.solicitudes.filter((s) => s.estado === 'Nueva');
    const cot = D.cotizaciones.filter((q) => ['Borrador', 'Enviada'].includes(q.estado)).length;
    const tareas = D.tareas.filter((t) => t.estado !== 'Completada').sort((a, b) => (a.limite || '9').localeCompare(b.limite || '9')).slice(0, 4);
    const e = prox[0];
    const cifra = (n, uno, varios, ir) => h`<a class="tarjeta" href="#${ir}"><strong>${n}</strong>${plural(n, uno, varios)}</a>`;
    return h`${cabeza(`Buen día, ${D.ajustes.nombre}`, boton('+ Nuevo evento', 'evento'))}
      ${e ? h`<button type="button" class="proxima" data-a="ver-evento" data-id="${e.id}"><img src="img/portada.jpg" alt=""><span>Próxima celebración</span><strong>${nombreEvento(e)}</strong><span>${larga(e.fecha)} · ${e.lugar || 'Lugar por definir'}</span></button>` : ''}
      <div class="cifras">${cifra(nuevas.length, 'Solicitud nueva', 'Solicitudes nuevas', 'solicitudes')}${cifra(prox.length, 'Evento próximo', 'Eventos próximos', 'eventos')}${cifra(cot, 'Cotización pendiente', 'Cotizaciones pendientes', 'cotizaciones')}${cifra(D.clientes.length, 'Cliente', 'Clientes', 'clientes')}</div>
      <div class="dos">${tabla(['Evento', 'Fecha', 'Estado'], prox.slice(0, 5).map((x) => ({ id: x.id, accion: 'ver-evento', celdas: [nombreEvento(x), corta(x.fecha), pastilla(x.estado)] })), 'No hay eventos próximos. Crea el primero con "+ Nuevo evento".')}
        <div class="tarjeta"><h2>Por hacer</h2>${nuevas.slice(0, 3).map((s) => h`<p>Responder solicitud de ${s.nombre}</p>`)}${tareas.map((t) => h`<p>${t.actividad}${t.limite ? ` · ${corta(t.limite)}` : ''}</p>`)}${!nuevas.length && !tareas.length ? h`<p>Todo al día.</p>` : ''}
          ${nuevas.length ? boton('Ver solicitud', 'ver-solicitud', nuevas[0].id) : boton('Ver tareas', 'ir', 'tareas')}</div></div>`;
  },
  solicitudes() {
    const s = actual('solicitudes', D.solicitudes);
    return h`${cabeza('Solicitudes')}<div class="dos">
      ${tabla(['Cliente', 'Evento', 'Fecha', 'Estado'], D.solicitudes.map((x) => ({ id: x.id, accion: 'elegir', elegida: x === s, celdas: [x.nombre, x.tipo, corta(x.fecha), pastilla(x.estado)] })), 'Aquí aparecerán las solicitudes del formulario "Planea tu evento".')}
      ${s ? h`<div class="tarjeta"><h2>${s.nombre}</h2><p>${s.correo}${s.telefono ? ` · ${s.telefono}` : ''}</p><p>Invitados: ${s.invitados || 'por definir'}</p><p>Ubicación: ${s.ubicacion || 'por definir'}</p>${s.servicios ? h`<p>Servicios: ${s.servicios}</p>` : ''}${s.presupuesto ? h`<p>Presupuesto: ${s.presupuesto}</p>` : ''}${s.comentarios ? h`<p>“${s.comentarios}”</p>` : ''}
        <div class="acciones">${s.estado !== 'Convertida' ? boton('Convertir en evento', 'convertir', s.id) : ''}${s.estado === 'Nueva' ? boton('Marcar contactada', 'contactada', s.id, 'boton--claro') : ''}${boton('Eliminar', 'borrar-solicitud', s.id, 'boton--texto')}</div></div>` : ''}</div>`;
  },
  clientes() {
    const c = actual('clientes', D.clientes);
    const historial = c && [
      ...D.solicitudes.filter((s) => s.correo === c.correo).map((s) => `Solicitud ${s.estado.toLowerCase()} · ${s.tipo}`),
      ...D.cotizaciones.filter((q) => q.clienteId === c.id).map((q) => `${q.folio} · ${q.estado} · ${dinero(importe(q).total)}`),
      ...eventos().filter((e) => e.clienteId === c.id).map((e) => `${TIPOS[e.tipo]?.[0] ?? e.tipo} · ${e.estado} · ${corta(e.fecha)}`),
    ];
    return h`${cabeza('Clientes', boton('+ Registrar cliente', 'cliente'))}<div class="dos">
      ${tabla(['Cliente', 'Correo', 'Estado'], D.clientes.map((x) => ({ id: x.id, accion: 'elegir', elegida: x === c, celdas: [x.nombre, x.correo, pastilla(x.estado)] })), 'Todavía no hay clientes.')}
      ${c ? h`<div class="tarjeta"><h2>${c.nombre}</h2>${c.telefono ? h`<p>${c.telefono}</p>` : ''}${historial.length ? historial.map((t) => h`<p>${t}</p>`) : h`<p>Sin historial.</p>`}<div class="acciones">${boton('Editar cliente', 'cliente', c.id, 'boton--claro')}</div></div>` : ''}</div>`;
  },
  eventos() {
    const lista = eventos();
    const e = actual('eventos', lista);
    return h`${cabeza('Eventos', boton('+ Nuevo evento', 'evento'))}<div class="dos">
      ${tabla(['Evento', 'Fecha', 'Estado'], lista.map((x) => ({ id: x.id, accion: 'elegir', elegida: x === e, celdas: [nombreEvento(x), corta(x.fecha), pastilla(x.estado)] })), 'Todavía no hay eventos.')}
      ${e ? h`<div class="tarjeta"><h2>${nombreEvento(e)}</h2><p>${horario(e)}</p><p>${lugar(e)}</p><p>${e.servicios || 'Servicios por definir'}</p>${e.presupuesto ? h`<p>Presupuesto: ${dinero(+e.presupuesto)}</p>` : ''}<div class="acciones">${boton('Editar evento', 'evento', e.id, 'boton--claro')}${boton('Ver planeación', 'ver-planeacion', e.id)}</div></div>` : ''}</div>`;
  },
  calendario() {
    cursor ??= proximos()[0]?.fecha ?? hoy();
    const ref = aFecha(cursor);
    const mes = MESES[ref.getMonth()];
    const cita = (x) => h`<button type="button" class="cita ${x.estado === 'Confirmado' ? 'cita--fuerte' : ''}" data-a="ver-evento" data-id="${x.id}">${nombreEvento(x)}</button>`;
    const dia = (f) => (f ? h`<div class="dia ${f === hoy() ? 'dia--hoy' : ''}"><span>${DIAS[(aFecha(f).getDay() + 6) % 7]} </span>${aFecha(f).getDate()}${D.eventos.filter((e) => e.fecha === f && e.estado !== 'Cancelado').map(cita)}${D.bloqueos.filter((b) => b.fecha === f).map((b) => h`<button type="button" class="cita cita--bloqueo" title="${b.motivo}" data-a="bloqueo" data-id="${b.id}">Bloqueado</button>`)}</div>` : h`<div class="dia"></div>`);
    let cuerpo;
    if (vista === 'agenda') {
      const filas = [...D.eventos.map((e) => ({ ...e, t: nombreEvento(e), accion: 'ver-evento' })), ...D.bloqueos.map((b) => ({ ...b, t: b.motivo, estado: 'Bloqueado', accion: 'bloqueo' }))].filter((x) => x.fecha?.startsWith(cursor.slice(0, 7))).sort(porFecha);
      cuerpo = tabla(['Fecha', 'Actividad', 'Estado'], filas.map((x) => ({ id: x.id, accion: x.accion, celdas: [corta(x.fecha), x.t, pastilla(x.estado)] })), 'No hay actividades este mes.');
    } else {
      const lunes = (f) => sumar(f, -((aFecha(f).getDay() + 6) % 7));
      const inicio = lunes(vista === 'mes' ? `${cursor.slice(0, 8)}01` : cursor);
      let dias = Array.from({ length: vista === 'mes' ? 42 : 7 }, (_, i) => sumar(inicio, i));
      if (vista === 'mes') { dias = dias.map((f) => (f.startsWith(cursor.slice(0, 7)) ? f : null)); while (dias.slice(-7).every((f) => !f)) dias.splice(-7); }
      cuerpo = h`<div class="calendario ${vista === 'semana' ? 'semana' : ''}">${dias.map(dia)}</div>`;
    }
    const v = (t, k) => h`<button type="button" class="boton ${vista === k ? '' : 'boton--claro'}" aria-pressed="${vista === k}" data-a="vista" data-id="${k}">${t}</button>`;
    return h`${cabeza(`Calendario · ${mes[0].toUpperCase()}${mes.slice(1)} ${ref.getFullYear()}`, boton('Bloquear fecha', 'bloqueo'))}
      <div class="acciones">${v('Mes', 'mes')}${v('Semana', 'semana')}${v('Agenda', 'agenda')}<span class="acciones empuja">${boton('Anterior', 'mover', '-1', 'boton--claro')}${boton('Hoy', 'mover', '0', 'boton--claro')}${boton('Siguiente', 'mover', '1', 'boton--claro')}</span></div>${cuerpo}`;
  },
  cotizaciones() {
    const q = actual('cotizaciones', D.cotizaciones);
    const i = q && importe(q);
    return h`${cabeza('Cotizaciones', boton('+ Nueva cotización', 'cotizacion'))}<div class="dos">
      ${tabla(['Folio', 'Cliente', 'Total', 'Estado'], D.cotizaciones.map((x) => ({ id: x.id, accion: 'elegir', elegida: x === q, celdas: [x.folio, nombreCliente(x.clienteId), dinero(importe(x).total), pastilla(x.estado)] })), 'Todavía no hay cotizaciones.')}
      ${q ? h`<div class="tarjeta"><h2>${q.folio}</h2>${q.conceptos.map((c) => h`<p>${c.concepto}: ${c.cantidad} × ${dinero(c.precio)}</p>`)}${q.descuento ? h`<p>Descuento: ${dinero(q.descuento)}</p>` : ''}${q.iva ? h`<p>IVA ${q.iva}%: ${dinero(i.iva)}</p>` : ''}<p>Total: ${dinero(i.total)}</p><p>Vigencia: ${corta(q.vigencia)}</p><div class="acciones">${boton('Vista previa PDF', 'pdf-cotizacion', q.id)}${boton('Editar', 'cotizacion', q.id, 'boton--claro')}</div></div>` : ''}</div>`;
  },
  planeacion() {
    const lista = eventos();
    if (!elegido.planeacion) elegido.planeacion = proximos()[0]?.id;
    const e = actual('planeacion', lista);
    if (!e) return h`${cabeza('Planeación')}<div class="tarjeta"><p class="vacio">Crea un evento para empezar su planeación.</p></div>`;
    const tareas = D.tareas.filter((t) => t.eventoId === e.id);
    const bloque = (t, c) => h`<div class="tarjeta"><h2>${t}</h2>${c instanceof Html ? c : h`<p>${c}</p>`}</div>`;
    return h`${cabeza('Planeación', boton('Editar', 'planeacion', e.id, 'boton--claro'), boton('Vista previa PDF', 'pdf-plan', e.id))}
      <label class="campo" style="max-width:420px;margin-bottom:20px">Evento<select data-cambio="planeacion">${lista.map((x) => h`<option value="${x.id}" ${x === e ? new Html('selected') : ''}>${nombreEvento(x)} · ${corta(x.fecha)}</option>`)}</select></label>
      <div class="planeacion"><img src="img/${TIPOS[e.tipo]?.[1] ?? 'portada'}.jpg" alt=""><div>
        ${bloque('Datos generales y servicios', `${lugar(e)} · ${e.servicios || 'servicios por definir'}`)}
        ${bloque('Concepto', e.concepto || 'Por definir con el cliente')}
        ${bloque('Cronograma', cronograma(e))}
        ${bloque('Proveedores', proveedoresDe(e))}
        ${bloque('Checklist', h`<div class="lista">${tareas.map((t) => h`<label><input type="checkbox" data-tarea="${t.id}" ${t.estado === 'Completada' ? new Html('checked') : ''}>${t.actividad}</label>`)}</div>${boton('Agregar tarea', 'tarea-evento', e.id, 'boton--texto')}`)}
        ${bloque('Observaciones', e.notas || 'Sin observaciones')}</div></div>`;
  },
  tareas() {
    const lista = [...D.tareas].sort((a, b) => (a.limite || '9').localeCompare(b.limite || '9'));
    return h`${cabeza('Tareas', boton('+ Nueva tarea', 'tarea'))}${tabla(['Tarea', 'Evento', 'Responsable', 'Fecha límite', 'Estado'], lista.map((t) => ({ id: t.id, accion: 'tarea', celdas: [t.actividad, nombreEvento(buscar('eventos', t.eventoId)), t.responsable || 'Sin asignar', corta(t.limite), pastilla(t.estado !== 'Completada' && t.limite && t.limite < hoy() ? 'Vencida' : t.estado)] })), 'No hay tareas.')}`;
  },
  proveedores() {
    return h`${cabeza('Proveedores', boton('+ Registrar proveedor', 'proveedor'))}${tabla(['Proveedor', 'Servicio', 'Contacto', 'Notas'], D.proveedores.map((p) => ({ id: p.id, accion: 'proveedor', celdas: [p.nombre, p.servicio, p.contacto, p.notas || '—'] })), 'Todavía no hay proveedores.')}`;
  },
  configuracion() {
    const a = D.ajustes;
    return h`${cabeza('Configuración', boton('Editar', 'ajustes'))}<div class="tres">
      <div class="tarjeta"><h2>Empresa</h2><p>${a.empresa}</p><p>${a.contacto || 'Contacto por definir'}</p></div>
      <div class="tarjeta"><h2>Servicios y eventos</h2><p>${Object.keys(TIPOS).join(' · ')}</p></div>
      <div class="tarjeta"><h2>Preferencias</h2><p>Moneda: ${a.moneda}</p><p>IVA: ${a.iva ? `${a.iva}%` : 'no se agrega'}</p><p>Vigencia: ${a.vigencia} días</p></div>
      <div class="tarjeta"><h2>Datos de prueba</h2><p>Los datos se guardan solo en este navegador.</p><div class="acciones">${boton('Vaciar', 'vaciar', '', 'boton--claro')}${boton('Restaurar ejemplo', 'ejemplo', '', 'boton--claro')}</div></div></div>`;
  },
};
const cronograma = (e) => {
  const fijos = [[e.montaje, 'Montaje'], [e.inicio, 'Celebración'], [e.fin, 'Desmontaje']].filter((x) => x[0]).map((x) => x.join(' '));
  return [...fijos, ...(e.cronograma || '').split('\n').map((x) => x.trim()).filter(Boolean)]
    .map((t) => [(t < '06:00' ? 'z' : '') + t, t]).sort((a, b) => a[0].localeCompare(b[0])).map((x) => x[1]).join('\n') || 'Por definir';
};
const proveedoresDe = (e) => (e.proveedores || []).map((id) => buscar('proveedores', id)?.nombre).filter(Boolean).join(' · ') || 'Sin proveedores asignados';

// Ventanas
const ventana = (contenido, clase = '') => {
  const d = document.createElement('dialog');
  d.className = `ventana ${clase}`;
  d.innerHTML = contenido;
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) d.close(); });
  document.body.append(d);
  d.setAttribute('aria-label', $('h2', d).textContent);
  d.showModal();
  return d;
};
const CERRAR = new Html('<button type="button" class="boton boton--claro" data-cerrar>Cerrar</button>');
const confirmar = (titulo, texto, si, hacer) => {
  const d = ventana(h`<h2>${titulo}</h2><p>${texto}</p><div class="acciones"><button type="button" class="boton" data-si>${si}</button>${CERRAR}</div>`);
  $('[data-si]', d).onclick = () => { d.close(); hacer(); };
};
const partida = (c = {}) => h`<div class="partida"><input name="p-concepto" aria-label="Concepto" value="${c.concepto}"><input name="p-cantidad" aria-label="Cantidad" type="number" min="0" step="any" value="${c.cantidad ?? 1}"><input name="p-precio" aria-label="Precio unitario" type="number" min="0" step="0.01" value="${c.precio}"></div>`;
const campo = (c, v) => {
  const req = c.req ? new Html('required') : '';
  const clase = `campo ${c.ancho ? 'ancho' : ''}`;
  if (c.t === 'opciones') return h`<label class="${clase}">${c.l}<select name="${c.n}" ${req}>${c.o.map(([k, t]) => h`<option value="${k}" ${k === (v ?? '') ? new Html('selected') : ''}>${t}</option>`)}</select></label>`;
  if (c.t === 'texto') return h`<label class="${clase}">${c.l}<textarea name="${c.n}">${v}</textarea></label>`;
  if (c.t === 'varios') return h`<fieldset class="lista ancho"><legend>${c.l}</legend>${c.o.length ? c.o.map(([k, t]) => h`<label><input type="checkbox" name="${c.n}" value="${k}" ${v?.includes(k) ? new Html('checked') : ''}>${t}</label>`) : 'Registra proveedores para asignarlos.'}</fieldset>`;
  if (c.t === 'partidas') return h`<div class="campo ancho"><span>Concepto, cantidad y precio unitario</span><div data-partidas>${(v ?? [{}]).map(partida)}</div><div><button type="button" class="boton boton--texto" data-mas>Agregar concepto</button></div></div>`;
  return h`<label class="${clase}">${c.l}<input name="${c.n}" type="${c.t ?? 'text'}" value="${v}" ${c.min != null ? new Html(`min="${c.min}" step="any"`) : ''} ${req}></label>`;
};
const formulario = (titulo, campos, valores, alGuardar, alBorrar) => {
  const d = ventana(h`<h2>${titulo}</h2><form><div class="campos">${campos.map((c) => campo(c, valores[c.n]))}</div><p class="error" role="alert" hidden></p><div class="acciones"><button class="boton" type="submit">Guardar</button>${CERRAR}${alBorrar ? h`<button type="button" class="boton boton--texto" data-borrar>Eliminar</button>` : ''}</div></form>`);
  const f = $('form', d);
  if ($('[data-mas]', d)) $('[data-mas]', d).onclick = () => $('[data-partidas]', d).insertAdjacentHTML('beforeend', partida());
  if (alBorrar) $('[data-borrar]', d).onclick = () => { d.close(); alBorrar(); };
  f.onsubmit = (ev) => {
    ev.preventDefault();
    const fd = new FormData(f);
    const r = {};
    campos.forEach((c) => {
      if (c.t === 'varios') r[c.n] = fd.getAll(c.n);
      else if (c.t === 'partidas') {
        const [n, k, p] = ['p-concepto', 'p-cantidad', 'p-precio'].map((x) => fd.getAll(x));
        r[c.n] = n.map((t, i) => ({ concepto: t.trim(), cantidad: +k[i], precio: +p[i] })).filter((x) => x.concepto);
      } else r[c.n] = c.t === 'number' && fd.get(c.n) !== '' ? +fd.get(c.n) : fd.get(c.n).trim();
    });
    const error = alGuardar(r);
    if (typeof error === 'string') { $('.error', d).textContent = error; $('.error', d).hidden = false; return; }
    d.close();
  };
};
const poner = (lista, id, r) => {
  const x = id && buscar(lista, id);
  if (x) return Object.assign(x, r);
  const nuevo = { id: Datos.id(), ...r };
  D[lista].push(nuevo);
  return nuevo;
};
const listo = (texto) => { guardar(); pintar(); if (texto) avisar(texto); };
const quitar = (lista, id, que) => confirmar(`¿Eliminar ${que}?`, 'Esta acción no se puede deshacer.', 'Sí, eliminar', () => { D[lista] = D[lista].filter((x) => x.id !== id); listo('Eliminado.'); });
const pares = (l) => l.map((x) => [x, x]);
const opClientes = () => [['', 'Selecciona un cliente'], ...D.clientes.map((c) => [c.id, c.nombre])];
const opEventos = () => [['', 'General'], ...eventos().map((e) => [e.id, `${nombreEvento(e)} · ${corta(e.fecha)}`])];
const documento = (contenido) => {
  const d = ventana(h`${contenido}<div class="acciones"><button type="button" class="boton" data-imprimir>Imprimir o guardar PDF</button>${CERRAR}</div>`, 'ventana--doc');
  $('[data-imprimir]', d).onclick = () => print();
};
const ir = (seccion, id) => { if (id) elegido[seccion] = id; if (location.hash === `#${seccion}`) pintar(); else location.hash = seccion; };

const formTarea = (id, base = {}) => formulario(id ? 'Editar tarea' : 'Nueva tarea', [
  { n: 'actividad', l: 'Actividad', req: 1, ancho: 1 }, { n: 'eventoId', l: 'Evento', t: 'opciones', o: opEventos(), ancho: 1 }, { n: 'responsable', l: 'Responsable' }, { n: 'limite', l: 'Fecha límite', t: 'date' },
  { n: 'estado', l: 'Estado', t: 'opciones', o: pares(['Pendiente', 'En proceso', 'Completada']) },
], (id && buscar('tareas', id)) || base, (r) => { poner('tareas', id, r); listo('Tarea guardada.'); }, id && (() => quitar('tareas', id, 'la tarea')));

const acciones = {
  ir: (id) => ir(id),
  elegir: (id) => { elegido[seccionActual()] = id; pintar(); },
  'ver-evento': (id) => ir('eventos', id),
  'ver-solicitud': (id) => ir('solicitudes', id),
  'ver-planeacion': (id) => ir('planeacion', id),
  vista: (id) => { vista = id; pintar(); },
  mover: (id) => {
    if (id === '0') cursor = hoy();
    else if (vista === 'semana') cursor = sumar(cursor, 7 * id);
    else { const d = aFecha(`${cursor.slice(0, 8)}01`); d.setMonth(d.getMonth() + +id); cursor = iso(d); }
    pintar();
  },
  contactada: (id) => { buscar('solicitudes', id).estado = 'Contactada'; listo('Solicitud marcada como contactada.'); },
  'borrar-solicitud': (id) => quitar('solicitudes', id, 'la solicitud'),
  convertir: (id) => {
    const s = buscar('solicitudes', id);
    confirmar('¿Convertir en evento?', `${s.nombre} · ${s.tipo} · ${corta(s.fecha)}. Se creará como evento tentativo.`, 'Sí, convertir', () => {
      const c = D.clientes.find((x) => x.correo.toLowerCase() === s.correo.toLowerCase()) ?? poner('clientes', null, { nombre: s.nombre, correo: s.correo, telefono: s.telefono, estado: 'Prospecto' });
      const e = poner('eventos', null, { clienteId: c.id, tipo: s.tipo, fecha: s.fecha, montaje: '', inicio: '', fin: '', lugar: s.ubicacion, invitados: s.invitados, servicios: s.servicios, presupuesto: '', estado: 'Tentativo', concepto: '', cronograma: '', proveedores: [], notas: [s.comentarios, s.presupuesto && `Presupuesto indicado: ${s.presupuesto}`].filter(Boolean).join('\n') });
      s.estado = 'Convertida';
      guardar(); ir('eventos', e.id); avisar('Evento creado como tentativo.');
    });
  },
  cliente: (id) => formulario('Datos del cliente', [
    { n: 'nombre', l: 'Nombre', req: 1, ancho: 1 }, { n: 'correo', l: 'Correo', t: 'email', req: 1 }, { n: 'telefono', l: 'Teléfono', t: 'tel' }, { n: 'estado', l: 'Estado', t: 'opciones', o: pares(['Prospecto', 'Activo', 'Inactivo']) },
  ], buscar('clientes', id) ?? {}, (r) => {
    if (D.clientes.some((c) => c.id !== id && c.correo.toLowerCase() === r.correo.toLowerCase())) return 'Ya existe un cliente con ese correo.';
    elegido.clientes = poner('clientes', id, r).id; listo('Cliente guardado.');
  }, id && (() => {
    if (D.eventos.some((e) => e.clienteId === id) || D.cotizaciones.some((q) => q.clienteId === id)) avisar('Este cliente tiene eventos o cotizaciones. Márcalo como inactivo en lugar de eliminarlo.');
    else quitar('clientes', id, 'el cliente');
  })),
  evento: (id) => {
    if (!D.clientes.length) { avisar('Primero registra un cliente.'); ir('clientes'); return; }
    formulario('Datos del evento', [
      { n: 'clienteId', l: 'Cliente', t: 'opciones', o: opClientes(), req: 1 }, { n: 'tipo', l: 'Tipo de evento', t: 'opciones', o: pares(Object.keys(TIPOS)) },
      { n: 'fecha', l: 'Fecha', t: 'date', req: 1 }, { n: 'estado', l: 'Estado', t: 'opciones', o: pares(['Tentativo', 'Confirmado', 'Realizado', 'Cancelado']) },
      { n: 'inicio', l: 'Hora de inicio', t: 'time' }, { n: 'fin', l: 'Hora de término', t: 'time' }, { n: 'montaje', l: 'Hora de montaje', t: 'time' }, { n: 'invitados', l: 'Invitados', t: 'number', min: 1 },
      { n: 'lugar', l: 'Ubicación', ancho: 1 }, { n: 'servicios', l: 'Servicios' }, { n: 'presupuesto', l: 'Presupuesto', t: 'number', min: 0 },
    ], buscar('eventos', id) ?? {}, (r) => {
      if (r.estado !== 'Cancelado' && D.bloqueos.some((b) => b.fecha === r.fecha)) return 'Esa fecha está bloqueada en el calendario. Elige otra o quita el bloqueo.';
      const otro = D.eventos.find((e) => e.id !== id && e.fecha === r.fecha && e.estado !== 'Cancelado');
      const e = poner('eventos', id, id ? r : { concepto: '', cronograma: '', proveedores: [], notas: '', ...r });
      guardar(); ir('eventos', e.id); avisar(otro ? `Evento guardado. Ese día también tienes: ${nombreEvento(otro)}.` : 'Evento guardado.');
    }, id && (() => confirmar('¿Eliminar el evento?', 'También se eliminarán sus tareas. Esta acción no se puede deshacer.', 'Sí, eliminar', () => { D.eventos = D.eventos.filter((e) => e.id !== id); D.tareas = D.tareas.filter((t) => t.eventoId !== id); listo('Eliminado.'); })));
  },
  bloqueo: (id) => formulario('Bloquear fecha', [{ n: 'fecha', l: 'Fecha', t: 'date', req: 1 }, { n: 'motivo', l: 'Motivo', req: 1 }], buscar('bloqueos', id) ?? { motivo: 'Fecha no disponible' }, (r) => { poner('bloqueos', id, r); cursor = r.fecha; listo('Fecha bloqueada.'); }, id && (() => quitar('bloqueos', id, 'el bloqueo'))),
  cotizacion: (id) => {
    if (!D.clientes.length) { avisar('Primero registra un cliente.'); ir('clientes'); return; }
    formulario(id ? 'Editar cotización' : 'Nueva cotización', [
      { n: 'clienteId', l: 'Cliente', t: 'opciones', o: opClientes(), req: 1 }, { n: 'estado', l: 'Estado', t: 'opciones', o: pares(['Borrador', 'Enviada', 'Aceptada', 'Rechazada']) },
      { n: 'conceptos', t: 'partidas' }, { n: 'descuento', l: 'Descuento', t: 'number', min: 0 }, { n: 'vigencia', l: 'Vigencia', t: 'date', req: 1 }, { n: 'condiciones', l: 'Condiciones', t: 'texto', ancho: 1 },
    ], buscar('cotizaciones', id) ?? { vigencia: sumar(hoy(), D.ajustes.vigencia) }, (r) => {
      if (!r.conceptos.length) return 'Agrega al menos un concepto.';
      r.descuento = +r.descuento || 0;
      if (r.descuento > r.conceptos.reduce((s, c) => s + c.cantidad * c.precio, 0)) return 'El descuento es mayor que el total.';
      if (!id) { r.iva = D.ajustes.iva; r.folio = `COT-${String(Math.max(0, ...D.cotizaciones.map((q) => +q.folio.slice(4))) + 1).padStart(2, '0')}`; }
      elegido.cotizaciones = poner('cotizaciones', id, r).id; listo('Cotización guardada.');
    }, id && (() => quitar('cotizaciones', id, 'la cotización')));
  },
  'pdf-cotizacion': (id) => {
    const q = buscar('cotizaciones', id);
    const i = importe(q);
    documento(h`<h2>Cotización ${q.folio}</h2><p>${D.ajustes.empresa}${D.ajustes.contacto ? `\n${D.ajustes.contacto}` : ''}</p><h3>Para</h3><p>${nombreCliente(q.clienteId)}</p>
      <table><thead><tr><th>Concepto</th><th class="derecha">Cantidad</th><th class="derecha">Precio</th><th class="derecha">Importe</th></tr></thead><tbody>${q.conceptos.map((c) => h`<tr><td>${c.concepto}</td><td class="derecha">${c.cantidad}</td><td class="derecha">${dinero(c.precio)}</td><td class="derecha">${dinero(c.cantidad * c.precio)}</td></tr>`)}</tbody></table>
      ${q.descuento ? h`<p class="derecha">Descuento: ${dinero(q.descuento)}</p>` : ''}${q.iva ? h`<p class="derecha">IVA ${q.iva}%: ${dinero(i.iva)}</p>` : ''}<p class="total">Total ${dinero(i.total)} ${D.ajustes.moneda}</p>${q.condiciones ? h`<h3>Condiciones</h3><p>${q.condiciones}</p>` : ''}<p>Vigente hasta el ${larga(q.vigencia)}.</p>`);
  },
  planeacion: (id) => formulario('Editar planeación', [
    { n: 'concepto', l: 'Concepto', t: 'texto', ancho: 1 }, { n: 'cronograma', l: 'Actividades del cronograma, una por línea (ej. 20:00 Cena)', t: 'texto', ancho: 1 },
    { n: 'proveedores', l: 'Proveedores', t: 'varios', o: D.proveedores.map((p) => [p.id, `${p.nombre} · ${p.servicio}`]) }, { n: 'notas', l: 'Observaciones', t: 'texto', ancho: 1 },
  ], buscar('eventos', id), (r) => { poner('eventos', id, r); listo('Planeación guardada.'); }),
  'pdf-plan': (id) => {
    const e = buscar('eventos', id);
    const t = D.tareas.filter((x) => x.eventoId === id);
    documento(h`<h2>Planeación: ${nombreEvento(e)}</h2><p>${larga(e.fecha)}\n${lugar(e)}\n${e.servicios}</p><h3>Concepto</h3><p>${e.concepto || 'Por definir con el cliente'}</p><h3>Cronograma</h3><p>${cronograma(e)}</p><h3>Proveedores</h3><p>${proveedoresDe(e)}</p><h3>Checklist</h3><p>${t.map((x) => `${x.estado === 'Completada' ? 'Listo' : 'Pendiente'}: ${x.actividad}`).join('\n') || 'Sin tareas'}</p><h3>Observaciones</h3><p>${e.notas || 'Sin observaciones'}</p>`);
  },
  tarea: (id) => formTarea(id),
  'tarea-evento': (id) => formTarea('', { eventoId: id }),
  proveedor: (id) => formulario(id ? 'Editar proveedor' : 'Nuevo proveedor', [
    { n: 'nombre', l: 'Nombre', req: 1, ancho: 1 }, { n: 'servicio', l: 'Servicio', req: 1 }, { n: 'contacto', l: 'Contacto' }, { n: 'notas', l: 'Notas (opcional)', t: 'texto', ancho: 1 },
  ], buscar('proveedores', id) ?? {}, (r) => { poner('proveedores', id, r); listo('Proveedor guardado.'); }, id && (() => quitar('proveedores', id, 'el proveedor'))),
  ajustes: () => formulario('Configuración', [
    { n: 'empresa', l: 'Empresa', req: 1, ancho: 1 }, { n: 'contacto', l: 'Contacto', ancho: 1 }, { n: 'nombre', l: 'Tu nombre', req: 1 }, { n: 'moneda', l: 'Moneda', t: 'opciones', o: pares(['MXN', 'USD']) },
    { n: 'iva', l: 'IVA para cotizaciones nuevas (%)', t: 'number', min: 0 }, { n: 'vigencia', l: 'Vigencia en días', t: 'number', min: 1, req: 1 },
  ], D.ajustes, (r) => { D.ajustes = { ...r, iva: +r.iva || 0 }; listo('Configuración guardada.'); }),
  vaciar: () => confirmar('¿Vaciar todos los datos?', 'Se borrarán solicitudes, clientes, eventos, cotizaciones, tareas y proveedores de este navegador.', 'Sí, vaciar', () => { D = Datos.vacio(); listo('Datos vaciados.'); }),
  ejemplo: () => confirmar('¿Restaurar los datos de ejemplo?', 'Se reemplazará todo lo que hayas capturado en este navegador.', 'Sí, restaurar', () => { D = Datos.ejemplo(); listo('Datos de ejemplo restaurados.'); }),
};

// Navegación
const seccionActual = () => (Object.hasOwn(paginas, location.hash.slice(1)) ? location.hash.slice(1) : 'inicio');
const contenido = $('.contenido');
const lateral = $('.lateral');
const menu = (si) => { lateral.classList.toggle('abierto', si); $('.lateral__abrir').setAttribute('aria-expanded', si); };
let sesion = false;
try { sesion = sessionStorage.getItem('panel') === '1'; } catch { /* sin almacenamiento */ }
const fijarSesion = (si) => { sesion = si; try { sessionStorage.setItem('panel', si ? '1' : '0'); } catch { /* sin almacenamiento */ } };
function pintar() {
  $('#acceso').classList.toggle('oculto', sesion);
  $('#panel').classList.toggle('oculto', !sesion);
  if (!sesion) return;
  const s = seccionActual();
  contenido.innerHTML = paginas[s]();
  const nuevas = D.solicitudes.filter((x) => x.estado === 'Nueva').length;
  document.querySelectorAll('.lateral__nav a').forEach((a) => {
    const k = a.hash.slice(1);
    if (k === s) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    if (k === 'solicitudes') { $('.lateral__num', a)?.remove(); if (nuevas) a.insertAdjacentHTML('beforeend', h`<span class="lateral__num" aria-label="${nuevas} ${plural(nuevas, 'nueva', 'nuevas')}">${nuevas}</span>`); }
  });
}
contenido.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) acciones[b.dataset.a](b.dataset.id); });
contenido.addEventListener('change', (e) => {
  if (e.target.dataset.cambio) { elegido[e.target.dataset.cambio] = e.target.value; pintar(); }
  if (e.target.dataset.tarea) { buscar('tareas', e.target.dataset.tarea).estado = e.target.checked ? 'Completada' : 'Pendiente'; guardar(); }
});
addEventListener('hashchange', () => { menu(false); pintar(); scrollTo(0, 0); contenido.focus({ preventScroll: true }); });
addEventListener('storage', () => { D = Datos.leer(); pintar(); }); // una solicitud nueva desde otra pestaña
$('.lateral__abrir').addEventListener('click', () => menu(!lateral.classList.contains('abierto')));
$('.lateral__salir').addEventListener('click', () => { fijarSesion(false); menu(false); pintar(); });
$('#acceso form').addEventListener('submit', (e) => { e.preventDefault(); e.target.reset(); fijarSesion(true); pintar(); });
$('#olvide').addEventListener('click', () => { $('#ayuda').textContent = 'La recuperación por correo estará disponible cuando el panel tenga servidor. En la demostración puedes entrar con cualquier contraseña inventada.'; });
pintar();
