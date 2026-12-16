import { test } from 'node:test';
import assert from 'node:assert/strict';
import { automaticEnd, timeRangesOverlap } from '../shared/agenda.ts';
test('aplicação de 120 minutos',()=>assert.equal(automaticEnd('14:00',120),'16:00'));
test('manutenção de 60 minutos',()=>assert.equal(automaticEnd('14:00',60),'15:00'));
test('duração configurável e transporte de minutos',()=>assert.equal(automaticEnd('14:45',90),'16:15'));
test('limite do dia',()=>{assert.equal(automaticEnd('22:00',120),'');assert.equal(automaticEnd('23:00',59),'23:59');});
test('rejeita entradas inválidas',()=>{for(const t of ['','24:00','12:60','9:00'])assert.equal(automaticEnd(t,60),'');for(const d of [0,-15,NaN,1.5])assert.equal(automaticEnd('14:00',d),'');});
test('permite atendimentos consecutivos e rejeita sobreposições',()=>{
  const bookedStart='14:00',bookedEnd='16:00';
  for(const [start,end] of [['12:00','14:00'],['16:00','17:00'],['16:00','18:00']])assert.equal(timeRangesOverlap(start,end,bookedStart,bookedEnd),false);
  for(const [start,end] of [['13:00','15:00'],['14:00','16:00'],['15:00','16:00'],['15:30','16:30']])assert.equal(timeRangesOverlap(start,end,bookedStart,bookedEnd),true);
});
