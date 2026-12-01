import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRoomCode, normalizeTeams, validateSeconds } from "../lib/validation.js";

function errorCode(fn) {
  try { fn(); } catch (error) { return error.code; }
  return null;
}

test("aceita de 2 a 8 equipes e inicializa pontuação", () => {
  const teams = normalizeTeams([{name:"A"}, {name:"B"}]);
  assert.deepEqual(teams, [{name:"A",score:0},{name:"B",score:0}]);
  assert.equal(normalizeTeams(Array.from({length:8},(_,i)=>({name:String(i)}))).length,8);
});

test("rejeita quantidade e nomes inválidos de equipes", () => {
  assert.equal(errorCode(()=>normalizeTeams([{name:"A"}])), "invalid-argument");
  assert.equal(errorCode(()=>normalizeTeams(Array.from({length:9},(_,i)=>({name:String(i)})))), "invalid-argument");
  assert.equal(errorCode(()=>normalizeTeams([{name:"A"},{name:"  "} ])), "invalid-argument");
});

test("valida limites inclusivos de duração", () => {
  assert.equal(validateSeconds(30),30);
  assert.equal(validateSeconds(300),300);
  for (const value of [29,301,30.5,"abc",null]) {
    assert.equal(errorCode(()=>validateSeconds(value)), "invalid-argument");
  }
});

test("normaliza código válido e rejeita caracteres ambíguos ou tamanho incorreto", () => {
  assert.equal(normalizeRoomCode(" abcd23 "), "ABCD23");
  for (const value of ["ABCDE","ABCDEF","ABC0EF","ABC1EF",null]) {
    assert.equal(errorCode(()=>normalizeRoomCode(value)), "invalid-argument");
  }
});
