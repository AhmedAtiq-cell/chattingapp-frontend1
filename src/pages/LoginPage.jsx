import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, signup } from "../api";
import { getAuth, saveAuth } from "../auth";

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [identifier, setIdentifier] = useState(""); // username or email (login)
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already logged in? Skip this page.
  useEffect(() => {
    if (getAuth()) navigate("/", { replace: true });
  }, [navigate]);

  function switchMode(next) {
    setMode(next);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data =
        mode === "login"
          ? await login(identifier.trim(), password)
          : await signup(username.trim(), email.trim(), password);
      saveAuth(data.token, data.user.username);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="join">
      <form className="join-card" onSubmit={handleSubmit}>
        <h1>{mode === "login" ? "Welcome back" : "Create account"}</h1>
        <p>
          {mode === "login"
            ? "Log in to join your groups."
            : "Sign up once, then join any group by name."}
        </p>

        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "login"} onClick={() => switchMode("login")}>
            Log in
          </button>
          <button type="button" role="tab" aria-selected={mode === "signup"} onClick={() => switchMode("signup")}>
            Sign up
          </button>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        {mode === "login" ? (
          <label className="field">
            <span>Username or email</span>
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
          </label>
        ) : (
          <>
            <label className="field">
              <span>Username</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                pattern="[A-Za-z0-9_]{3,20}"
                title="3-20 characters: letters, numbers or underscore"
                required
              />
              <small className="hint">3-20 characters: letters, numbers, underscore</small>
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
          </>
        )}

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "signup" ? 8 : undefined}
            maxLength={72}
            required
          />
          {mode === "signup" && <small className="hint">At least 8 characters</small>}
        </label>

        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
    </main>
  );
}
