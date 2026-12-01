import { HttpsError } from "firebase-functions/v2/https";

export type Team = { name: string; score: number };

export function normalizeTeams(value: unknown): Team[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 8) {
    throw new HttpsError("invalid-argument", "Informe de 2 a 8 equipes.");
  }
  return value.map((item: unknown, index: number) => {
    const record = item !== null && typeof item === "object"
      ? item as Record<string, unknown>
      : {};
    const name = typeof record.name === "string" ? record.name.trim().slice(0, 32) : "";
    if (!name) {
      throw new HttpsError("invalid-argument", `Nome inválido para a equipe ${index + 1}.`);
    }
    return { name, score: 0 };
  });
}

export function validateSeconds(value: unknown): number {
  const seconds = Number(value);
  if (!Number.isInteger(seconds) || seconds < 30 || seconds > 300) {
    throw new HttpsError("invalid-argument", "O tempo deve estar entre 30 e 300 segundos.");
  }
  return seconds;
}

export function normalizeRoomCode(value: unknown): string {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
    throw new HttpsError("invalid-argument", "Código de sala inválido.");
  }
  return code;
}
