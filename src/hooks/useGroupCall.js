import { useCallback, useEffect, useRef, useState } from "react";

// STUN servers help two browsers find each other. Some networks (for example
// many mobile connections) also need a TURN server. To add one, set
// VITE_TURN_URL, VITE_TURN_USERNAME and VITE_TURN_CREDENTIAL in your .env file.
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];
if (import.meta.env.VITE_TURN_URL) {
  ICE_SERVERS.push({
    urls: import.meta.env.VITE_TURN_URL.split(",").map((u) => u.trim()),
    username: import.meta.env.VITE_TURN_USERNAME,
    credential: import.meta.env.VITE_TURN_CREDENTIAL,
  });
}

function mediaErrorMessage(err, wantsVideo) {
  const device = wantsVideo ? "camera and microphone" : "microphone";
  if (err?.name === "NotAllowedError") {
    return `Permission denied. Allow ${device} access in your browser and try again.`;
  }
  if (err?.name === "NotFoundError") {
    return `No ${device} found on this device.`;
  }
  if (err?.name === "NotReadableError") {
    return `Your ${device} is being used by another app.`;
  }
  return "Could not start the call.";
}

export default function useGroupCall(socket, room) {
  const [participants, setParticipants] = useState([]); // everyone in the call
  const [inCall, setInCall] = useState(false);
  const [mode, setMode] = useState(null); // "audio" | "video"
  const [localStream, setLocalStream] = useState(null);
  const [remotes, setRemotes] = useState({}); // socketId -> { stream }
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const pcs = useRef({}); // socketId -> RTCPeerConnection
  const pending = useRef({}); // socketId -> ICE candidates that arrived early
  const localRef = useRef(null);
  const startingRef = useRef(false);

  const closePeer = useCallback((id) => {
    pcs.current[id]?.close();
    delete pcs.current[id];
    delete pending.current[id];
    setRemotes((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const teardown = useCallback(() => {
    Object.values(pcs.current).forEach((pc) => pc.close());
    pcs.current = {};
    pending.current = {};
    localRef.current?.getTracks().forEach((t) => t.stop());
    localRef.current = null;
    setLocalStream(null);
    setRemotes({});
    setInCall(false);
    setMode(null);
    setMuted(false);
    setCameraOff(false);
  }, []);

  const createPeer = useCallback(
    (id) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcs.current[id] = pc;

      localRef.current?.getTracks().forEach((t) => pc.addTrack(t, localRef.current));

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit("call:signal", { to: id, data: { candidate: e.candidate } });
        }
      };
      pc.ontrack = (e) => {
        const stream = e.streams[0];
        setRemotes((prev) => ({ ...prev, [id]: { stream } }));
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          setError(
            "Couldn't connect to one of the people in the call. Their network may need a TURN server."
          );
        }
      };
      return pc;
    },
    [socket]
  );

  // Who is in the call (kept up to date by the server)
  useEffect(() => {
    if (!socket) return;
    const onParticipants = (payload) => {
      if (payload.room !== room) return;
      setParticipants(payload.participants);
      // close connections to people who left
      const ids = new Set(payload.participants.map((p) => p.id));
      Object.keys(pcs.current).forEach((id) => {
        if (!ids.has(id)) closePeer(id);
      });
    };
    socket.on("call:participants", onParticipants);
    return () => socket.off("call:participants", onParticipants);
  }, [socket, room, closePeer]);

  // WebRTC signalling (offers, answers, ICE candidates)
  useEffect(() => {
    if (!socket) return;

    const flushCandidates = async (id) => {
      const pc = pcs.current[id];
      const list = pending.current[id] || [];
      pending.current[id] = [];
      for (const c of list) {
        try {
          await pc.addIceCandidate(c);
        } catch (err) {
          console.warn("ICE candidate error", err);
        }
      }
    };

    const onSignal = async ({ from, data }) => {
      if (!localRef.current) return; // not in a call
      try {
        let pc = pcs.current[from];
        if (data.sdp) {
          if (data.sdp.type === "offer") {
            if (!pc) pc = createPeer(from);
            await pc.setRemoteDescription(data.sdp);
            await flushCandidates(from);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("call:signal", { to: from, data: { sdp: pc.localDescription } });
          } else if (pc) {
            await pc.setRemoteDescription(data.sdp);
            await flushCandidates(from);
          }
        } else if (data.candidate) {
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(data.candidate);
          } else {
            (pending.current[from] ||= []).push(data.candidate);
          }
        }
      } catch (err) {
        console.error("Call signalling error", err);
      }
    };

    const onDisconnect = () => {
      if (localRef.current) {
        teardown();
        setError("Connection lost, so you left the call.");
      }
    };

    socket.on("call:signal", onSignal);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("call:signal", onSignal);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket, createPeer, teardown]);

  // Make sure the camera/mic are released if the chat screen closes mid-call
  useEffect(
    () => () => {
      if (localRef.current) socket?.emit("call:leave");
      Object.values(pcs.current).forEach((pc) => pc.close());
      localRef.current?.getTracks().forEach((t) => t.stop());
    },
    [socket]
  );

  const start = useCallback(
    async (callMode) => {
      if (!socket || localRef.current || startingRef.current) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Calls need a secure (https) page and a modern browser.");
        return;
      }

      setError("");
      startingRef.current = true;
      setStarting(true);

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callMode === "video",
        });
      } catch (err) {
        setError(mediaErrorMessage(err, callMode === "video"));
        startingRef.current = false;
        setStarting(false);
        return;
      }

      localRef.current = stream;

      socket.emit("call:join", { room, mode: callMode }, async (res) => {
        if (!res?.ok) {
          stream.getTracks().forEach((t) => t.stop());
          localRef.current = null;
          setError(res?.error || "Could not join the call.");
          startingRef.current = false;
          setStarting(false);
          return;
        }

        setLocalStream(stream);
        setMode(callMode);
        setInCall(true);
        startingRef.current = false;
        setStarting(false);

        // We are the newcomer, so we send an offer to everyone already there
        for (const peer of res.peers) {
          try {
            const pc = createPeer(peer.id);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit("call:signal", { to: peer.id, data: { sdp: pc.localDescription } });
          } catch (err) {
            console.error("Could not call peer", err);
          }
        }
      });
    },
    [socket, room, createPeer]
  );

  const leave = useCallback(() => {
    socket?.emit("call:leave");
    teardown();
  }, [socket, teardown]);

  const toggleMute = useCallback(() => {
    const stream = localRef.current;
    if (!stream) return;
    const next = !muted;
    stream.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
    socket.emit("call:state", { muted: next, cameraOff });
  }, [socket, muted, cameraOff]);

  const toggleCamera = useCallback(() => {
    const stream = localRef.current;
    if (!stream) return;
    const next = !cameraOff;
    stream.getVideoTracks().forEach((t) => (t.enabled = !next));
    setCameraOff(next);
    socket.emit("call:state", { muted, cameraOff: next });
  }, [socket, muted, cameraOff]);

  return {
    participants,
    inCall,
    mode,
    localStream,
    remotes,
    muted,
    cameraOff,
    starting,
    error,
    clearError: () => setError(""),
    start,
    leave,
    toggleMute,
    toggleCamera,
  };
}
