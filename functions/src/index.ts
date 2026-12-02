import { randomBytes } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getDatabase, ServerValue } from "firebase-admin/database";
import { HttpsError, onCall, type CallableRequest } from "firebase-functions/v2/https";
import { normalizeRoomCode, normalizeTeams, validateSeconds } from "./validation.js";

const projectId = process.env.GCLOUD_PROJECT ?? "demo-imagem-acao-historico";
const isEmulator = process.env.FUNCTIONS_EMULATOR === "true";

if (isEmulator) {
  process.env.FIREBASE_DATABASE_EMULATOR_HOST ??= "127.0.0.1:9000";
}

initializeApp({
  // The Admin SDK derives the emulator namespace from this URL when
  // FIREBASE_DATABASE_EMULATOR_HOST is set. Use the legacy project namespace
  // expected by the integration tests and their REST API requests.
  databaseURL: isEmulator
    ? `https://${projectId}.firebaseio.com`
    : process.env.DATABASE_URL
      ?? `https://${projectId}-default-rtdb.firebaseio.com`
});
const db = getDatabase();

type Team = { name: string; score: number };

function requireAuth(request: CallableRequest<unknown>): string {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Faça login para continuar.");
  return uid;
}

function requireAdmin(request: CallableRequest<unknown>): string {
  const uid = requireAuth(request);
  const token = request.auth?.token;
  if (token?.admin !== true) {
    throw new HttpsError("permission-denied", "Esta conta não possui autorização administrativa.");
  }
  if (token.email_verified !== true) {
    throw new HttpsError("permission-denied", "Verifique o e-mail da conta administrativa.");
  }
  return uid;
}

function cleanText(value: unknown, fallback: string, max: number): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().slice(0, max);
  return cleaned || fallback;
}


function newRoomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

/**
 * Creates a room with the same initial public/private shape used by the
 * current client. This endpoint does not expose or select any card content.
 */
export const createRoom = onCall(async (request) => {
  const uid = requireAdmin(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const teams = normalizeTeams(data.teams);
  const seconds = validateSeconds(data.seconds);
  const title = cleanText(data.title, "Desafio de História", 80);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = newRoomCode();
    const roomRef = db.ref(`rooms/${code}`);
    const result = await roomRef.transaction((current) => {
      if (current !== null) return;
      return {
        meta: {
          hostUid: uid,
          playerUid: null,
          createdAt: ServerValue.TIMESTAMP
        },
        public: {
          title,
          teams,
          currentTeam: 0,
          remaining: seconds,
          status: "waiting",
          message: "Prepare o quadro e o marcador!",
          roundActive: false,
          updatedAt: ServerValue.TIMESTAMP
        },
        private: { used: [], currentCard: null }
      };
    }, undefined, false);
    if (result.committed) return { roomCode: code };
  }
  throw new HttpsError("resource-exhausted", "Não foi possível gerar um código de sala. Tente novamente.");
});

/** Atomically reserves the single representative seat for an authenticated user. */
export const claimPlayerSeat = onCall(async (request) => {
  const uid = requireAuth(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const code = normalizeRoomCode(data.roomCode);
  const metaRef = db.ref(`rooms/${code}/meta`);
  const result = await metaRef.transaction((current) => {
    if (current === null || typeof current !== "object") return;
    const meta = current as Record<string, unknown>;

    // Validate room ownership and reserve the seat atomically in the same transaction.
    if (typeof meta.hostUid !== "string" || !meta.hostUid) return;
    if (meta.hostUid === uid) return;
    if (meta.playerUid != null && meta.playerUid !== uid) return;

    return { ...meta, playerUid: uid };
  }, undefined, false);

  if (!result.committed) {
    const snapshot = result.snapshot.val() as Record<string, unknown> | null;
    if (snapshot === null) {
      throw new HttpsError("not-found", "Sala não encontrada.");
    }
    if (snapshot.hostUid === uid) {
      throw new HttpsError("failed-precondition", "O professor não pode ocupar a vaga de representante.");
    }
    if (typeof snapshot.hostUid !== "string" || !snapshot.hostUid) {
      throw new HttpsError("failed-precondition", "A sala não possui um professor responsável válido.");
    }
    throw new HttpsError("already-exists", "Esta sala já possui um representante conectado.");
  }

  const committedMeta = result.snapshot.val() as Record<string, unknown> | null;
  if (committedMeta?.playerUid !== uid) {
    throw new HttpsError("aborted", "Não foi possível confirmar a reserva da vaga. Tente novamente.");
  }
  return { roomCode: code, joined: true };
});

/** Returns only the caller's authorization status; it never grants claims. */
export const checkAdminAccess = onCall(async (request) => {
  const uid = requireAuth(request);
  try {
    requireAdmin(request);
    return { authorized: true, uid };
  } catch (error) {
    if (error instanceof HttpsError && error.code === "permission-denied") {
      return { authorized: false, uid };
    }
    throw error;
  }
});
