/* ÁLBUMES DE GRADUACIÓN
   Para agregar uno:
   1. Crea una carpeta dentro de "albumes", por ejemplo "albumes/prepa-2027", y pon ahí las fotos.
   2. Copia un bloque { ... }, pégalo en la lista y cambia sus datos.
   El "id" va sin espacios ni acentos y forma el enlace directo: graduaciones.html#prepa-2027

   Videos, dos opciones:
   { video: 'baile.mp4', portada: 'baile.jpg' }          archivo en la misma carpeta
   { youtube: 'CODIGO_DEL_VIDEO', portada: 'baile.jpg' } video subido a YouTube (recomendado si pesa mucho)

   Todo lo que aparezca aquí lo puede ver cualquier persona que entre al sitio. */
const ALBUMES = [
  {
    id: 'ejemplo-1',
    titulo: 'Graduación de ejemplo 1',
    detalle: 'Escuela y generación. Las imágenes son de muestra.',
    carpeta: 'albumes/ejemplo',
    portada: 'foto-1.jpg',
    recuerdos: [
      { foto: 'foto-1.jpg' },
      { video: 'video-1.mp4', portada: 'foto-2.jpg' },
      { foto: 'foto-2.jpg' },
      { foto: 'foto-3.jpg' },
      { foto: 'foto-4.jpg' },
    ],
  },
  {
    id: 'ejemplo-2',
    titulo: 'Graduación de ejemplo 2',
    detalle: 'Escuela y generación. Las imágenes son de muestra.',
    carpeta: 'albumes/ejemplo',
    portada: 'foto-3.jpg',
    recuerdos: [{ foto: 'foto-3.jpg' }, { foto: 'foto-4.jpg' }, { foto: 'foto-1.jpg' }],
  },
];
