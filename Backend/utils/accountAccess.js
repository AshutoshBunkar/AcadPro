import jwt from "jsonwebtoken";
import { ApiError } from "./ApiError.js";

import { emailPolicy, requireAllowedEmail } from "./emailPolicy.js";

export function requireVerified(account, role) {
  const enforced = (process.env.VERIFY_ROLES || "").split(",").map(value => value.trim());
  const portalUser = role === "student" || role === "faculty";
  if (portalUser) requireAllowedEmail(account.email);
  const verificationRequired = portalUser && process.env.EMAIL_VERIFICATION_ENABLED !== undefined
    ? emailPolicy().verificationRequired : enforced.includes(role);
  if (account.invitationPending || (!account.emailVerifiedAt && verificationRequired)) {
    throw new ApiError(403, "Confirm your email before signing in.");
  }
}
export function sessionToken(account, role) {
  requireVerified(account, role);
  return jwt.sign({ id: account._id, role, version: account.sessionVersion || 0 },
    process.env.JWT_SECRET, { expiresIn: "8h", algorithm: "HS256" });
}
