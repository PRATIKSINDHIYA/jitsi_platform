import React from "react";

const VideoGrid = ({ localVideoRef, remoteStreams, participants }) => {
  const getUserNameBySocketId = (socketId) => {
    const p = participants.find((p) => p.socketId === socketId);
    return p ? p.userName : "Guest";
  };

  return (
    <div className="video-grid">
      <div className="video-tile">
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="video-element"
        />
        <div className="video-username">You</div>
      </div>
      {Array.from(remoteStreams.entries()).map(([socketId, stream]) => (
        <div className="video-tile" key={socketId}>
          <video
            autoPlay
            playsInline
            className="video-element"
            ref={(video) => {
              if (video && stream) {
                video.srcObject = stream;
              }
            }}
          />
          <div className="video-username">{getUserNameBySocketId(socketId)}</div>
        </div>
      ))}
    </div>
  );
};

export default VideoGrid;

