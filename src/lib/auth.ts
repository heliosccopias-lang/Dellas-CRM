export const SESSION_COOKIE = "dellas_session";
const enc = new TextEncoder();

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "dev-secret";
}

async function sign(value: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  return Buffer.from(sig).toString("base64url");
}

export async function createSessionToken(days = 30) {
  const exp = String(Date.now() + days * 86400_000);
  return `${exp}.${await sign(exp)}`;
}

export async function verifySessionToken(token?: string) {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return (await sign(exp)) === sig;
}

export function checkPassword(pw: string) {
  const expected = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== "production" ? "dellas" : "");
  return Boolean(expected) && pw === expected;
}
