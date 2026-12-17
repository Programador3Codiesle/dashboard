export const GARANTIAS_COPY = {
  hub: {
    title: 'Garantías',
    description: 'Herramientas de garantías',
  },
  filtroVin: {
    title: 'Filtro vin campañas',
    intro:
      'Carga el Excel con id y VIN en las dos primeras columnas. El filtro clasifica cada VIN y descarga el resultado.',
    archivo: 'Archivo Excel',
    soltar: 'Arrastra el Excel aquí o haz clic para elegirlo',
    formato: 'Solo .xlsx. La primera fila es el encabezado.',
    boton: 'Filtrar y descargar',
    filtrando: 'Filtrando...',
    error: 'No se pudo filtrar el archivo.',
    temporal:
      'Los VIN se cargan en una tabla temporal y se borran al terminar la consulta.',
  },
} as const;
