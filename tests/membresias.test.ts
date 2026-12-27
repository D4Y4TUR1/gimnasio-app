// Reglas de vencimiento y montos (utils/membresias.ts).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  addMonthsClamped,
  calcularVencimiento,
  calcularVencimientoRenovacion,
  estaActiva,
  mismoDia,
  inferirDiaVencimiento,
  resultadoRegistro,
  resultadoRenovacion,
  sumarMontos,
  vencimientoAlEditarUltima,
  vencimientoAntesDeLaUltima,
} from '../utils/membresias.ts';

const dia = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const fmt = (date: Date) => `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;

/** El vencimiento se guarda como el último día válido a las 23:59:59.999. */
const assertVence = (actual: Date, esperado: Date) => {
  assert.equal(fmt(actual), fmt(esperado));
  assert.deepEqual([actual.getHours(), actual.getMinutes(), actual.getSeconds(), actual.getMilliseconds()], [23, 59, 59, 999]);
};

describe('addMonthsClamped', () => {
  const casos: [Date, number, Date][] = [
    [dia(2026, 1, 31), 1, dia(2026, 2, 28)], // antes: 03/03
    [dia(2028, 1, 31), 1, dia(2028, 2, 29)], // año bisiesto
    [dia(2026, 3, 31), 1, dia(2026, 4, 30)],
    [dia(2026, 8, 31), 6, dia(2027, 2, 28)], // cruza de año
    [dia(2026, 11, 15), 1, dia(2026, 12, 15)],
    [dia(2026, 12, 31), 2, dia(2027, 2, 28)],
  ];
  for (const [desde, meses, esperado] of casos) {
    test(`${fmt(desde)} + ${meses} mes(es) → ${fmt(esperado)}`, () => {
      assert.equal(fmt(addMonthsClamped(desde, meses)), fmt(esperado));
    });
  }
});

describe('calcularVencimiento (registro, edición y renovación vencida)', () => {
  test('plan de 1 mes: mismo día del mes siguiente', () => {
    assertVence(calcularVencimiento(dia(2026, 11, 1), { meses: 1 }), dia(2026, 12, 1));
  });
  test('plan de 1 mes el 31/01 vence el 28/02 (corrección: antes 03/03)', () => {
    assertVence(calcularVencimiento(dia(2026, 1, 31), { meses: 1 }), dia(2026, 2, 28));
  });
  test('plan de 30 días: el día de inicio cuenta como día 1', () => {
    assertVence(calcularVencimiento(dia(2026, 11, 1), { dias: 30 }), dia(2026, 11, 30));
  });
  test('plan de 1 día vence el mismo día', () => {
    assertVence(calcularVencimiento(dia(2026, 11, 25), { dias: 1 }), dia(2026, 11, 25));
  });
  test('ignora la hora de la fecha de inicio', () => {
    assertVence(calcularVencimiento(new Date(2026, 10, 1, 18, 45), { dias: 30 }), dia(2026, 11, 30));
  });
});

describe('calcularVencimientoRenovacion', () => {
  const hoy = new Date(2026, 10, 20, 10, 0); // 20/11/2026

  test('activa + plan por días: los días nuevos empiezan al día siguiente (corrección: antes perdía un día)', () => {
    // Vence el 30/11 y renueva 30 días: cubre del 01/12 al 30/12.
    assertVence(calcularVencimientoRenovacion(new Date(2026, 10, 30, 23, 59, 59, 999), { dias: 30 }, hoy), dia(2026, 12, 30));
  });
  test('activa + plan por meses: mismo día N meses después del vencimiento actual', () => {
    assertVence(calcularVencimientoRenovacion(new Date(2026, 10, 15, 23, 59, 59, 999), { meses: 1 }, dia(2026, 11, 10)), dia(2026, 12, 15));
    assertVence(calcularVencimientoRenovacion(new Date(2026, 10, 15, 23, 59, 59, 999), { meses: 3 }, dia(2026, 11, 10)), dia(2027, 2, 15));
  });
  test('activa a fin de mes: se ajusta al último día del mes destino', () => {
    const hoyEnero = dia(2026, 1, 20);
    assertVence(calcularVencimientoRenovacion(new Date(2026, 0, 31, 23, 59, 59, 999), { meses: 1 }, hoyEnero), dia(2026, 2, 28));
  });
  test('renovaciones mensuales seguidas desde el 31 no pierden días después de febrero', () => {
    // 31/01 → 28/02 → 31/03 → 30/04 → 31/05 (antes de la corrección quedaba 28/03, 28/04…)
    const esperados = [dia(2026, 2, 28), dia(2026, 3, 31), dia(2026, 4, 30), dia(2026, 5, 31)];
    let vence = new Date(2026, 0, 31, 23, 59, 59, 999);
    for (const esperado of esperados) {
      const hoyRenovacion = new Date(vence.getFullYear(), vence.getMonth(), vence.getDate() - 5);
      vence = calcularVencimientoRenovacion(vence, { meses: 1 }, hoyRenovacion);
      assertVence(vence, esperado);
    }
  });
  test('vence el 30/01 (no es fin de mes): se ajusta a 28/02 sin perder un día', () => {
    assertVence(calcularVencimientoRenovacion(new Date(2026, 0, 30, 23, 59, 59, 999), { meses: 1 }, dia(2026, 1, 20)), dia(2026, 2, 28));
  });
  test('vence a fin de un mes de 30 días: la renovación vence a fin del mes siguiente', () => {
    assertVence(calcularVencimientoRenovacion(new Date(2026, 10, 30, 23, 59, 59, 999), { meses: 1 }, hoy), dia(2026, 12, 31));
  });
  test('vence hoy cuenta como activa', () => {
    assertVence(calcularVencimientoRenovacion(new Date(2026, 10, 20, 23, 59, 59, 999), { dias: 10 }, hoy), dia(2026, 11, 30));
  });
  test('vencida: empieza hoy y el día de hoy cuenta como día 1', () => {
    assertVence(calcularVencimientoRenovacion(new Date(2026, 9, 31, 23, 59, 59, 999), { dias: 30 }, hoy), dia(2026, 12, 19));
    assertVence(calcularVencimientoRenovacion(new Date(2026, 9, 31, 23, 59, 59, 999), { meses: 1 }, hoy), dia(2026, 12, 20));
  });
});

test('estaActiva: activa hasta el final del último día', () => {
  const vence = new Date(2026, 10, 20, 23, 59, 59, 999);
  assert.equal(estaActiva(vence, new Date(2026, 10, 20, 22, 0)), true);
  assert.equal(estaActiva(vence, new Date(2026, 10, 21, 0, 1)), false);
});

test('sumarMontos: montos faltantes o no numéricos cuentan como 0', () => {
  assert.equal(sumarMontos([{ monto: 100 }, { monto: 50.5 }, {}, { monto: 'x' }, { monto: '20' }]), 170.5);
  assert.equal(sumarMontos([]), 0);
});

test('mismoDia ignora la hora', () => {
  assert.equal(mismoDia(new Date(2026, 10, 20, 0, 0), new Date(2026, 10, 20, 23, 59)), true);
  assert.equal(mismoDia(new Date(2026, 10, 20, 23, 59), new Date(2026, 10, 21, 0, 0)), false);
});

describe('día original de vencimiento (planes por meses)', () => {
  const fin = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  const mes = { meses: 1 };
  const renovarVarias = (desde: Date, dia: number, veces: number, hoy: (v: Date) => Date) => {
    const vencimientos: string[] = [];
    let actual = { vence: fin(desde), dia };
    for (let k = 0; k < veces; k++) {
      actual = resultadoRenovacion(actual.vence, mes, hoy(actual.vence), actual.dia);
      vencimientos.push(fmt(actual.vence));
    }
    return vencimientos;
  };
  const unosDiasAntes = (v: Date) => new Date(v.getFullYear(), v.getMonth(), v.getDate() - 3);

  test('vuelve a su día aunque febrero lo adelante', () => {
    assert.deepEqual(renovarVarias(dia(2026, 1, 29), 29, 3, unosDiasAntes), ['28/2/2026', '29/3/2026', '29/4/2026']);
    assert.deepEqual(renovarVarias(dia(2026, 1, 30), 30, 3, unosDiasAntes), ['28/2/2026', '30/3/2026', '30/4/2026']);
    assert.deepEqual(renovarVarias(dia(2026, 1, 31), 31, 4, unosDiasAntes), ['28/2/2026', '31/3/2026', '30/4/2026', '31/5/2026']);
  });

  test('en año bisiesto febrero tiene 29 días', () => {
    assert.deepEqual(renovarVarias(dia(2028, 1, 29), 29, 2, unosDiasAntes), ['29/2/2028', '29/3/2028']);
    assert.deepEqual(renovarVarias(dia(2028, 1, 30), 30, 2, unosDiasAntes), ['29/2/2028', '30/3/2028']);
    assert.deepEqual(renovarVarias(dia(2028, 1, 31), 31, 2, unosDiasAntes), ['29/2/2028', '31/3/2028']);
  });

  test('un 30 que cae a fin de mes sigue en 30 (ya no salta al 31)', () => {
    assert.deepEqual(renovarVarias(dia(2026, 11, 30), 30, 2, unosDiasAntes), ['30/12/2026', '30/1/2027']);
  });

  test('el registro y la renovación ya vencida fijan el día; un plan por días lo cambia', () => {
    assert.equal(resultadoRegistro(dia(2026, 1, 31), mes).dia, 31);
    assert.equal(fmt(resultadoRegistro(dia(2026, 1, 31), mes).vence), '28/2/2026');
    assert.equal(resultadoRenovacion(fin(dia(2026, 3, 1)), mes, dia(2026, 3, 10), 31).dia, 10);
    assert.equal(resultadoRenovacion(fin(dia(2026, 3, 1)), { dias: 30 }, dia(2026, 2, 20), 1).dia, 31);
  });

  test('miembros de antes: el día sale de su vencimiento, o del registro si caía a fin de mes', () => {
    assert.equal(inferirDiaVencimiento(dia(2026, 12, 15)), 15);
    assert.equal(inferirDiaVencimiento(dia(2026, 2, 28), dia(2026, 1, 31)), 31);
    assert.equal(inferirDiaVencimiento(dia(2026, 2, 28), dia(2025, 11, 5)), 28);
    assert.equal(inferirDiaVencimiento(dia(2026, 11, 30), dia(2026, 10, 30)), 30);
    assert.equal(inferirDiaVencimiento(dia(2026, 3, 31), dia(2026, 1, 30)), 30); // el cálculo de antes lo había llevado al 31
  });
});

describe('editar la última inscripción (renovación anticipada)', () => {
  const finDe = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  const mes = { meses: 1 };
  const dias30 = { dias: 30 };

  test('si era el registro, el plan empieza en la fecha', () => {
    assertVence(vencimientoAlEditarUltima(null, dia(2026, 11, 1), dias30).vence, dia(2026, 11, 30));
  });

  test('renovación anticipada: al cambiar la fecha de pago se siguen sumando los días que quedaban', () => {
    // Vencía el 15/12; renovó 1 mes el 10/12 (vence 15/01). Se corrige la fecha de pago al 12/12.
    const anterior = { vence: finDe(dia(2026, 12, 15)), dia: 15 };
    assertVence(vencimientoAlEditarUltima(anterior, dia(2026, 12, 12), mes).vence, dia(2027, 1, 15));
    // Al cambiar el plan por 30 días: 16/12 al 14/01
    assertVence(vencimientoAlEditarUltima(anterior, dia(2026, 12, 12), dias30).vence, dia(2027, 1, 14));
  });

  test('si con la fecha nueva ya había vencido, el plan empieza en esa fecha', () => {
    assertVence(vencimientoAlEditarUltima({ vence: finDe(dia(2026, 12, 15)), dia: 15 }, dia(2026, 12, 20), dias30).vence, dia(2027, 1, 18));
  });

  test('el vencimiento anterior: el guardado en la renovación, o el que da rehacer el historial', () => {
    const planes: Record<string, { dias?: number; meses?: number }> = { Mensual: mes, '30 días': dias30 };
    const duracionDe = (i: { plan: string }) => planes[i.plan];
    const registro = { fecha: dia(2026, 11, 1), plan: 'Mensual' }; // vence 01/12
    // Renovación de antes (sin el campo), anticipada: el 25/11, 30 días → vence 31/12
    const renovacion = { fecha: dia(2026, 11, 25), plan: '30 días' };
    assert.equal(vencimientoAntesDeLaUltima([registro], duracionDe, finDe(dia(2026, 12, 1))), null);
    const rehecho = vencimientoAntesDeLaUltima([registro, renovacion], duracionDe, finDe(dia(2026, 12, 31)));
    assert.equal(fmt(rehecho!.vence), '1/12/2026');
    assert.equal(rehecho!.dia, 1);
    // Si el historial no llega al vencimiento guardado, no se adivina
    assert.equal(vencimientoAntesDeLaUltima([registro, renovacion], duracionDe, finDe(dia(2027, 1, 5))), null);
    // Si un plan ya no existe, tampoco
    assert.equal(vencimientoAntesDeLaUltima([registro, { fecha: dia(2026, 11, 25), plan: 'Viejo' }], duracionDe, finDe(dia(2026, 12, 31))), null);
    // Una renovación nueva trae los suyos
    const guardado = finDe(dia(2026, 12, 1));
    assert.deepEqual(
      vencimientoAntesDeLaUltima([registro, { ...renovacion, vencimientoAnterior: guardado, diaVencimientoAnterior: 31 }], duracionDe, finDe(dia(2027, 6, 1))),
      { vence: guardado, dia: 31 },
    );
  });
});
