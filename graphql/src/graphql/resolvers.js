import mongoose from "mongoose";

import { authenticateUser, createInitialAdmin, hasUsers } from "../services/auth-service.js";
import {
  createPatient,
  deletePatient,
  getPatientById,
  getPatients,
  updatePatient,
} from "../services/patients-service.js";
import {
  buildRateLimitKeys,
  clearFailedLogins,
  getRateLimitStatus,
  registerFailedLogin,
} from "../services/rate-limit-service.js";
import {
  createUser,
  deleteUser,
  getUserById,
  listUsers,
  updateUser,
} from "../services/users-service.js";
import { HttpError } from "../utils/http-error.js";
import { clearSessionCookie, createSessionCookie } from "../utils/session.js";
import { requireAdmin, requireSession } from "./context.js";

export const resolvers = {
  Query: {
    health: () => {
      const databaseConnected = mongoose.connection.readyState === 1;

      return {
        status: databaseConnected ? "ok" : "degraded",
        database: databaseConnected ? "connected" : "disconnected",
      };
    },

    authStatus: async () => ({
      hasUsers: await hasUsers(),
    }),

    session: (_parent, _args, context) => requireSession(context),

    patients: async (_parent, _args, context) => {
      requireSession(context);
      return getPatients();
    },

    patient: async (_parent, { id }, context) => {
      requireSession(context);
      const patient = await getPatientById(id);

      if (!patient) {
        throw new HttpError(404, "Paciente no encontrado");
      }

      return patient;
    },

    users: async (_parent, _args, context) => {
      requireAdmin(context, "No tienes permisos para administrar usuarios");
      return listUsers();
    },

    user: async (_parent, { id }, context) => {
      requireAdmin(context, "No tienes permisos para administrar usuarios");
      const user = await getUserById(id);

      if (!user) {
        throw new HttpError(404, "Usuario no encontrado");
      }

      return user;
    },
  },

  Mutation: {
    onboarding: async (_parent, { input }, context) => {
      if (await hasUsers()) {
        throw new HttpError(409, "El onboarding inicial ya fue completado");
      }

      const { username, displayName, password } = input ?? {};

      if (!username || !displayName || !password) {
        throw new HttpError(400, "Nombre, usuario y contraseña son obligatorios");
      }

      const session = await createInitialAdmin({
        username,
        displayName,
        password,
      });

      const token = await createSessionCookie(context.res, session);

      return {
        user: session,
        token,
      };
    },

    login: async (_parent, { input }, context) => {
      if (!(await hasUsers())) {
        throw new HttpError(409, "Primero debes completar la configuración inicial del sistema");
      }

      const { username, password } = input ?? {};

      if (!username || !password) {
        throw new HttpError(400, "Usuario y contraseña son obligatorios");
      }

      const rateLimitKeys = buildRateLimitKeys(username, context.clientIp);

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

      const token = await createSessionCookie(context.res, session);

      return {
        user: session,
        token,
      };
    },

    logout: (_parent, _args, context) => {
      clearSessionCookie(context.res);
      return { success: true };
    },

    createPatient: async (_parent, { input }, context) => {
      requireSession(context);
      return createPatient(input ?? {});
    },

    updatePatient: async (_parent, { id, input }, context) => {
      requireSession(context);
      const patient = await updatePatient(id, input ?? {});

      if (!patient) {
        throw new HttpError(404, "Paciente no encontrado");
      }

      return patient;
    },

    deletePatient: async (_parent, { id }, context) => {
      requireAdmin(context, "No tienes permisos para eliminar pacientes");
      const deleted = await deletePatient(id);

      if (!deleted) {
        throw new HttpError(404, "Paciente no encontrado");
      }

      return { success: true };
    },

    createUser: async (_parent, { input }, context) => {
      requireAdmin(context, "No tienes permisos para administrar usuarios");
      const { username, displayName, password, role } = input ?? {};

      if (!username || !displayName || !password || !role) {
        throw new HttpError(400, "Nombre, usuario, rol y contraseña son obligatorios");
      }

      return createUser({
        username,
        displayName,
        password,
        role,
      });
    },

    updateUser: async (_parent, { id, input }, context) => {
      const session = requireAdmin(context, "No tienes permisos para administrar usuarios");
      const { displayName, role, password } = input ?? {};

      if (!displayName || !role) {
        throw new HttpError(400, "Nombre y rol son obligatorios");
      }

      return updateUser(
        id,
        {
          displayName,
          role,
          password,
        },
        session.userId,
      );
    },

    deleteUser: async (_parent, { id }, context) => {
      const session = requireAdmin(context, "No tienes permisos para administrar usuarios");
      await deleteUser(id, session.userId);
      return { success: true };
    },
  },
};
