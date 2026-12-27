const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const PERIODOS = { 3: 'Trimestral', 4: 'Cuatrimestral', 6: 'Semestral', 12: 'Anual' };

// Se suma en centavos para que 0.1 + 0.2 dé 0.3
const centavos = x => Math.round((Number(x) || 0) * 100);
const sumar = lista => lista.reduce((s, x) => s + centavos(x), 0) / 100;

// Recorre los 12 meses en orden: el saldo final de cada uno es el inicial del siguiente.
function calcularFlujo(datos) {
  let saldo = sumar([datos.saldoInicial]);
  return MESES.map((mes, i) => {
    const inicial = saldo;
    const ingresos = sumar(datos.ingresos.map(c => c.montos[i]));
    const egresos = sumar(datos.egresos.map(c => c.montos[i]));
    const flujo = sumar([ingresos, -egresos]);
    saldo = sumar([inicial, flujo]);
    return { mes, inicial, ingresos, egresos, flujo, final: saldo };
  });
}

// Índices de los meses de un tramo: (3, 1) es abril a junio
function mesesDe(duracion, tramo) {
  return Array.from({ length: duracion }, (_, i) => duracion * tramo + i);
}

function resumir(flujo, meses) {
  const parte = meses.map(i => flujo[i]);
  const total = campo => sumar(parte.map(m => m[campo]));
  return { inicial: parte[0].inicial, ingresos: total('ingresos'), egresos: total('egresos'), flujo: total('flujo'), final: parte.at(-1).final };
}

function crearCsv(datos, meses) {
  const flujo = calcularFlujo(datos), r = resumir(flujo, meses);
  // Un nombre que empieza con = + - @ se ejecutaría como fórmula en Excel
  const texto = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const fila = (nombre, valores, total) => [texto(nombre), ...valores.map(v => v.toFixed(2)), total.toFixed(2)].join(',');
  const concepto = c => { const v = meses.map(i => sumar([c.montos[i]])); return fila(c.nombre || 'Sin nombre', v, sumar(v)); };
  const calculada = (nombre, campo) => fila(nombre, meses.map(i => flujo[i][campo]), r[campo]);
  return [
    ['Concepto', ...meses.map(i => MESES[i]), 'Total'].map(texto).join(','),
    calculada('Saldo inicial', 'inicial'),
    ...datos.ingresos.map(concepto), calculada('Total de ingresos', 'ingresos'),
    ...datos.egresos.map(concepto), calculada('Total de egresos', 'egresos'),
    calculada('Flujo del mes', 'flujo'), calculada('Saldo final', 'final'),
  ].join('\r\n');
}

const vacios = () => Array(12).fill(null);
const datosVacios = () => ({
  saldoInicial: null,
  ingresos: ['Ventas al contado', 'Préstamos'].map(nombre => ({ nombre, montos: vacios() })),
  egresos: ['Sueldos', 'Compras', 'Renta', 'Agua', 'Luz'].map(nombre => ({ nombre, montos: vacios() })),
});

// Negocio inventado
const datosEjemplo = () => ({
  saldoInicial: 15000,
  ingresos: [
    { nombre: 'Ventas al contado', montos: [42000, 39500, 44800, 41200, 46300, 48900, 52400, 45100, 43700, 47600, 55200, 68900] },
    { nombre: 'Préstamos', montos: [0, 0, 20000, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  ],
  egresos: [
    { nombre: 'Sueldos', montos: [16000, 16000, 16000, 16000, 16000, 16000, 32000, 16000, 16000, 16000, 16000, 32000] },
    { nombre: 'Compras', montos: [18500, 21400, 34600, 19800, 20700, 22300, 24100, 19900, 18800, 23500, 29700, 31200] },
    { nombre: 'Renta', montos: Array(12).fill(4500) },
    { nombre: 'Agua', montos: [210, 205, 230, 245, 250, 235, 220, 215, 210, 205, 215, 240] },
    { nombre: 'Luz', montos: [890, 870, 925, 960, 985, 940, 915, 905, 880, 895, 970, 1120] },
  ],
});

if (typeof module !== 'undefined') module.exports = { MESES, PERIODOS, sumar, calcularFlujo, mesesDe, resumir, crearCsv, datosVacios, datosEjemplo };
