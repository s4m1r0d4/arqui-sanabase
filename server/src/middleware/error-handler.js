export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  let status = error.status ?? 500;
  let message = error.message ?? "Error interno del servidor";

  if (error.name === "ValidationError") {
    status = 400;
    message = Object.values(error.errors)
      .map((validationError) => validationError.message)
      .join(", ");
  }

  if (error.name === "CastError") {
    status = 400;
    message = "Identificador inválido";
  }

  if (status >= 500) {
    console.error(error);
  }

  response.status(status).json({ error: message });
}
