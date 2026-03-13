import React, { useEffect } from "react";

const EMOJIS = ["👍", "❤️", "😂", "👏", "🎉", "🙌"];

const EmojiReactions = ({ socket, meetingId, onReaction }) => {
  useEffect(() => {
    if (!socket) return;

    const handleReaction = (reaction) => {
      onReaction(reaction);
    };

    socket.on("emoji-reaction", handleReaction);

    return () => {
      socket.off("emoji-reaction", handleReaction);
    };
  }, [socket, onReaction]);

  const sendReaction = (emoji) => {
    const payload = {
      emoji,
      createdAt: new Date().toISOString()
    };
    socket.emit("emoji-reaction", { meetingId, reaction: payload });
    onReaction(payload);
  };

  return (
    <div className="emoji-panel">
      <h3>Reactions</h3>
      <div className="emoji-row">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            className="emoji-button"
            onClick={() => sendReaction(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};

export default EmojiReactions;

