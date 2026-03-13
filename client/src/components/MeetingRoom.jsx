import React, { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import VideoGrid from "./VideoGrid";
import ChatPanel from "./ChatPanel";
import ParticipantList from "./ParticipantList";
import EmojiReactions from "./EmojiReactions";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE_URL;

const ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ]
};

const MeetingRoom = () => {
  const { meetingId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [joinLeaveEvents, setJoinLeaveEvents] = useState([]);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState([]);

  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteStreamsRef = useRef(new Map());
  const peerConnectionsRef = useRef(new Map());

  const [_, forceRender] = useState(0);

  const addFloatingEmoji = useCallback((reaction) => {
    const id = Math.random().toString(36).substring(2);
    const emojiObj = {
      id,
      emoji: reaction.emoji || reaction,
      createdAt: reaction.createdAt || new Date().toISOString()
    };
    setFloatingEmojis((prev) => [...prev, emojiObj]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => e.id !== id));
    }, 2000);
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("meetingUser");
    if (!stored) {
      navigate("/");
      return;
    }
    setUser(JSON.parse(stored));
  }, [navigate]);

  useEffect(() => {
    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true
        });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing media devices", err);
        alert(
          "Could not access camera/microphone. Please allow permissions and reload."
        );
      }
    };

    initMedia();
  }, []);

  useEffect(() => {
    if (!user) return;

    const s = io(SOCKET_URL, {
      transports: ["websocket"],
      query: { userId: user.userId }
    });
    setSocket(s);

    s.emit("join-meeting", {
      meetingId,
      userId: user.userId,
      userName: user.userName
    });

    s.on("participants", (list) => {
      setParticipants(list);
    });

    s.on("user-joined", ({ socketId, userId, userName }) => {
      setParticipants((prev) => [...prev, { socketId, userId, userName }]);
      setJoinLeaveEvents((prev) => [
        ...prev,
        `${userName || "User"} joined the meeting`
      ]);
      createOffer(socketId);
    });

    s.on("user-left", ({ socketId, userName }) => {
      setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
      setJoinLeaveEvents((prev) => [
        ...prev,
        `${userName || "User"} left the meeting`
      ]);
      const pc = peerConnectionsRef.current.get(socketId);
      if (pc) {
        pc.close();
        peerConnectionsRef.current.delete(socketId);
      }
      remoteStreamsRef.current.delete(socketId);
      forceRender((x) => x + 1);
    });

    s.on("webrtc-offer", async ({ offer, from }) => {
      await handleOffer(offer, from);
    });

    s.on("webrtc-answer", async ({ answer, from }) => {
      const pc = peerConnectionsRef.current.get(from);
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    });

    s.on("webrtc-ice-candidate", async ({ candidate, from }) => {
      const pc = peerConnectionsRef.current.get(from);
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Error adding ICE candidate", err);
      }
    });

    return () => {
      s.emit("leave-meeting", { meetingId });
      s.disconnect();
    };
  }, [user, meetingId]);

  const createPeerConnection = (socketId) => {
    const pc = new RTCPeerConnection(ICE_CONFIG);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pc.ontrack = (event) => {
      const [stream] = event.streams;
      remoteStreamsRef.current.set(socketId, stream);
      forceRender((x) => x + 1);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit("webrtc-ice-candidate", {
          meetingId,
          targetSocketId: socketId,
          candidate: event.candidate
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        pc.close();
        peerConnectionsRef.current.delete(socketId);
      }
    };

    peerConnectionsRef.current.set(socketId, pc);
    return pc;
  };

  const createOffer = async (targetSocketId) => {
    try {
      const pc =
        peerConnectionsRef.current.get(targetSocketId) ||
        createPeerConnection(targetSocketId);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      if (socket) {
        socket.emit("webrtc-offer", {
          meetingId,
          targetSocketId,
          offer,
          from: socket.id
        });
      }
    } catch (err) {
      console.error("Error creating offer", err);
    }
  };

  const handleOffer = async (offer, fromSocketId) => {
    try {
      const pc =
        peerConnectionsRef.current.get(fromSocketId) ||
        createPeerConnection(fromSocketId);

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (socket) {
        socket.emit("webrtc-answer", {
          meetingId,
          targetSocketId: fromSocketId,
          answer,
          from: socket.id
        });
      }
    } catch (err) {
      console.error("Error handling offer", err);
    }
  };

  const toggleMic = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
      setIsMicOn(track.enabled);
    });
  };

  const toggleCamera = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
      setIsCameraOn(track.enabled);
    });
  };

  const startScreenShare = async () => {
    if (!navigator.mediaDevices.getDisplayMedia) {
      alert("Screen sharing is not supported in this browser.");
      return;
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true
      });
      const screenTrack = screenStream.getVideoTracks()[0];

      peerConnectionsRef.current.forEach((pc) => {
        const sender = pc
          .getSenders()
          .find((s) => s.track && s.track.kind === "video");
        if (sender) {
          sender.replaceTrack(screenTrack);
        }
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
      }

      screenTrack.onended = () => {
        stopScreenShare();
      };

      setIsScreenSharing(true);
    } catch (err) {
      console.error("Error sharing screen", err);
    }
  };

  const stopScreenShare = () => {
    if (!localStreamRef.current) return;
    const videoTrack = localStreamRef.current.getVideoTracks()[0];
    if (!videoTrack) return;

    peerConnectionsRef.current.forEach((pc) => {
      const sender = pc
        .getSenders()
        .find((s) => s.track && s.track.kind === "video");
      if (sender) {
        sender.replaceTrack(videoTrack);
      }
    });

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    setIsScreenSharing(false);
  };

  const handleLeave = () => {
    if (socket) {
      socket.emit("leave-meeting", { meetingId });
      socket.disconnect();
    }

    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    remoteStreamsRef.current.clear();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }

    navigate("/");
  };

  if (!user) {
    return null;
  }

  return (
    <div className="meeting-page">
      <div className="meeting-main">
        <header className="meeting-header">
          <div>
            <h2>Meeting</h2>
            <span className="meeting-id">ID: {meetingId}</span>
          </div>
          <div className="meeting-header-right">
            <span className="user-name">You: {user.userName}</span>
          </div>
        </header>

        <VideoGrid
          localVideoRef={localVideoRef}
          remoteStreams={remoteStreamsRef.current}
          participants={participants}
        />

        <div className="meeting-controls">
          <button onClick={toggleMic} className="control-button">
            {isMicOn ? "Mute Mic" : "Unmute Mic"}
          </button>
          <button onClick={toggleCamera} className="control-button">
            {isCameraOn ? "Turn Camera Off" : "Turn Camera On"}
          </button>
          {!isScreenSharing ? (
            <button onClick={startScreenShare} className="control-button">
              Share Screen
            </button>
          ) : (
            <button onClick={stopScreenShare} className="control-button">
              Stop Share
            </button>
          )}
          <button onClick={handleLeave} className="control-button leave">
            Leave Meeting
          </button>
        </div>
      </div>

      <aside className="meeting-sidebar">
        <ChatPanel socket={socket} meetingId={meetingId} user={user} />
        <ParticipantList
          participants={participants}
          joinLeaveEvents={joinLeaveEvents}
        />
        <EmojiReactions
          socket={socket}
          meetingId={meetingId}
          onReaction={addFloatingEmoji}
        />
      </aside>

      <div className="emoji-overlay">
        {floatingEmojis.map((e) => (
          <span key={e.id} className="floating-emoji">
            {e.emoji}
          </span>
        ))}
      </div>
    </div>
  );
};

export default MeetingRoom;

