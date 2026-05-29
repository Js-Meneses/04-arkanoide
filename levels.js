// Layouts de los 3 niveles.
// Cada nivel es un array de filas; cada fila es un array de 11 strings de color o null.
// Colores válidos: 'gray','red','yellow','cyan','magenta','hotpink','green'
// 'gray' genera un bloque de 2 golpes.

const LEVELS = [
  // ── Nivel 1 ── layout original del MVP (7 filas × 11 cols, un color por fila)
  [
    ['gray','gray','gray','gray','gray','gray','gray','gray','gray','gray','gray'],
    ['red','red','red','red','red','red','red','red','red','red','red'],
    ['yellow','yellow','yellow','yellow','yellow','yellow','yellow','yellow','yellow','yellow','yellow'],
    ['cyan','cyan','cyan','cyan','cyan','cyan','cyan','cyan','cyan','cyan','cyan'],
    ['magenta','magenta','magenta','magenta','magenta','magenta','magenta','magenta','magenta','magenta','magenta'],
    ['hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink'],
    ['green','green','green','green','green','green','green','green','green','green','green'],
  ],

  // ── Nivel 2 ── cuadrados concéntricos; borde exterior de bloques grises (8 filas × 11 cols)
  [
    ['gray','gray','gray','gray','gray','gray','gray','gray','gray','gray','gray'],
    ['gray','red','red','red','red','red','red','red','red','red','gray'],
    ['gray','red','yellow','yellow','yellow','yellow','yellow','yellow','yellow','red','gray'],
    ['gray','red','yellow','cyan','cyan','cyan','cyan','cyan','yellow','red','gray'],
    ['gray','red','yellow','cyan','magenta','magenta','magenta','cyan','yellow','red','gray'],
    ['gray','red','yellow','cyan','cyan','cyan','cyan','cyan','yellow','red','gray'],
    ['gray','red','yellow','yellow','yellow','yellow','yellow','yellow','yellow','red','gray'],
    ['gray','red','red','red','red','red','red','red','red','red','gray'],
  ],

  // ── Nivel 3 ── fortaleza de gris; anillos concéntricos de gray/hotpink con núcleo de green y cyan (9 filas × 11 cols)
  [
    ['gray','gray','gray','gray','gray','gray','gray','gray','gray','gray','gray'],
    ['gray','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','gray'],
    ['gray','hotpink','gray','gray','gray','gray','gray','gray','gray','hotpink','gray'],
    ['gray','hotpink','gray','green','green','green','green','green','gray','hotpink','gray'],
    ['gray','hotpink','gray','green','gray','cyan','gray','green','gray','hotpink','gray'],
    ['gray','hotpink','gray','green','green','green','green','green','gray','hotpink','gray'],
    ['gray','hotpink','gray','gray','gray','gray','gray','gray','gray','hotpink','gray'],
    ['gray','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','hotpink','gray'],
    ['gray','gray','gray','gray','gray','gray','gray','gray','gray','gray','gray'],
  ],
];
