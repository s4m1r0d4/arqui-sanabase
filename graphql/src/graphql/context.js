import { findSessionUser } from "../services/auth-service.js";
import { HttpError } from "../utils/http-error.js";
import { readSessionPayload } from "../utils/session.js";

function getClientIp(request) {
  const forwardedFor = request.headers["x-forwarded-for"];

  if (typeof forwardedFor === "string" && forwardedFor.length > 0) {
    return forwardedFor.split(",")[0].trim();
  }

  return request.ip ?? "unknown";
}

export async function buildGraphQLContext({ req, res }) {
  const payload = await readSessionPayload(req);
  const session = payload ? await findSessionUser(payload.userId) : null;

  return {
    req,
    res,
    session,
    clientIp: getClientIp(req),
  };
}

export function requireSession(context) {
  if (!context.session) {
    throw new HttpError(401, "No autorizado");
  }

  return context.session;
}

export function requireAdmin(context, message = "No tienes permisos para realizar esta acción") {
  const session = requireSession(context);

  if (session.role !== "admin") {
    throw new HttpError(403, message);
  }

  return session;
}
