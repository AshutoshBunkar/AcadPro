import { ApiError } from "./ApiError.js";

const domain = "cse.iiitp.ac.in";

function flag(env, name, fallback) {
  if (env[name] === undefined) return fallback;
  const value = env[name].trim().toLowerCase();
  if (value === "true" || value === "false") return value === "true";
  throw new Error(name + " must be true or false.");
}

export function emailPolicy(env = process.env) {
  return {
    verificationRequired: flag(env, "EMAIL_VERIFICATION_ENABLED", true),
    allowedDomain: flag(env, "EMAIL_DOMAIN_RESTRICTION_ENABLED", false) ? domain : null,
  };
}

export function requireAllowedEmail(email) {
  const { allowedDomain } = emailPolicy();
  if (allowedDomain && email?.toLowerCase().split("@")[1] !== allowedDomain) {
    throw new ApiError(403, "Use an email address ending in @" + allowedDomain + ".");
  }
}
