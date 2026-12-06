import { Router } from "express";

import { requireSession } from "../middleware/auth.js";
import { createPatient, deletePatient, getPatientById, getPatients, updatePatient } from "../services/patients-service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { HttpError } from "../utils/http-error.js";

const router = Router();

router.use(requireSession);

router.get(
  "/",
  asyncHandler(async (_request, response) => {
    response.json(await getPatients());
  }),
);

router.post(
  "/",
  asyncHandler(async (request, response) => {
    const patient = await createPatient(request.body ?? {});
    response.status(201).json(patient);
  }),
);

router.get(
  "/:id",
  asyncHandler(async (request, response) => {
    const patient = await getPatientById(request.params.id);

    if (!patient) {
      throw new HttpError(404, "Paciente no encontrado");
    }

    response.json(patient);
  }),
);

router.put(
  "/:id",
  asyncHandler(async (request, response) => {
    const patient = await updatePatient(request.params.id, request.body ?? {});

    if (!patient) {
      throw new HttpError(404, "Paciente no encontrado");
    }

    response.json(patient);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (request, response) => {
    if (request.session.role !== "admin") {
      throw new HttpError(403, "No tienes permisos para eliminar pacientes");
    }

    const deleted = await deletePatient(request.params.id);

    if (!deleted) {
      throw new HttpError(404, "Paciente no encontrado");
    }

    response.json({ success: true });
  }),
);

export default router;
