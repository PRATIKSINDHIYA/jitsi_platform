import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const Home = () => {
  const [meetingIdInput, setMeetingIdInput] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleCreateMeeting = async () => {
    setError("");
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/meetings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostName: name })
      });
      const data = await res.json();
      if (data.success) {
        const meetingId = data.data.meetingId;
        sessionStorage.setItem(
          "meetingUser",
          JSON.stringify({ userName: name, userId: data.data.hostId })
        );
        navigate(`/meeting/${meetingId}`);
      } else {
        setError(data.message || "Failed to create meeting.");
      }
    } catch (err) {
      setError("Error creating meeting.");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinMeeting = async () => {
    setError("");
    if (!name.trim() || !meetingIdInput.trim()) {
      setError("Please enter your name and meeting ID.");
      return;
    }
    setLoading(true);
    try {
      const userId = crypto.randomUUID();
      const res = await fetch(`${API_BASE_URL}/api/meetings/${meetingIdInput}`);
      const data = await res.json();
      if (data.success) {
        sessionStorage.setItem(
          "meetingUser",
          JSON.stringify({ userName: name, userId })
        );
        navigate(`/meeting/${meetingIdInput}`);
      } else {
        setError(data.message || "Meeting not found.");
      }
    } catch (err) {
      setError("Error validating meeting.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="card">
        <h1 className="title">Live Meeting Platform</h1>
        <p className="subtitle">
          Create or join live video meetings with chat, screen share, and emoji
          reactions.
        </p>

        <div className="form-group">
          <label>Your Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
          />
        </div>

        <div className="actions-row">
          <button
            className="primary-button"
            onClick={handleCreateMeeting}
            disabled={loading}
          >
            {loading ? "Creating..." : "Create Meeting"}
          </button>
        </div>

        <div className="divider">
          <span>OR</span>
        </div>

        <div className="form-group">
          <label>Meeting ID</label>
          <input
            type="text"
            value={meetingIdInput}
            onChange={(e) => setMeetingIdInput(e.target.value)}
            placeholder="Paste meeting ID to join"
          />
        </div>

        <button
          className="secondary-button"
          onClick={handleJoinMeeting}
          disabled={loading}
        >
          Join Meeting
        </button>

        {error && <div className="error-text">{error}</div>}

        <p className="footer-note">
          Built with React, Node.js, MongoDB, Socket.IO and Jitsi Meet.
        </p>
      </div>
    </div>
  );
};

export default Home;

