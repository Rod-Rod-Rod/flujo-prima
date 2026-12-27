# Flujo Prima

Calculadora web de flujo de efectivo por trimestre, cuatrimestre, semestre o año.

**Ver en línea:** https://rod-rod-rod.github.io/flujo-prima/

- **Materia:** Contabilidad II, 2024
- **Original:** https://github.com/Rod-Rod-Rod/conta2
- **Autoría:** proyecto en grupo

Esta es la versión mejorada del proyecto original.

## Qué hace

- Todos los periodos usan los mismos 12 meses, así que cada dato se escribe una sola vez.
- El saldo final de cada mes pasa solo al siguiente, hasta diciembre.
- Permite agregar, renombrar y quitar ingresos y egresos.
- Avisa en qué meses no alcanza el dinero.
- Guarda los datos en el navegador, descarga CSV e imprime.

Los datos de ejemplo son inventados.

## Uso

Abre `index.html` en el navegador. No hay que instalar nada.

## Pruebas

```
node --test
```
