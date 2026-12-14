import jwt from "jsonwebtoken";

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

/**
 * Fail-closed JWT secret lookup: never fall back to a hardcoded default secret.
 * Read lazily so static build analysis does not fail when runtime env vars are absent.
 */
function getJwtSecret() {
  const secret = (process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET || "").trim();
  if (!secret) {
    throw new Error("Missing JWT_SECRET or NEXTAUTH_SECRET environment variable.");
  }
  return secret;
}

/**
 * Signs a JSON Web Token (JWT) with user claims for authentication & authorization.
 * @param {object} payload - Claims object { sub, email, name, role, provider, ... }
 * @param {object} options - Additional jwt.sign options
 * @returns {string} Signed JWT string
 */
export function signJwtToken(payload, options = {}) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
    ...options,
  });
}

/**
 * Verifies and decodes a JSON Web Token (JWT).
 * @param {string} token - Signed JWT string
 * @returns {object|null} Decoded payload or null if invalid/expired
 */
export function verifyJwtToken(token) {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch (err) {
    console.error("JWT verification failed:", err.message);
    return null;
  }
}
