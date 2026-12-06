import { findSessionUser } from "../services/auth-service.js";
import { HttpError } from "../utils/http-error.js";
import { readSessionPayload } from "../utils/session.js";

export async function requireSession(request, _response, next) {
  try {
    const payload = await readSessionPayload(request);

    if (!payload) {
      throw new HttpError(401, "No autorizado");
    }

    const session = await findSessionUser(payload.userId);

    if (!session) {
      throw new HttpError(401, "No autorizado");
    }

    request.session = session;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(message = "No tienes permisos para realizar esta acción") {
  return (request, _response, next) => {
    if (!request.session) {
      next(new HttpError(401, "No autorizado"));
      return;
    }

    if (request.session.role !== "admin") {
      next(new HttpError(403, message));
      return;
    }

    next();
  };
}
