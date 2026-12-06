import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getEmailPolicy, studentSignup, facultySignup } from "../api/auth";
import { getErrorMessage } from "../api/axios";
import { DEPARTMENTS, SEMESTER_LABELS } from "../constants";
import AuthShell, { AuthPassword, AuthSubmit, BackToLogin } from "../components/layout/AuthShell";

export default function SignupPage() {
  const [params] = useSearchParams();
  const role = params.get("role") === "faculty" ? "faculty" : "student";
  return <SignupForm key={role} role={role} />;
}

function SignupForm({ role }) {
  const faculty = role === "faculty";
  const navigate = useNavigate();
  const policy = useQuery({ queryKey: ["email-policy"], queryFn: getEmailPolicy });
  const mutation = useMutation({
    mutationFn: faculty ? facultySignup : studentSignup,
    onSuccess: response => {
      if (response.status === 201) navigate(`/login?role=${role}`, { state: { signupSuccess: true } });
    },
  });

  if (!policy.data) return (
    <AuthShell title={`Create your ${role} account`}>
      {policy.isError ? <><p role="alert">{getErrorMessage(policy.error)}</p>
        <button type="button" onClick={() => policy.refetch()}>Try again</button></> : <p role="status">Loading signup form...</p>}
      <BackToLogin role={role} />
    </AuthShell>
  );
  const { verificationRequired, allowedDomain } = policy.data;

  function submit(event) {
    event.preventDefault();
    mutation.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <AuthShell title={`Create your ${role} account`} description={verificationRequired ? "We'll email you a link to verify your address and set your password." : "Choose a password to create your account and sign in."}>
      <form onSubmit={submit} className="auth-form">
        <label>Full name<input name="name" required maxLength={120} autoComplete="name" placeholder="Enter your full name" /></label>
        <label>Email address<input type="email" name="email" required autoComplete="email" placeholder={`you@${allowedDomain || "example.com"}`} /></label>
        {allowedDomain && <p>Use your @{allowedDomain} email address.</p>}
        {!verificationRequired && <div><label htmlFor="signup-password">Password (at least 6 characters)</label>
          <AuthPassword id="signup-password" autoComplete="new-password" minLength={6} /></div>}
        <label>Department
          <select name="department" required defaultValue="">
            <option disabled value="">Select your department</option>
            {DEPARTMENTS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
        {!faculty && <div className="auth-pair">
          <label>Current semester
            <select name="semester" required defaultValue="">
              <option disabled value="">Select semester</option>
              {Object.entries(SEMESTER_LABELS).map(([n, label]) => <option key={n} value={n}>{label}</option>)}
            </select>
          </label>
          <label>Student MIS<input name="mis" required maxLength={64} placeholder="Enter your MIS" /></label>
        </div>}
        {mutation.isError && <p className="auth-notice" role="alert">{getErrorMessage(mutation.error)}</p>}
        {mutation.isSuccess && <p className="auth-notice" role="status">{mutation.data.data.message}</p>}
        <AuthSubmit pending={mutation.isPending} busyLabel="Requesting link…">Email my verification link</AuthSubmit>
      </form>
      <footer className="auth-footer">
        {verificationRequired && <Link to={`/account/confirm?role=${role}`}>Verify an existing account</Link>}
        <BackToLogin role={role} />
      </footer>
    </AuthShell>
  );
}
