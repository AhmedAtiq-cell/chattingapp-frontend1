import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { socket } from "../socket";
import { getAuth, clearAuth } from "../auth";

// Combine messages by id (so history + live messages never duplicate) and sort by time.
function mergeMessages(prev, incoming) {
  const byId = new Map(prev.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

export default function ChatPage() {
  const navigate = useNavigate();
  const [auth] = useState(getAuth);
  const [room] = useState(() => sessionStorage.getItem("chat-room"));
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState("");
  const bottomRef = useRef(null);

  // Not logged in, or no group chosen? Go back.
  useEffect(() => {
    if (!auth) navigate("/login", { replace: true });
    else if (!room) navigate("/", { replace: true });
  }, [auth, room, navigate]);

  useEffect(() => {
    if (!auth || !room) return;

    const onConnect = () => {
      setConnected(true);
      setNotice("");
      socket.emit("join", room); // server replies with "history"
    };
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err) => {
      setConnected(false);
      if (err.message === "Unauthorized") {
        clearAuth();
        navigate("/login", { replace: true });
      }
    };
    const onHistory = (data) => {
      if (data.room !== room) return;
      if (data.error) setNotice(data.error);
      setMessages((prev) => mergeMessages(prev, data.messages || []));
    };
    const onMessage = (msg) => {
      if (msg.room !== room) return;
      setMessages((prev) => mergeMessages(prev, [msg]));
    };
    const onMessageError = (data) => setNotice(data?.error || "Message could not be sent.");

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("history", onHistory);
    socket.on("message", onMessage);
    socket.on("message:error", onMessageError);

    socket.auth = { token: auth.token };
    socket.connect();

    return () => {
      if (socket.connected) socket.emit("leave", room);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("history", onHistory);
      socket.off("message", onMessage);
      socket.off("message:error", onMessageError);
      socket.disconnect();
    };
  }, [auth, room, navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !connected) return;
    socket.emit("send", { room, type: "text", text: body });
    setText("");
  }

  function handleLeave() {
    sessionStorage.removeItem("chat-room");
    navigate("/");
  }

  if (!auth || !room) return null;

  return (
    <div className="chat">
      <header className="chat-head">
        <div>
          <h2>{room}</h2>
          <small>You are {auth.username}</small>
        </div>
        <button className="leave" onClick={handleLeave}>Leave</button>
      </header>

      {!connected && <div className="status" role="status">Connecting to server…</div>}
      {notice && <div className="notice" role="alert">{notice}</div>}

      <div className="messages" aria-live="polite">
        {messages.length === 0 && <p className="empty">No messages yet. Say hello to the group.</p>}
        {messages.map((m) => (
          <article key={m.id} className={`msg ${m.username === auth.username ? "mine" : ""}`}>
            <span className="who">{m.username}</span>
            {m.type === "image" && m.data?.startsWith("data:image/") && (
              <img className="media" src={m.data} alt="Shared image" />
            )}
            {m.type === "video" && m.data?.startsWith("data:video/") && (
              <video className="media" src={m.data} controls />
            )}
            {m.text && <span className="text">{m.text}</span>}
            <time dateTime={m.createdAt}>
              {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </time>
          </article>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="composer" onSubmit={handleSend}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message"
          maxLength={4000}
          aria-label="Message"
        />
        <button type="submit" disabled={!text.trim() || !connected}>Send</button>
      </form>
    </div>
  );
}
