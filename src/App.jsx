import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import ChatRoom from "./components/ChatRoom";
import { AuthScreen, LogoIcon, WelcomeScreen } from "./components/AuthScreens";
import { api } from "./api";
import { SERVER_URL } from "./config";
import "./App.css";

const TOKEN_KEY = "talkie_token";

// localStorage can be unavailable (private mode etc.), so never let it crash the app
const readToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const saveToken = (t) => {
  try {
    localStorage.setItem(TOKEN_KEY, t);
  } catch {
    /* ignore */
  }
};
const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

function App() {
  const [token, setToken] = useState(readToken);
  // "loading" | "welcome" | "login" | "signup" | "join" | "chat"
  const [screen, setScreen] = useState(() => (readToken() ? "loading" : "welcome"));
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("");
  const [socket, setSocket] = useState(null);

  const handleLogout = useCallback(() => {
    clearToken();
    setToken(null);
    setUsername("");
    setRoom("");
    setScreen("welcome");
  }, []);

  // Restore the session if we already have a saved token
  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    api("/api/me", { token })
      .then(({ user }) => {
        if (cancelled) return;
        setUsername(user.username);
        setScreen((s) => (s === "loading" ? "join" : s));
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          clearToken();
          setToken(null);
        }
        setScreen((s) => (s === "loading" ? "welcome" : s));
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  // Connect to the chat server once we are logged in
  useEffect(() => {
    if (!token) return;

    const s = io(SERVER_URL, { auth: { token } });
    s.on("connect", () => console.log("Connected to server"));
    s.on("disconnect", () => console.log("Disconnected from server"));
    s.on("connect_error", (err) => {
      if (err.message === "Unauthorized") handleLogout();
    });
    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [token, handleLogout]);

  // Called by the login / sign up form. Throws with a readable message on failure.
  const handleAuth = async ({ username, email, password }) => {
    const data =
      screen === "signup"
        ? await api("/api/signup", {
            method: "POST",
            body: { username, email, password },
          })
        : await api("/api/login", {
            method: "POST",
            body: { identifier: username, password },
          });

    saveToken(data.token);
    setToken(data.token);
    setUsername(data.user.username);
    setScreen("join");
  };

  const handleJoin = (e) => {
    e.preventDefault();
    setRoom((r) => r.trim());
    setScreen("chat");
  };

  const handleLeave = () => {
    setRoom("");
    setScreen("join");
  };

  if (screen === "loading") {
    return (
      <div className="join-page">
        <div className="join-group-container">
          <div className="join-logo">
            <LogoIcon />
          </div>
          <p className="join-subtitle">Loading…</p>
        </div>
      </div>
    );
  }

  if (screen === "welcome") {
    return (
      <WelcomeScreen
        onLogin={() => setScreen("login")}
        onSignup={() => setScreen("signup")}
      />
    );
  }

  if (screen === "login" || screen === "signup") {
    return (
      <AuthScreen
        key={screen}
        mode={screen}
        onSubmit={handleAuth}
        onSwitch={() => setScreen(screen === "login" ? "signup" : "login")}
        onBack={() => setScreen("welcome")}
      />
    );
  }

  if (screen === "join") {
    return (
      <div className="join-page">
        <div className="join-group-container">
          <div className="join-logo">
            <LogoIcon />
          </div>
          <h2>Join a Chat Group</h2>
          <p className="join-subtitle">
            Hi {username}! Pick a group name to start talking
          </p>
          <form className="join-group-form" onSubmit={handleJoin}>
            <input
              type="text"
              placeholder="Group Name"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              maxLength={100}
              autoFocus
              required
            />
            <button type="submit">Join</button>
          </form>
          <button type="button" className="link-btn muted" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <ChatRoom
      username={username}
      room={room}
      socket={token ? socket : null}
      onLeave={handleLeave}
    />
  );
}

export default App;
