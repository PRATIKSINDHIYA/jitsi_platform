const { v4: uuidv4 } = require("uuid");
const Meeting = require("../models/meetingModel");

// Create a new meeting
exports.createMeeting = async (req, res) => {
  try {
    const { hostName, hostId } = req.body;
    const meetingId = uuidv4();

    const meeting = await Meeting.create({
      meetingId,
      hostId: hostId || meetingId,
      hostName: hostName || "Host",
      participants: [],
      chatMessages: []
    });

    res.status(201).json({
      success: true,
      data: {
        meetingId: meeting.meetingId,
        hostId: meeting.hostId,
        hostName: meeting.hostName
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error creating meeting" });
  }
};

// Join meeting (validate and add participant if not already in the list)
exports.joinMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { userId, userName } = req.body;

    const meeting = await Meeting.findOne({ meetingId, isActive: true });
    if (!meeting) {
      return res
        .status(404)
        .json({ success: false, message: "Meeting not found or inactive" });
    }

    if (meeting.participants.length >= 100) {
      return res
        .status(400)
        .json({ success: false, message: "Meeting is full (max 100 users)" });
    }

    const exists = meeting.participants.some(
      (p) => p.userId === userId || p.userName === userName
    );

    if (!exists) {
      meeting.participants.push({
        userId,
        userName
      });
      await meeting.save();
    }

    res.json({
      success: true,
      data: {
        meetingId: meeting.meetingId,
        hostId: meeting.hostId,
        hostName: meeting.hostName,
        participants: meeting.participants
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error joining meeting" });
  }
};

// Get meeting details
exports.getMeetingDetails = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return res.status(404).json({ success: false, message: "Meeting not found" });
    }

    res.json({ success: true, data: meeting });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Error fetching meeting details" });
  }
};

// Store chat message in DB
exports.storeChatMessage = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { senderId, senderName, message } = req.body;

    const meeting = await Meeting.findOne({ meetingId, isActive: true });
    if (!meeting) {
      return res.status(404).json({ success: false, message: "Meeting not found" });
    }

    meeting.chatMessages.push({
      senderId,
      senderName,
      message
    });

    await meeting.save();

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Error storing chat message" });
  }
};

