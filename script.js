const $ = id => document.getElementById(id);
const CLAVE = 'flujo-prima';
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const dinero = n => `${n < 0 ? '−' : ''}Q ${Math.abs(n).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

let { datos, vista } = leer();

function leer() {
  const inicio = { datos: datosEjemplo(), vista: { duracion: 3, tramo: 0 } };
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE));
    const lista = l => Array.isArray(l) && l.every(c => typeof c.nombre === 'string' && Array.isArray(c.montos) && c.montos.length === 12);
    if (!g || !lista(g.datos.ingresos) || !lista(g.datos.egresos)) return inicio;
    if (!PERIODOS[g.vista.duracion] || !(g.vista.tramo >= 0 && g.vista.tramo < 12 / g.vista.duracion)) g.vista = inicio.vista;
    return g;
  } catch { return inicio; }
}

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify({ datos, vista })); } catch { /* sin espacio o modo privado: la página sigue funcionando */ }
}

const meses = () => mesesDe(vista.duracion, vista.tramo);
const nombreRango = m => (m.length === 12 ? 'Enero a diciembre' : `${MESES[m[0]]} a ${MESES[m.at(-1)].toLowerCase()}`);

// Dibuja toda la tabla. Solo hace falta al cambiar de periodo o de conceptos.
function pintar() {
  const m = meses(), columnas = m.length + 2;
  document.querySelectorAll('[name=duracion]').forEach(r => { r.checked = Number(r.value) === vista.duracion; });
  $('tramo').innerHTML = Array.from({ length: 12 / vista.duracion }, (_, t) => `<option value="${t}">${nombreRango(mesesDe(vista.duracion, t))}</option>`).join('');
  $('tramo').value = vista.tramo;
  $('campoTramo').hidden = vista.duracion === 12;
  $('rango').textContent = `${PERIODOS[vista.duracion]}, ${nombreRango(m).toLowerCase()}`;

  const calculada = (nombre, campo, clase = '') => `<tr class="calculada ${clase}"><th scope="row">${nombre}</th>${m.map(i => `<td data-campo="${campo}" data-mes="${i}"></td>`).join('')}<td data-campo="${campo}" data-mes="total"></td></tr>`;
  const seccion = (tipo, titulo, uno) => `<tbody data-tipo="${tipo}"><tr class="titulo"><th colspan="${columnas}" scope="colgroup"><span>${titulo}</span></th></tr>
    ${datos[tipo].map((c, k) => `<tr data-concepto="${k}"><th scope="row"><div class="concepto"><input type="text" value="${esc(c.nombre)}" placeholder="Nuevo concepto" aria-label="Nombre del concepto" maxlength="40"><button class="quitar" aria-label="Quitar ${esc(c.nombre || 'concepto')}" title="Quitar">×</button></div></th>
      ${m.map(i => `<td><input type="number" min="0" step="0.01" inputmode="decimal" data-mes="${i}" value="${c.montos[i] ?? ''}" placeholder="0.00" aria-label="${esc(c.nombre || 'Concepto')}, ${MESES[i]}"></td>`).join('')}<td data-suma></td></tr>`).join('')}
    <tr class="agregar"><td colspan="${columnas}"><button data-agregar="${tipo}">Agregar ${uno}</button></td></tr>
    ${calculada(`Total de ${tipo}`, tipo, 'total')}</tbody>`;

  $('tabla').innerHTML = `<thead><tr><th scope="col">Concepto</th>${m.map(i => `<th scope="col">${MESES[i]}</th>`).join('')}<th scope="col">Total</th></tr></thead>
    <tbody>${calculada('Saldo inicial', 'inicial')}</tbody>
    ${seccion('ingresos', 'Ingresos', 'ingreso')}${seccion('egresos', 'Egresos', 'egreso')}
    <tbody>${calculada('Flujo del mes', 'flujo')}${calculada('Saldo final', 'final', 'total')}</tbody>`;
  if (m[0] === 0) {
    const celda = $('tabla').querySelector('[data-campo=inicial][data-mes="0"]');
    delete celda.dataset.campo;
    celda.innerHTML = `<input type="number" id="saldoInicial" step="0.01" value="${datos.saldoInicial ?? ''}" placeholder="0.00" aria-label="Saldo inicial de enero">`;
  }
  recalcular();
}

// Actualiza solo los números calculados, sin perder el cursor.
function recalcular() {
  const m = meses(), flujo = calcularFlujo(datos), r = resumir(flujo, m);
  $('tabla').querySelectorAll('[data-campo]').forEach(td => {
    const valor = (td.dataset.mes === 'total' ? r : flujo[td.dataset.mes])[td.dataset.campo];
    td.textContent = dinero(valor);
    td.classList.toggle('negativo', valor < 0);
  });
  $('tabla').querySelectorAll('[data-concepto]').forEach(tr => {
    const c = datos[tr.closest('tbody').dataset.tipo][tr.dataset.concepto];
    tr.querySelector('[data-suma]').textContent = dinero(sumar(m.map(i => c.montos[i])));
  });
  $('resumen').innerHTML = [['Saldo inicial', r.inicial], ['Ingresos', r.ingresos], ['Egresos', r.egresos], ['Saldo final', r.final]]
    .map(([t, v]) => `<div><dt>${t}</dt><dd class="${v < 0 ? 'negativo' : ''}">${dinero(v)}</dd></div>`).join('');

  const rojos = flujo.filter(x => x.final < 0).map(x => x.mes.toLowerCase());
  const malos = $('tabla').querySelectorAll('input:invalid').length;
  $('aviso').textContent = malos ? 'Hay montos no válidos y cuentan como cero. Usa números positivos con dos decimales como máximo.'
    : rojos.length ? `El dinero no alcanza en: ${rojos.join(', ')}.` : '';
  guardar();
}

$('tabla').addEventListener('input', e => {
  const campo = e.target, valor = campo.value === '' || !campo.validity.valid ? null : Number(campo.value);
  if (campo.id === 'saldoInicial') datos.saldoInicial = valor;
  else {
    const c = datos[campo.closest('tbody').dataset.tipo][campo.closest('tr').dataset.concepto];
    if (campo.type === 'text') c.nombre = campo.value;
    else c.montos[campo.dataset.mes] = valor;
  }
  recalcular();
});

$('tabla').addEventListener('click', e => {
  const tipo = e.target.dataset.agregar;
  if (tipo) {
    datos[tipo].push({ nombre: '', montos: Array(12).fill(null) });
    pintar();
    $('tabla').querySelector(`[data-tipo=${tipo}] [data-concepto="${datos[tipo].length - 1}"] input`).focus();
  } else if (e.target.matches('.quitar')) {
    const lista = datos[e.target.closest('tbody').dataset.tipo], k = Number(e.target.closest('tr').dataset.concepto), c = lista[k];
    if (c.montos.some(Boolean) && !confirm(`¿Quitar "${c.nombre || 'Sin nombre'}"? Se borran sus montos de los 12 meses.`)) return;
    lista.splice(k, 1);
    pintar();
  }
});

$('periodos').addEventListener('change', e => { vista = { duracion: Number(e.target.value), tramo: 0 }; pintar(); });
$('tramo').addEventListener('change', e => { vista.tramo = Number(e.target.value); pintar(); });

const reemplazar = (nuevos, pregunta) => { if (confirm(pregunta)) { datos = nuevos; pintar(); } };
$('ejemplo').onclick = () => reemplazar(datosEjemplo(), '¿Cargar los datos de ejemplo? Se reemplaza lo que escribiste.');
$('vaciar').onclick = () => reemplazar(datosVacios(), '¿Vaciar todo? Se borran los montos de los 12 meses.');
$('imprimir').onclick = () => print();
$('csv').onclick = () => {
  const m = meses(), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + crearCsv(datos, m)], { type: 'text/csv;charset=utf-8' }));
  a.download = `flujo-${MESES[m[0]]}-${MESES[m.at(-1)]}.csv`.toLowerCase();
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

pintar();
