import { Router } from "express";

import { requireAdmin, requireSession } from "../middleware/auth.js";
import { createUser, deleteUser, listUsers, updateUser } from "../services/users-service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { HttpError } from "../utils/http-error.js";

const router = Router();

router.use(requireSession);
router.use(requireAdmin("No tienes permisos para administrar usuarios"));

router.get(
  "/",
  asyncHandler(async (_request, response) => {
    response.json(await listUsers());
  }),
);

router.post(
  "/",
  asyncHandler(async (request, response) => {
    const { username, displayName, password, role } = request.body ?? {};

    if (!username || !displayName || !password || !role) {
      throw new HttpError(400, "Nombre, usuario, rol y contraseña son obligatorios");
    }

    const user = await createUser({
      username,
      displayName,
      password,
      role,
    });

    response.status(201).json(user);
  }),
);

router.put(
  "/:id",
  asyncHandler(async (request, response) => {
    const { displayName, role, password } = request.body ?? {};

    if (!displayName || !role) {
      throw new HttpError(400, "Nombre y rol son obligatorios");
    }

    const user = await updateUser(
      request.params.id,
      {
        displayName,
        role,
        password,
      },
      request.session.userId,
    );

    response.json(user);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (request, response) => {
    await deleteUser(request.params.id, request.session.userId);
    response.json({ success: true });
  }),
);

export default router;
