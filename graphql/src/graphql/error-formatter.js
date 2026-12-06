import { unwrapResolverError } from "@apollo/server/errors";

import { HttpError } from "../utils/http-error.js";

export function formatGraphQLError(formattedError, error) {
  const originalError = unwrapResolverError(error);

  if (originalError instanceof HttpError) {
    return {
      ...formattedError,
      message: originalError.message,
      extensions: {
        ...formattedError.extensions,
        code: originalError.code,
        status: originalError.status,
      },
    };
  }

  if (originalError?.name === "ValidationError") {
    const message = Object.values(originalError.errors)
      .map((validationError) => validationError.message)
      .join(", ");

    return {
      ...formattedError,
      message,
      extensions: {
        ...formattedError.extensions,
        code: "BAD_USER_INPUT",
        status: 400,
      },
    };
  }

  if (originalError?.name === "CastError") {
    return {
      ...formattedError,
      message: "Identificador inválido",
      extensions: {
        ...formattedError.extensions,
        code: "BAD_USER_INPUT",
        status: 400,
      },
    };
  }

  if (originalError && formattedError.extensions?.code === "INTERNAL_SERVER_ERROR") {
    console.error(originalError);
  }

  return formattedError;
}
