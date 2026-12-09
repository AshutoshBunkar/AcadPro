import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useIsMutating, useMutation } from "@tanstack/react-query";
import { BookOpen, GraduationCap, Shield } from "lucide-react";
import { studentLogin, facultyLogin, adminLogin } from "../api/auth";
import { getErrorMessage } from "../api/axios";
import { useAuth } from "../context/useAuth";
import { DASHBOARD_PATH } from "../constants";
import AuthShell, { AuthPassword, AuthSubmit } from "../components/layout/AuthShell";

const roles = {
  student: { label: "Student", icon: GraduationCap, signIn: studentLogin },
  faculty: { label: "Faculty", icon: BookOpen, signIn: facultyLogin },
  admin: { label: "Admin", icon: Shield, signIn: adminLogin },
};

export default function LoginPage() {
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const selected = params.get("role");
  const role = Object.hasOwn(roles, selected) ? selected : "student";
  const signingIn = useIsMutating({ mutationKey: ["portal-login"] }) > 0;

  return (
    <AuthShell title="Welcome back." description="Choose your role and sign in to your workspace.">
      <div className="auth-roles" role="group" aria-label="Sign-in role">
        {Object.entries(roles).map(([value, { label, icon: Icon }]) => (
          <button key={value} type="button" aria-pressed={role === value}
            disabled={signingIn} onClick={() => setParams({ role: value }, { replace: true, state })}>
            <Icon size={17} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      <LoginForm key={role} role={role} />
    </AuthShell>
  );
}

function LoginForm({ role }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const active = roles[role];
  const student = role === "student";
  const demoAdmin = role === "admin";
  const selfService = role !== "admin" && import.meta.env.VITE_REVIEWER_DEMO !== "true";
  const mutation = useMutation({
    mutationKey: ["portal-login"],
    mutationFn: active.signIn,
    onSuccess: response => {
      login(role, response.data.data);
      const from = state?.from;
      const destination = /^\/(?!\/)/.test(from?.pathname || "") ? from.pathname + (from.search || "") + (from.hash || "") : DASHBOARD_PATH[role];
      navigate(destination, { replace: true });
    },
  });

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const identity = form.get("identity").trim();
    const field = student && !identity.includes("@") ? "mis" : "email";
    mutation.mutate({ [field]: identity, password: form.get("password") });
  }

  return (
    <>
      {state?.signupSuccess && <p className="auth-notice" role="status">Account created. You can now sign in.</p>}
      {demoAdmin && <p className="auth-notice">Try the admin demo with the credentials shown below. Changes stay in this tab.</p>}
      <form className="auth-form" onSubmit={submit}>
        <label>{student ? "Email or MIS" : "Email address"}
          <input name="identity" type={student ? "text" : "email"} autoComplete="username" required
            placeholder={demoAdmin ? "defaultadmin@local" : student ? "Enter your email or MIS" : "you@example.com"} />
        </label>
        <div>
          <div className="auth-label-row">
            <label htmlFor="login-password">Password</label>
            {selfService && <Link to={`/account/reset?role=${role}`}>Forgot password?</Link>}
          </div>
          <AuthPassword id="login-password" autoComplete="current-password" placeholder={demoAdmin ? "admin@123" : "Enter your password"} />
        </div>
        {mutation.isError && <p className="auth-notice" role="alert">{getErrorMessage(mutation.error)}</p>}
        <AuthSubmit pending={mutation.isPending} busyLabel="Signing in.">Sign in as {active.label}</AuthSubmit>
      </form>
      {!demoAdmin && import.meta.env.VITE_REVIEWER_DEMO === "true" && <p className="auth-notice">Sign in with the demo account supplied by the project owner.</p>}
      {selfService && <footer className="auth-footer">
        <p>New to AcadPro? <Link to={`/signup?role=${role}`}>Create an account</Link></p>
        <nav aria-label="Account help">
          <Link to={`/account/confirm?role=${role}`}>Verify existing account</Link>
          {role === "faculty" && <Link to="/account/invite?role=faculty">Resend invitation</Link>}
        </nav>
      </footer>}
    </>
  );
}
