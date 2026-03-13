import React from "react";
import { JitsiMeeting as JitsiMeetingSdk } from "@jitsi/react-sdk";

const JitsiMeeting = ({
  meetingId,
  user,
  onParticipantJoined,
  onParticipantLeft,
  onConferenceJoined,
  onConferenceLeft
}) => {
  return (
    <JitsiMeetingSdk
      domain="meet.jit.si"
      roomName={meetingId}
      userInfo={{ displayName: user.userName }}
      configOverwrite={{
        prejoinPageEnabled: false
      }}
      interfaceConfigOverwrite={{
        DISABLE_JOIN_LEAVE_NOTIFICATIONS: true
      }}
      onApiReady={(externalApi) => {
        // Participant events from the Jitsi External API (IFrame API)
        externalApi.addListener("participantJoined", (payload) => {
          onParticipantJoined?.(payload);
        });
        externalApi.addListener("participantLeft", (payload) => {
          onParticipantLeft?.(payload);
        });
        externalApi.addListener("videoConferenceJoined", (payload) => {
          onConferenceJoined?.(payload);
        });
        externalApi.addListener("videoConferenceLeft", (payload) => {
          onConferenceLeft?.(payload);
        });
      }}
      getIFrameRef={(iframeRef) => {
        iframeRef.style.height = "100%";
        iframeRef.style.width = "100%";
      }}
    />
  );
};

export default JitsiMeeting;

