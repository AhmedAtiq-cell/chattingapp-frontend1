import { useEffect, useRef } from "react";

const Icon = ({ d, size = 24, children }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    {d ? <path fill="currentColor" d={d} /> : null}
    {children}
  </svg>
);

export const PhoneIcon = (props) => (
  <Icon
    {...props}
    d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"
  />
);

export const VideoIcon = (props) => (
  <Icon
    {...props}
    d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"
  />
);

const Slash = () => (
  <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
);

function Tile({ stream, name, isSelf, muted, showVideo }) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current && ref.current.srcObject !== (stream || null)) {
      ref.current.srcObject = stream || null;
    }
  }, [stream]);

  return (
    <div className="call-tile">
      {/* The <video> stays mounted even for voice calls so the audio plays */}
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={isSelf}
        className={
          "call-video" + (showVideo ? "" : " off") + (isSelf ? " mirror" : "")
        }
      />
      {!showVideo && (
        <div className="call-avatar">{(name || "?").charAt(0).toUpperCase()}</div>
      )}
      <div className="call-name">
        {isSelf ? "You" : name}
        {muted ? <span className="call-muted-badge">muted</span> : null}
      </div>
    </div>
  );
}

export default function CallView({ call, room, selfId }) {
  const { participants, localStream, remotes, mode, muted, cameraOff } = call;
  const others = participants.filter((p) => p.id !== selfId);

  return (
    <div className="call-overlay">
      <div className="call-top">
        <strong>{mode === "video" ? "Video call" : "Voice call"}</strong>
        <span>
          {room} · {participants.length} in call
        </span>
      </div>

      <div className="call-grid">
        <Tile
          stream={localStream}
          name="You"
          isSelf
          muted={muted}
          showVideo={mode === "video" && !cameraOff}
        />
        {others.map((p) => (
          <Tile
            key={p.id}
            stream={remotes[p.id]?.stream}
            name={p.username}
            muted={p.muted}
            showVideo={p.mode === "video" && !p.cameraOff}
          />
        ))}
      </div>

      {call.error && (
        <div className="call-toast" onClick={call.clearError}>
          {call.error}
        </div>
      )}

      <div className="call-controls">
        <button
          type="button"
          className={"call-ctl" + (muted ? " active" : "")}
          onClick={call.toggleMute}
          title={muted ? "Unmute" : "Mute"}
          aria-label={muted ? "Unmute" : "Mute"}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"
            />
            {muted && <Slash />}
          </svg>
        </button>

        {mode === "video" && (
          <button
            type="button"
            className={"call-ctl" + (cameraOff ? " active" : "")}
            onClick={call.toggleCamera}
            title={cameraOff ? "Turn camera on" : "Turn camera off"}
            aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"
              />
              {cameraOff && <Slash />}
            </svg>
          </button>
        )}

        <button
          type="button"
          className="call-ctl hangup"
          onClick={call.leave}
          title="Leave call"
          aria-label="Leave call"
        >
          <PhoneIcon />
        </button>
      </div>
    </div>
  );
}

