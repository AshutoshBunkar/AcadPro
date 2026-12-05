import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import api, { getErrorMessage } from "../api/axios";
import AuthShell, { AuthPassword, AuthSubmit, BackToLogin } from "../components/layout/AuthShell";

const actions = {
  signup: { title: "Finish creating your account", hint: "Return to signup to request a fresh verification link.", complete: "Create account" },
  reset: { title: "Reset your password", hint: "Enter your verified email address to receive a password reset link.", request: "Send reset link", complete: "Save new password" },
  confirm: { title: "Verify your account", hint: "Already have a password? Enter your email to request a verification link. If you still need to set a password, return to signup.", request: "Send verification link", complete: "Verify account" },
  invite: { title: "Accept your faculty invitation", hint: "Enter the email address your administrator invited to AcadPro.", request: "Resend invitation", complete: "Accept invitation" },
  email: { title: "Confirm your new email", hint: "Open the link sent to your new address. If it expired, ask your administrator to resend it.", complete: "Confirm email address" },
};

export default function AccountLinkPage() {
  const { purpose } = useParams();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const role = purpose === "invite" || params.get("role") === "faculty" ? "faculty" : "student";
  return <AccountForm key={purpose + hash + role} purpose={purpose} token={hash.slice(1)} role={role} />;
}

function AccountForm({ purpose, token, role }) {
  const action = Object.hasOwn(actions, purpose) ? actions[purpose] : null;
  const needsPassword = token && ["signup", "invite", "reset"].includes(purpose);
  const operation = useMutation({
    mutationFn: fields => api.post(`/account/${purpose}/${token ? "complete" : "request"}`, token ? { ...fields, token } : fields),
  });
  const loginRole = operation.data?.data?.role || role;
  const description = token && action ? "This one-time link is valid for 15 minutes." : action?.hint;
  function submit(event) {
    event.preventDefault();
    operation.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <AuthShell title={action?.title || "Unknown account link"} description={operation.isSuccess ? null : description}>
      {action && (token || action.request) && !operation.isSuccess && <form className="auth-form" onSubmit={submit}>
        {!token && <label>Email address<input required type="email" name="email" autoComplete="email" placeholder="you@example.com" /></label>}
        {needsPassword && <div>
          <label htmlFor="new-password">New password</label>
          <AuthPassword id="new-password" minLength={6} autoComplete="new-password" aria-describedby="password-hint" />
          <p className="auth-hint" id="password-hint">Use at least 6 characters.</p>
        </div>}
        {operation.isError && <p className="auth-notice" role="alert">{getErrorMessage(operation.error)}</p>}
        <AuthSubmit pending={operation.isPending} busyLabel="Please wait…">{token ? action.complete : action.request}</AuthSubmit>
      </form>}
      {!token && action?.request && <p className="auth-hint">You can request another link after one minute.</p>}
      {operation.isSuccess && <p className="auth-notice" role="status">{operation.data.data.message}</p>}
      <footer className="auth-footer">
        <BackToLogin role={loginRole} />
        {token && action?.request && !operation.isSuccess && <Link to={`/account/${purpose}?role=${role}`}>Request a fresh link</Link>}
        {["signup", "confirm"].includes(purpose) && !operation.isSuccess && <nav aria-label="Registration">
          <Link to="/signup?role=student">Student signup</Link>
          <Link to="/signup?role=faculty">Faculty signup</Link>
        </nav>}
      </footer>
    </AuthShell>
  );
}
