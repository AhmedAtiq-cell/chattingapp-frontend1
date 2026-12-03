import { useState } from "react";

const LogoIcon = ({ size = 34 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
    <path
      d="M18 20h28a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H33l-9 8v-8h-6a6 6 0 0 1-6-6V26a6 6 0 0 1 6-6z"
      fill="#fff"
    />
    <circle cx="24" cy="32" r="3" fill="#6c4df6" />
    <circle cx="32" cy="32" r="3" fill="#6c4df6" />
    <circle cx="40" cy="32" r="3" fill="#ffb400" />
  </svg>
);

const FEATURES = [
  { icon: "👥", title: "Group chats", text: "Create or join a group with just a name." },
  { icon: "🖼️", title: "Photos & videos", text: "Share images and videos up to 5 MB." },
  { icon: "📞", title: "Voice & video calls", text: "Hop on a call with your group in one tap." },
];

export function WelcomeScreen({ onLogin, onSignup }) {
  return (
    <div className="join-page">
      <div className="join-group-container welcome-card">
        <div className="join-logo">
          <LogoIcon />
        </div>
        <h1 className="welcome-title">Hey, welcome to Talkie!</h1>
        <p className="join-subtitle">
          Fun, fast group chats. Talk with your friends, classmates or team, all in one place.
        </p>

        <ul className="welcome-features">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <span className="feature-icon">{f.icon}</span>
              <span className="feature-text">
                <strong>{f.title}</strong>
                <small>{f.text}</small>
              </span>
            </li>
          ))}
        </ul>

        <button type="button" className="primary-btn" onClick={onSignup}>
          Create account
        </button>
        <button type="button" className="secondary-btn" onClick={onLogin}>
          Log in
        </button>
      </div>
    </div>
  );
}

export function AuthScreen({ mode, onSubmit, onSwitch, onBack }) {
  const isSignup = mode === "signup";
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isSignup) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirm) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      // App talks to the server; if it fails we show the server's message
      await onSubmit({ username: username.trim(), email: email.trim(), password });
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setLoading(false);
    }
  };

  return (
    <div className="join-page">
      <div className="join-group-container">
        <div className="join-logo">
          <LogoIcon />
        </div>
        <h2>{isSignup ? "Create your account" : "Log in"}</h2>
        <p className="join-subtitle">
          {isSignup ? "Sign up to start chatting" : "Welcome back! Enter your details"}
        </p>

        <form className="join-group-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder={isSignup ? "Username" : "Username or email"}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
          {isSignup && (
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          )}
          <input
            type="password"
            placeholder={isSignup ? "Password (min 8 characters)" : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
          />
          {isSignup && (
            <input
              type="password"
              placeholder="Confirm password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          )}

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "Please wait…" : isSignup ? "Sign up" : "Log in"}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <button type="button" className="link-btn" onClick={onSwitch}>
            {isSignup ? "Log in" : "Sign up"}
          </button>
        </p>
        <button type="button" className="link-btn muted" onClick={onBack}>
          ← Back
        </button>
      </div>
    </div>
  );
}

export { LogoIcon };
