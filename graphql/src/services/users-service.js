import { User } from "../models/user.js";
import { HttpError } from "../utils/http-error.js";
import { hashPassword } from "../utils/password.js";
import { validatePasswordStrength } from "../utils/password-policy.js";

function toManagedUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
    lastUpdated: user.lastUpdated,
  };
}

export async function listUsers() {
  const users = await User.find().sort({ role: 1, displayName: 1 });

  return users.map(toManagedUser);
}

export async function getUserById(userId) {
  const user = await User.findById(userId);

  return user ? toManagedUser(user) : null;
}

export async function createUser(input) {
  const passwordValidation = validatePasswordStrength(input.password);

  if (!passwordValidation.isValid) {
    throw new HttpError(400, passwordValidation.errors[0]);
  }

  const now = new Date().toISOString();

  try {
    const user = await User.create({
      username: input.username.trim(),
      displayName: input.displayName,
      role: input.role,
      passwordHash: await hashPassword(input.password),
      createdAt: now,
      lastUpdated: now,
    });

    return toManagedUser(user);
  } catch (error) {
    if (error?.code === 11000) {
      throw new HttpError(409, "Ese nombre de usuario ya existe");
    }

    throw error;
  }
}

async function countAdmins() {
  return User.countDocuments({ role: "admin" });
}

export async function updateUser(userId, input, currentUserId) {
  const existingUser = await User.findById(userId);

  if (!existingUser) {
    throw new HttpError(404, "Usuario no encontrado");
  }

  if (existingUser.role === "admin" && input.role !== "admin") {
    const adminCount = await countAdmins();

    if (adminCount <= 1) {
      throw new HttpError(400, "Debe existir al menos un administrador en el sistema");
    }
  }

  if (String(existingUser._id) === currentUserId && input.role !== "admin") {
    throw new HttpError(400, "No puedes quitarte a ti mismo el rol de administrador");
  }

  if (input.password) {
    const passwordValidation = validatePasswordStrength(input.password);

    if (!passwordValidation.isValid) {
      throw new HttpError(400, passwordValidation.errors[0]);
    }
  }

  const update = {
    displayName: input.displayName,
    role: input.role,
    lastUpdated: new Date().toISOString(),
  };

  if (input.password) {
    update.passwordHash = await hashPassword(input.password);
  }

  try {
    const user = await User.findByIdAndUpdate(userId, update, {
      new: true,
      runValidators: true,
    });

    return toManagedUser(user);
  } catch (error) {
    if (error?.code === 11000) {
      throw new HttpError(409, "Ese nombre de usuario ya existe");
    }

    throw error;
  }
}

export async function deleteUser(userId, currentUserId) {
  const existingUser = await User.findById(userId);

  if (!existingUser) {
    throw new HttpError(404, "Usuario no encontrado");
  }

  if (String(existingUser._id) === currentUserId) {
    throw new HttpError(400, "No puedes eliminar tu propio usuario");
  }

  if (existingUser.role === "admin") {
    const adminCount = await countAdmins();

    if (adminCount <= 1) {
      throw new HttpError(400, "No puedes eliminar al último administrador del sistema");
    }
  }

  await User.findByIdAndDelete(userId);
}
