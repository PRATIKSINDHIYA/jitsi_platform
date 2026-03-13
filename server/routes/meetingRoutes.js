const express = require("express");
const {
  createMeeting,
  joinMeeting,
  getMeetingDetails,
  storeChatMessage
} = require("../controllers/meetingController");

const router = express.Router();

router.post("/", createMeeting);
router.post("/:meetingId/join", joinMeeting);
router.get("/:meetingId", getMeetingDetails);
router.post("/:meetingId/chat", storeChatMessage);

module.exports = router;

