import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, LoaderCircle } from "lucide-react";
import "./auth.css";

export default function AuthShell({ title, description, children }) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · AcadPro`;
    return () => { document.title = previous; };
  }, [title]);

  return (
    <main className="auth-shell">
      <div className="auth-scene">
        <div className="auth-wordmark"><BookOpen aria-hidden="true" />AcadPro</div>
        <div className="auth-scene-title">The academic<br /><em>portal.</em></div>
      </div>
      <section className="auth-panel" aria-labelledby="auth-heading">
        <div className="auth-content">
          <header className="auth-intro">
            <h1 id="auth-heading">{title}</h1>
            {description && <p>{description}</p>}
          </header>
          {children}
        </div>
      </section>
    </main>
  );
}

export function AuthPassword({ id, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-password">
      <input id={id} name="password" type={visible ? "text" : "password"} required {...props} />
      <button type="button" aria-label={visible ? "Hide password" : "Show password"}
        aria-controls={id} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function AuthSubmit({ pending, busyLabel, children }) {
  return (
    <button className="auth-submit" type="submit" disabled={pending}>
      {pending ? busyLabel : children}
      {pending ? <LoaderCircle className="auth-spinner" size={17} /> : <ArrowRight size={17} />}
    </button>
  );
}

export function BackToLogin({ role }) {
  return <Link className="auth-back" to={`/login?role=${role}`}><ArrowLeft size={16} />Back to sign in</Link>;
}
