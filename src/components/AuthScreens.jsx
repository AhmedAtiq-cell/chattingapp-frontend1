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
  { icon: "⚡", title: "Instant messages", text: "Messages appear live for everyone, no refresh needed." },
  { icon: "🖼️", title: "Photos & videos", text: "Share images and videos up to 5 MB right in the chat." },
  { icon: "📞", title: "Voice & video calls", text: "Hop on a call with your whole group in one tap." },
  { icon: "🔒", title: "Secure accounts", text: "Hashed passwords and token-based login keep you safe." },
  { icon: "📱", title: "Works everywhere", text: "A clean layout for phones, tablets and desktops." },
];

export function WelcomeScreen({ onLogin, onSignup }) {
  return (
    <div className="join-page">
      <div className="welcome-layout">
        {/* Left: what Talkie offers */}
        <section className="welcome-hero">
          <div className="hero-brand">
            <span className="hero-logo">
              <LogoIcon size={26} />
            </span>
            <span className="hero-name">Talkie</span>
          </div>
          <h1 className="hero-title">Talk with your whole group, all in one place.</h1>
          <p className="hero-text">
            Fun, fast group chats with photos, videos and calls built right in.
          </p>

          <ul className="feature-grid">
            {FEATURES.map((f) => (
              <li key={f.title} className="feature-item">
                <span className="feature-icon">{f.icon}</span>
                <span className="feature-text">
                  <strong>{f.title}</strong>
                  <small>{f.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Right: login / sign up */}
        <section className="join-group-container welcome-card">
          <div className="join-logo">
            <LogoIcon />
          </div>
          <h2>Get started</h2>
          <p className="join-subtitle">
            Create an account or log in to start chatting with your groups.
          </p>
          <button type="button" className="primary-btn" onClick={onSignup}>
            Create account
          </button>
          <button type="button" className="secondary-btn" onClick={onLogin}>
            Log in
          </button>
        </section>
      </div>
    </div>
  );
}

const EyeIcon = ({ off }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 5c-5 0-9.3 3.1-11 7 1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
    />
    {off && (
      <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    )}
  </svg>
);

function PasswordInput({ value, onChange, placeholder, autoComplete, visible, onToggle }) {
  return (
    <div className="password-field">
      <input
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        required
      />
      <button
        type="button"
        className="password-toggle"
        onClick={onToggle}
        title={visible ? "Hide password" : "Show password"}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        <EyeIcon off={visible} />
      </button>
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
  const [showPassword, setShowPassword] = useState(false);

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
          <PasswordInput
            placeholder={isSignup ? "Password (min 8 characters)" : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            visible={showPassword}
            onToggle={() => setShowPassword((v) => !v)}
          />
          {isSignup && (
            <PasswordInput
              placeholder="Confirm password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              visible={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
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
