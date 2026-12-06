import { Router } from "express";

import { authenticateUser, createInitialAdmin, findSessionUser, hasUsers } from "../services/auth-service.js";
import {
  buildRateLimitKeys,
  clearFailedLogins,
  getRateLimitStatus,
  registerFailedLogin,
} from "../services/rate-limit-service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { HttpError } from "../utils/http-error.js";
import { clearSessionCookie, createSessionCookie, readSessionPayload } from "../utils/session.js";

const router = Router();

function getClientIp(request) {
  const forwardedFor = request.headers["x-forwarded-for"];

  if (typeof forwardedFor === "string" && forwardedFor.length > 0) {
    return forwardedFor.split(",")[0].trim();
  }

  return request.ip ?? "unknown";
}

router.get(
  "/status",
  asyncHandler(async (_request, response) => {
    response.json({ hasUsers: await hasUsers() });
  }),
);

router.post(
  "/onboarding",
  asyncHandler(async (request, response) => {
    if (await hasUsers()) {
      throw new HttpError(409, "El onboarding inicial ya fue completado");
    }

    const { username, displayName, password } = request.body ?? {};

    if (!username || !displayName || !password) {
      throw new HttpError(400, "Nombre, usuario y contraseña son obligatorios");
    }

    const session = await createInitialAdmin({
      username,
      displayName,
      password,
    });

    await createSessionCookie(response, session);

    response.status(201).json({ user: session });
  }),
);

router.post(
  "/login",
  asyncHandler(async (request, response) => {
    if (!(await hasUsers())) {
      throw new HttpError(409, "Primero debes completar la configuración inicial del sistema");
    }

    const { username, password } = request.body ?? {};

    if (!username || !password) {
      throw new HttpError(400, "Usuario y contraseña son obligatorios");
    }

    const rateLimitKeys = buildRateLimitKeys(username, getClientIp(request));

    for (const rateLimitKey of rateLimitKeys) {
      const rateLimitStatus = await getRateLimitStatus(rateLimitKey);

      if (rateLimitStatus.isBlocked) {
        throw new HttpError(429, "Demasiados intentos fallidos. Intenta nuevamente más tarde.");
      }
    }

    const session = await authenticateUser(username, password);

    if (!session) {
      for (const rateLimitKey of rateLimitKeys) {
        await registerFailedLogin(rateLimitKey);
      }

      throw new HttpError(401, "Credenciales inválidas");
    }

    for (const rateLimitKey of rateLimitKeys) {
      await clearFailedLogins(rateLimitKey);
    }

    await createSessionCookie(response, session);

    response.json({ user: session });
  }),
);

router.post("/logout", (_request, response) => {
  clearSessionCookie(response);
  response.json({ success: true });
});

router.get(
  "/session",
  asyncHandler(async (request, response) => {
    const payload = await readSessionPayload(request);

    if (!payload) {
      throw new HttpError(401, "No autorizado");
    }

    const session = await findSessionUser(payload.userId);

    if (!session) {
      throw new HttpError(401, "No autorizado");
    }

    response.json(session);
  }),
);

export default router;
