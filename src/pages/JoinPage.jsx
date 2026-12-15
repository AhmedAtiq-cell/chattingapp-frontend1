import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth, clearAuth } from "../auth";

export default function JoinPage() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(null);
  const [group, setGroup] = useState("");

  // Must be logged in to join a group
  useEffect(() => {
    const a = getAuth();
    if (!a) navigate("/login", { replace: true });
    else setAuth(a);
  }, [navigate]);

  function handleSubmit(e) {
    e.preventDefault();
    const name = group.trim();
    if (!name) return;
    sessionStorage.setItem("chat-room", name);
    navigate("/chat");
  }

  function handleLogout() {
    clearAuth();
    navigate("/login");
  }

  if (!auth) return null;

  return (
    <main className="join">
      <form className="join-card" onSubmit={handleSubmit}>
        <h1>Join a group</h1>
        <p>Type a group name. If it doesn't exist yet, it's created when you send the first message.</p>

        <div className="who">
          <span>Signed in as <strong>{auth.username}</strong></span>
          <button type="button" className="link-btn" onClick={handleLogout}>Log out</button>
        </div>

        <label className="field">
          <span>Group name</span>
          <input
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            placeholder="e.g. Family"
            maxLength={100}
            required
          />
        </label>

        <button className="btn" type="submit" disabled={!group.trim()}>
          Join group
        </button>
      </form>
    </main>
  );
}
