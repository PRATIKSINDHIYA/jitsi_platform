import React, { useState, useEffect, useRef } from "react";

const ChatPanel = ({ socket, meetingId, user }) => {
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    const handleChatMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    socket.on("chat-message", handleChatMessage);

    return () => {
      socket.off("chat-message", handleChatMessage);
    };
  }, [socket]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSend = () => {
    if (!messageInput.trim()) return;
    const msg = {
      senderId: user.userId,
      senderName: user.userName,
      message: messageInput,
      timestamp: new Date().toISOString()
    };
    socket.emit("chat-message", { meetingId, message: msg });
    setMessageInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-panel">
      <h3>Chat</h3>
      <div className="chat-messages">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={
              m.senderId === user.userId ? "chat-message self" : "chat-message"
            }
          >
            <div className="chat-meta">
              <span className="chat-sender">{m.senderName}</span>
              <span className="chat-time">
                {new Date(m.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="chat-text">{m.message}</div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="chat-input-row">
        <textarea
          rows="2"
          placeholder="Type a message..."
          value={messageInput}
          onChange={(e) => setMessageInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button onClick={handleSend} className="primary-button">
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatPanel;

