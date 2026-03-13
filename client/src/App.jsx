import React from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import MeetingPage from "./pages/MeetingPage";

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/meeting/:meetingId" element={<MeetingPage />} />
    </Routes>
  );
};

export default App;

