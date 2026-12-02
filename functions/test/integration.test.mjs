import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";

const projectId = process.env.GCLOUD_PROJECT || "demo-imagem-acao-historico";
const region = "us-central1";
const functionsBase = `http://127.0.0.1:5001/${projectId}/${region}`;
const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const databaseBase = "http://127.0.0.1:9000";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIREBASE_DATABASE_EMULATOR_HOST = "127.0.0.1:9000";
const adminApp = initializeApp({ projectId, databaseURL: `https://${projectId}.firebaseio.com` }, "integration-tests");
const adminAuth = getAuth(adminApp);
const adminDb = getDatabase(adminApp);

after(async () => {
  await deleteApp(adminApp);
});

async function authRequest(path, body) {
  const response = await fetch(`${authBase}/${path}?key=fake-api-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = await response.json();
  assert.equal(response.ok, true, JSON.stringify(payload));
  return payload;
}

async function createUser(email) {
  const created = await authRequest("accounts:signUp", {
    email, password: "test-password-123", returnSecureToken: true
  });
  return created;
}

async function setClaims(user, claims) {
  await adminAuth.updateUser(user.localId, { emailVerified: true });
  await adminAuth.setCustomUserClaims(user.localId, claims);
  return authRequest("accounts:signInWithPassword", {
    email: user.email, password: "test-password-123", returnSecureToken: true
  });
}

async function callFunction(name, token, data = {}) {
  const response = await fetch(`${functionsBase}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ data })
  });
  return { response, payload: await response.json() };
}

async function expectCallableError(name, token, data, status) {
  const result = await callFunction(name, token, data);
  assert.equal(result.response.ok, false, JSON.stringify(result.payload));
  assert.equal(result.payload.error?.status, status, JSON.stringify(result.payload));
}

let admin;
let host;
let playerOne;
let playerTwo;
let roomCode;
let playerWinner;

before(async () => {
  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  admin = await setClaims(await createUser(`admin-${stamp}@example.test`), { admin: true });
  host = await createUser(`host-${stamp}@example.test`);
  playerOne = await createUser(`player-one-${stamp}@example.test`);
  playerTwo = await createUser(`player-two-${stamp}@example.test`);
});

test("createRoom exige autenticação e claim administrativa verificada", async () => {
  await expectCallableError("createRoom", null, { teams: [{name:"A"},{name:"B"}], seconds:60 }, "UNAUTHENTICATED");
  await expectCallableError("createRoom", host.idToken, { teams: [{name:"A"},{name:"B"}], seconds:60 }, "PERMISSION_DENIED");
  const result = await callFunction("createRoom", admin.idToken, {
    title: "Teste de integração", seconds: 60, teams: [{name:"Equipe A"},{name:"Equipe B"}]
  });
  assert.equal(result.response.ok, true, JSON.stringify(result.payload));
  roomCode = result.payload.result.roomCode;
  assert.match(roomCode, /^[A-HJ-NP-Z2-9]{6}$/);
  const storedRoom = await fetch(`${databaseBase}/rooms/${roomCode}.json?ns=${projectId}`).then(response => response.json());
  assert.ok(storedRoom, `A sala ${roomCode} deve estar persistida no namespace ${projectId}`);
  assert.equal(storedRoom.meta.hostUid, admin.localId ?? admin.uid);

  // Diagnose path/namespace discrepancies before testing the transaction.
  const storedMetaRest = await fetch(`${databaseBase}/rooms/${roomCode}/meta.json?ns=${projectId}`).then(response => response.json());
  const storedMetaAdmin = (await adminDb.ref(`rooms/${roomCode}/meta`).get()).val();
  assert.ok(storedMetaRest, `REST não encontrou rooms/${roomCode}/meta no namespace ${projectId}: ${JSON.stringify(storedMetaRest)}`);
  assert.ok(storedMetaAdmin, `Admin SDK não encontrou rooms/${roomCode}/meta; REST retornou: ${JSON.stringify(storedMetaRest)}`);
  assert.equal(storedMetaRest.hostUid, storedRoom.meta.hostUid, "REST da meta diverge da sala completa");
  assert.equal(storedMetaAdmin.hostUid, storedRoom.meta.hostUid, "Admin SDK e REST divergem na meta");
  console.log("Diagnóstico da sala:", JSON.stringify({ roomCode, projectId, restMeta: storedMetaRest, adminMeta: storedMetaAdmin }));
});

test("createRoom rejeita payload inválido", async () => {
  await expectCallableError("createRoom", admin.idToken, { teams: [{name:"Única"}], seconds:60 }, "INVALID_ARGUMENT");
  await expectCallableError("createRoom", admin.idToken, { teams: [{name:"A"},{name:"B"}], seconds:301 }, "INVALID_ARGUMENT");
});

test("claimPlayerSeat trata sala inexistente, professor e reserva concorrente", async () => {
  await expectCallableError("claimPlayerSeat", playerOne.idToken, { roomCode: "ZZZZZZ" }, "NOT_FOUND");
  await expectCallableError("claimPlayerSeat", admin.idToken, { roomCode }, "FAILED_PRECONDITION");

  const results = await Promise.all([
    callFunction("claimPlayerSeat", playerOne.idToken, { roomCode }),
    callFunction("claimPlayerSeat", playerTwo.idToken, { roomCode })
  ]);
  assert.equal(results.filter(item => item.response.ok).length, 1, JSON.stringify(results.map(x => x.payload)));
  const winnerIndex = results.findIndex(item => item.response.ok);
  playerWinner = winnerIndex === 0 ? playerOne : playerTwo;
  assert.equal(results.filter(item => item.payload.error?.status === "ALREADY_EXISTS").length, 1,
    JSON.stringify(results.map(x => x.payload)));
});

test("claimPlayerSeat é idempotente para o UID que já reservou a vaga", async () => {
  assert.ok(playerWinner, "O teste de concorrência deve ter identificado o vencedor");
  const repeated = await callFunction("claimPlayerSeat", playerWinner.idToken, { roomCode });
  assert.equal(repeated.response.ok, true, JSON.stringify(repeated.payload));
});

test("checkAdminAccess diferencia conta comum e administrador verificado", async () => {
  const ordinary = await callFunction("checkAdminAccess", host.idToken);
  assert.equal(ordinary.response.ok, true);
  assert.equal(ordinary.payload.result.authorized, false);
  const privileged = await callFunction("checkAdminAccess", admin.idToken);
  assert.equal(privileged.response.ok, true);
  assert.equal(privileged.payload.result.authorized, true);
});
