import { rateLimit } from "express-rate-limit";

// Mounted after token verification. A shared mobile IP may represent many users.
export function writeLimit(limit: number) {
  return rateLimit({
    windowMs: 15 * 60_000,
    limit,
    keyGenerator: req => req.user!.id,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Demasiados pedidos. Aguarde antes de tentar novamente." },
  });
}
