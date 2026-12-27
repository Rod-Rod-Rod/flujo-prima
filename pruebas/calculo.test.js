const test = require('node:test');
const assert = require('node:assert/strict');
const { sumar, calcularFlujo, mesesDe, resumir, crearCsv, datosVacios, datosEjemplo } = require('../calculo.js');

test('el saldo final de cada mes es el inicial del siguiente', () => {
  const f = calcularFlujo(datosEjemplo());
  for (let i = 1; i < 12; i++) assert.equal(f[i].inicial, f[i - 1].final);
});
test('cambiar enero actualiza todos los meses siguientes', () => {
  const antes = calcularFlujo(datosEjemplo()), datos = datosEjemplo();
  datos.ingresos[0].montos[0] += 100;
  calcularFlujo(datos).forEach((m, i) => assert.equal(m.final, sumar([antes[i].final, 100])));
});
test('calcula un mes a mano', () => {
  const [enero] = calcularFlujo(datosEjemplo());
  assert.deepEqual(enero, { mes: 'Enero', inicial: 15000, ingresos: 42000, egresos: 40100, flujo: 1900, final: 16900 });
});
test('cada tramo tiene sus meses y todos cubren el año', () => {
  assert.deepEqual(mesesDe(3, 1), [3, 4, 5]);
  assert.deepEqual(mesesDe(4, 2), [8, 9, 10, 11]);
  for (const d of [3, 4, 6, 12]) assert.equal(Array.from({ length: 12 / d }, (_, t) => mesesDe(d, t)).flat().length, 12);
});
test('los trimestres suman lo mismo que el año', () => {
  const f = calcularFlujo(datosEjemplo()), anual = resumir(f, mesesDe(12, 0)), t = [0, 1, 2, 3].map(i => resumir(f, mesesDe(3, i)));
  assert.equal(sumar(t.map(x => x.flujo)), anual.flujo);
  assert.equal(t[3].final, anual.final);
  assert.equal(sumar([anual.inicial, anual.flujo]), anual.final);
});
test('suma centavos sin errores y trata lo vacío como cero', () => {
  assert.equal(sumar([0.1, 0.2]), 0.3);
  assert.ok(calcularFlujo(datosVacios()).every(m => m.final === 0));
});
test('el CSV protege comillas y fórmulas', () => {
  const d = datosVacios(); d.ingresos[0].nombre = '=1+1'; d.ingresos[1].nombre = 'Di "hola"';
  const csv = crearCsv(d, mesesDe(3, 0));
  assert.match(csv, /"'=1\+1",0\.00/); assert.match(csv, /"Di ""hola"""/);
  assert.ok(csv.split('\r\n').every(l => l.split(',').length === 5));
});
