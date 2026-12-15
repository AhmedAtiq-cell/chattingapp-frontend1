import { useEffect, useRef, useState } from "react";
import useGroupCall from "../hooks/useGroupCall";
import CallView, { PhoneIcon, VideoIcon } from "./CallView";

const MAX_MEDIA_BYTES = 5 * 1024 * 1024;

// Distinct colours for other people's names in a group
const NAME_COLORS = [
  "#1f7aec", "#e542a3", "#c4620b", "#06a05c",
  "#8b5cf6", "#d9534f", "#0891b2", "#a16207",
];

function colorFor(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function MessageBody({ msg }) {
  const type = msg.type || "text";

  if (type === "image" && msg.data) {
    return (
      <div className="chat-media-wrap">
        <img
          src={msg.data}
          alt={msg.text || "Shared image"}
          className="chat-media chat-image"
        />
      </div>
    );
  }

  if (type === "video" && msg.data) {
    return (
      <div className="chat-media-wrap">
        <video src={msg.data} controls className="chat-media chat-video" />
      </div>
    );
  }

  return <span className="chat-text">{msg.text}</span>;
}

const AttachIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M16.5 6.75v9.75a4.5 4.5 0 0 1-9 0V5.25a3 3 0 0 1 6 0v10.5a1.5 1.5 0 0 1-3 0V6.75H9.75v9a3 3 0 0 0 6 0V5.25a4.5 4.5 0 0 0-9 0V16.5a6 6 0 0 0 12 0V6.75H16.5z"
    />
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path fill="currentColor" d="M1.1 21.8 23 12 1.1 2.2 1 9.8l15.7 2.2L1 14.2z" />
  </svg>
);

const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path fill="currentColor" d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" />
  </svg>
);
// Merge messages by id so history + live messages never duplicate, oldest first
function mergeMessages(prev, incoming) {
  const byId = new Map(prev.map((m) => [m.id, m]));
  for (const m of incoming) {
    byId.set(m.id, { ...m, _time: new Date(m.createdAt) });
  }
  return [...byId.values()].sort((a, b) => a._time - b._time);
}

const ChatRoom = ({ username, room, socket, onLeave }) => {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const fileInputRef = useRef(null);
  const bottomRef = useRef(null);

  const call = useGroupCall(socket, room);

  // Join the group on the server (and again after any reconnect)
  useEffect(() => {
    if (!socket) return;
    const join = () => {
      socket.emit("join", room);
      socket.emit("call:query", { room });
    };
    if (socket.connected) join();
    socket.on("connect", join);
    return () => {
      socket.off("connect", join);
      socket.emit("leave", room);
    };
  }, [socket, room]);
  useEffect(() => {
    if (!socket) return;

    const onMessage = (msg) => {
      if (msg.room !== room) return;
      setMessages((prev) => mergeMessages(prev, [msg]));
    };

    // Saved messages the server sends when we join (from Redis + MongoDB)
    const onHistory = (data) => {
      if (data.room !== room) return;
      setMessages((prev) => mergeMessages(prev, data.messages || []));
    };

    socket.on("message", onMessage);
    socket.on("history", onHistory);
    return () => {
      socket.off("message", onMessage);
      socket.off("history", onHistory);
    };
  }, [socket, room]);

  // always scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const emitPacket = (packet) => {
    socket.emit("send", packet);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    emitPacket({
      type: "text",
      text: message,
      room,
      username,
    });
    setMessage("");
  };

  const handleMediaSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      window.alert("Please choose an image or video file.");
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      window.alert("File is too large. Maximum size is 5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      emitPacket({
        type: isImage ? "image" : "video",
        text: file.name,
        data: reader.result,
        room,
        username,
      });
    };
    reader.onerror = () => {
      window.alert("Could not read that file.");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="chatroom-container">
      <div className="chatroom-header">
        <button className="leave-btn" onClick={onLeave} title="Leave group" aria-label="Leave group">
          <BackIcon />
        </button>
        <div className="header-avatar">{room.charAt(0).toUpperCase()}</div>
        <div className="header-info">
          <h2>{room}</h2>
          <span>Chatting as {username}</span>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="call-btn"
            title="Start a voice call"
            aria-label="Start a voice call"
            disabled={call.inCall || call.starting}
            onClick={() => call.start("audio")}
          >
            <PhoneIcon size={22} />
          </button>
          <button
            type="button"
            className="call-btn"
            title="Start a video call"
            aria-label="Start a video call"
            disabled={call.inCall || call.starting}
            onClick={() => call.start("video")}
          >
            <VideoIcon size={22} />
          </button>
        </div>
      </div>

      {!call.inCall && call.participants.length > 0 && (
        <div className="call-banner">
          <span className="call-banner-text">
            Call in progress ·{" "}
            {call.participants.map((p) => p.username).join(", ")}
          </span>
          <button
            type="button"
            disabled={call.starting}
            onClick={() => call.start("audio")}
          >
            Join voice
          </button>
          <button
            type="button"
            disabled={call.starting}
            onClick={() => call.start("video")}
          >
            Join video
          </button>
        </div>
      )}

      {!call.inCall && call.error && (
        <div className="call-error" onClick={call.clearError}>
          {call.error}
        </div>
      )}

      {call.inCall && <CallView call={call} room={room} selfId={socket?.id} />}

      <div className="chat-messages">
        {messages.map((msg, idx) => {
          const own = msg.username === username;
          const prev = messages[idx - 1];
          const firstInGroup = !prev || prev.username !== msg.username;
          const isMedia = (msg.type === "image" || msg.type === "video") && msg.data;

          return (
            <div
              key={msg.id || idx}
              className={
                "chat-message" +
                (own ? " own" : "") +
                (firstInGroup ? " tail" : "") +
                (isMedia ? " media" : "")
              }
            >
              {!own && firstInGroup && (
                <span className="chat-username" style={{ color: colorFor(msg.username) }}>
                  {msg.username}
                </span>
              )}
              <MessageBody msg={msg} />
              <span className="chat-meta">
                {formatTime(msg._time)}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSend}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          className="chat-file-input"
          onChange={handleMediaSelect}
          aria-hidden
          tabIndex={-1}
        />
        <button
          type="button"
          className="attach-btn"
          title="Send image or video"
          onClick={() => fileInputRef.current?.click()}
        >
          <AttachIcon />
        </button>
        <input
          type="text"
          placeholder="Type a message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          autoFocus
        />
        <button type="submit" className="send-btn" title="Send" aria-label="Send">
          <SendIcon />
        </button>
      </form>
    </div>
  );
};

export default ChatRoom;
