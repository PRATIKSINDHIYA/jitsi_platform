import React, { useEffect } from "react";

const ParticipantList = ({ participants, joinLeaveEvents }) => {
  useEffect(() => {
    // no-op, component will re-render on joinLeaveEvents change
  }, [joinLeaveEvents]);

  return (
    <div className="participant-panel">
      <h3>Participants ({participants.length})</h3>
      <ul className="participant-list">
        {participants.map((p) => (
          <li key={p.socketId || p.userId} className="participant-item">
            <span className="participant-avatar">
              {p.userName?.charAt(0)?.toUpperCase() || "U"}
            </span>
            <span className="participant-name">{p.userName || "User"}</span>
          </li>
        ))}
      </ul>
      <div className="participant-events">
        {joinLeaveEvents.slice(-5).map((e, idx) => (
          <div key={idx} className="participant-event">
            {e}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ParticipantList;

