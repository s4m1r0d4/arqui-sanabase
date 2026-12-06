import { User } from "../models/user.js";
import { HttpError } from "../utils/http-error.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { validatePasswordStrength } from "../utils/password-policy.js";

function toSession(user) {
  return {
    userId: String(user._id),
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  };
}

export async function hasUsers() {
  return (await User.countDocuments()) > 0;
}

export async function createInitialAdmin({ username, displayName, password }) {
  if (await hasUsers()) {
    throw new HttpError(409, "El onboarding inicial ya fue completado");
  }

  const passwordValidation = validatePasswordStrength(password);

  if (!passwordValidation.isValid) {
    throw new HttpError(400, passwordValidation.errors[0]);
  }

  const now = new Date().toISOString();

  try {
    const user = await User.create({
      username: username.trim(),
      displayName,
      role: "admin",
      passwordHash: await hashPassword(password),
      createdAt: now,
      lastUpdated: now,
    });

    return toSession(user);
  } catch (error) {
    if (error?.code === 11000) {
      throw new HttpError(409, "Ese nombre de usuario ya existe");
    }

    throw error;
  }
}

export async function authenticateUser(username, password) {
  const user = await User.findOne({
    username: username.trim(),
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return null;
  }

  return toSession(user);
}

export async function findSessionUser(userId) {
  const user = await User.findById(userId);

  if (!user) {
    return null;
  }

  return toSession(user);
}
