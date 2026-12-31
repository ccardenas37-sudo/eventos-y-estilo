/* Datos del panel. Por ahora se guardan SOLO en este navegador (localStorage).
   Para usarlo con clientes reales hay que cambiar leer() y guardar() por llamadas a un servidor con acceso protegido. */
const Datos = (() => {
  const CLAVE = 'eventos-y-estilos';
  const ejemplo = () => ({
    solicitudes: [{ id: 's1', nombre: 'Cliente Demo B', correo: 'b@ejemplo.test', telefono: '', tipo: 'XV años', fecha: '2027-01-30', invitados: 120, ubicacion: 'Por definir', servicios: '', presupuesto: '', comentarios: 'Solicitud de ejemplo.', estado: 'Nueva' }],
    clientes: [
      { id: 'c1', nombre: 'Cliente Demo A', correo: 'a@ejemplo.test', telefono: '', estado: 'Activo' },
      { id: 'c2', nombre: 'Cliente Demo B', correo: 'b@ejemplo.test', telefono: '', estado: 'Prospecto' },
      { id: 'c3', nombre: 'Cliente Demo C', correo: 'c@ejemplo.test', telefono: '', estado: 'Activo' },
    ],
    eventos: [
      { id: 'e1', clienteId: 'c1', tipo: 'Bodas', fecha: '2027-01-12', montaje: '14:00', inicio: '18:00', fin: '23:00', lugar: 'Salón Demo', invitados: 100, servicios: 'Ambientación y coordinación', presupuesto: '', estado: 'Confirmado', concepto: '', cronograma: '', proveedores: ['p1', 'p2'], notas: 'Nota de ejemplo' },
      { id: 'e2', clienteId: 'c3', tipo: 'Cumpleaños', fecha: '2027-01-23', montaje: '', inicio: '19:00', fin: '00:00', lugar: 'Jardín Demo', invitados: 60, servicios: 'Decoración de mesas', presupuesto: '', estado: 'Tentativo', concepto: '', cronograma: '', proveedores: [], notas: '' },
      { id: 'e3', clienteId: 'c3', tipo: 'Empresariales', fecha: '2027-02-06', montaje: '', inicio: '', fin: '', lugar: '', invitados: '', servicios: '', presupuesto: '', estado: 'Confirmado', concepto: '', cronograma: '', proveedores: [], notas: '' },
    ],
    bloqueos: [{ id: 'b1', fecha: '2027-01-28', motivo: 'Fecha no disponible' }],
    cotizaciones: [{ id: 'q1', folio: 'COT-01', clienteId: 'c2', conceptos: [{ concepto: 'Ambientación', cantidad: 1, precio: 1000 }, { concepto: 'Coordinación', cantidad: 2, precio: 500 }], descuento: 200, iva: 0, condiciones: '', vigencia: '2027-01-31', estado: 'Borrador' }],
    tareas: [
      { id: 't1', actividad: 'Confirmar sede', eventoId: 'e1', responsable: '', limite: '2026-12-15', estado: 'Completada' },
      { id: 't2', actividad: 'Confirmar menú', eventoId: 'e1', responsable: '', limite: '2027-01-05', estado: 'En proceso' },
      { id: 't3', actividad: 'Enviar propuesta a Cliente Demo B', eventoId: '', responsable: '', limite: '2027-01-10', estado: 'Pendiente' },
    ],
    proveedores: [
      { id: 'p1', nombre: 'Flores Demo', servicio: 'Arreglos florales', contacto: 'flores@ejemplo.test', notas: '' },
      { id: 'p2', nombre: 'Audio Demo', servicio: 'Sonido', contacto: 'audio@ejemplo.test', notas: '' },
    ],
    ajustes: { nombre: 'Carlos', empresa: 'Eventos y Estilos by Carlos Estrada', contacto: '', moneda: 'MXN', iva: 0, vigencia: 30 },
  });
  let memoria;
  const guardar = (d) => {
    memoria = d;
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); return true; } catch { return false; }
  };
  const leer = () => {
    try { memoria = JSON.parse(localStorage.getItem(CLAVE)) || memoria; } catch { /* sin almacenamiento */ }
    if (!memoria) guardar(ejemplo());
    return memoria;
  };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const vacio = () => ({ ...Object.fromEntries(Object.keys(ejemplo()).map((k) => [k, []])), ajustes: leer().ajustes });
  return { leer, guardar, id, ejemplo, vacio };
})();
