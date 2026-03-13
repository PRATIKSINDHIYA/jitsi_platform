import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import JitsiMeeting from "../components/JitsiMeeting";
import ChatPanel from "../components/ChatPanel";
import ParticipantList from "../components/ParticipantList";
import EmojiReactions from "../components/EmojiReactions";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE_URL;

const MeetingPage = () => {
  const { meetingId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [joinLeaveEvents, setJoinLeaveEvents] = useState([]);
  const [floatingEmojis, setFloatingEmojis] = useState([]);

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

    s.on("user-joined", ({ userName }) => {
      setJoinLeaveEvents((prev) => [
        ...prev,
        `${userName || "User"} joined the meeting`
      ]);
    });

    s.on("user-left", ({ userName }) => {
      setJoinLeaveEvents((prev) => [
        ...prev,
        `${userName || "User"} left the meeting`
      ]);
    });

    return () => {
      s.emit("leave-meeting", { meetingId });
      s.disconnect();
    };
  }, [user, meetingId]);

  const handleJitsiParticipantJoined = useCallback((payload) => {
    const displayName = payload?.displayName || "User";
    const participantId = payload?.id || displayName;

    setParticipants((prev) => {
      if (prev.find((p) => p.participantId === participantId)) return prev;
      return [...prev, { participantId, userName: displayName }];
    });
    setJoinLeaveEvents((prev) => [...prev, `${displayName} joined the meeting`]);
  }, []);

  const handleJitsiParticipantLeft = useCallback((payload) => {
    const displayName = payload?.displayName || "User";
    const participantId = payload?.id || displayName;

    setParticipants((prev) => prev.filter((p) => p.participantId !== participantId));
    setJoinLeaveEvents((prev) => [...prev, `${displayName} left the meeting`]);
  }, []);

  const handleJitsiConferenceJoined = useCallback(
    (payload) => {
      // Ensure local user appears in list
      const displayName = user?.userName || payload?.displayName || "You";
      setParticipants((prev) => {
        if (prev.find((p) => p.userName === displayName)) return prev;
        return [...prev, { participantId: "local", userName: displayName }];
      });
    },
    [user]
  );

  const handleJitsiConferenceLeft = useCallback(() => {
    navigate("/");
  }, [navigate]);

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setJoinLeaveEvents((prev) => [...prev, "Meeting link copied to clipboard"]);
      })
      .catch(() => {
        alert("Unable to copy link.");
      });
  };

  const handleLeave = () => {
    if (socket) {
      socket.emit("leave-meeting", { meetingId });
      socket.disconnect();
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
            <button className="secondary-button" onClick={handleCopyLink}>
              Copy Meeting Link
            </button>
            <span className="user-name">You: {user.userName}</span>
            <button className="control-button leave" onClick={handleLeave}>
              Leave
            </button>
          </div>
        </header>

        <div className="video-container">
          <JitsiMeeting
            meetingId={meetingId}
            user={user}
            onParticipantJoined={handleJitsiParticipantJoined}
            onParticipantLeft={handleJitsiParticipantLeft}
            onConferenceJoined={handleJitsiConferenceJoined}
            onConferenceLeft={handleJitsiConferenceLeft}
          />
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

export default MeetingPage;

