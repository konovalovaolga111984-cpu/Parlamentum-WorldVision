import { createHmac, randomInt } from "crypto";

const SECRET = process.env.JWT_SECRET || "dev-only-secret-change-me-parlamentum-worldvision";

function sign(nonce: string, exp: number, answer: string) {
  return createHmac("sha256", SECRET).update(`${nonce}.${exp}.${answer}`).digest("hex");
}

/** Простая математическая CAPTCHA без внешних сервисов (подменяется на hCaptcha/Turnstile). */
export function createCaptcha() {
  const a = randomInt(2, 15);
  const b = randomInt(2, 12);
  const plus = randomInt(0, 2) === 0;
  const answer = String(plus ? a + b : a * b);
  const nonce = randomInt(0, 1e9).toString(36);
  const exp = Date.now() + 5 * 60_000;
  return {
    question: plus ? `${a} + ${b} = ?` : `${a} × ${b} = ?`,
    token: `${nonce}.${exp}.${sign(nonce, exp, answer)}`,
  };
}

export function verifyCaptcha(token: string, answer: string) {
  const [nonce, expStr, sig] = (token || "").split(".");
  const exp = Number(expStr);
  if (!nonce || !exp || !sig || exp < Date.now()) return false;
  return sign(nonce, exp, String(answer).trim()) === sig;
}
