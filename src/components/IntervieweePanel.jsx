import React, { useEffect, useState, useRef } from "react";
import { Input, Button, Space, Progress, Typography, Modal } from "antd";
import { UploadOutlined, PauseCircleOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { useDispatch } from "react-redux";
import { v4 as uuidv4 } from "uuid";
import ChatBubble from "./ChatBubble";
import { mockGenerateQuestion, mockScoreAnswer, DURATIONS } from "../utils/mockAI";
import { motion, AnimatePresence } from "framer-motion";

const { Text, Title } = Typography;
const now = () => Date.now();

export default function IntervieweePanel({ onSessionComplete }) {
  const dispatch = useDispatch();
  const [resumeName, setResumeName] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [chat, setChat] = useState([]);
  const [answerText, setAnswerText] = useState("");
  const [timeLeft, setTimeLeft] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);
  const [aiTyping, setAiTyping] = useState(false);

  useEffect(() => {
    const qs = Array.from({ length: 6 }).map((_, i) => mockGenerateQuestion(i));
    setQuestions(qs);
  }, []);

  useEffect(() => {
    if (!questions.length) return;
    if (questionIndex >= questions.length) return handleFinish();

    const q = questions[questionIndex];
    const dur = DURATIONS[q.difficulty] ?? 30;
    setTimeLeft(dur);

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t === 1) {
          clearInterval(timerRef.current);
          handleSubmit(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => timerRef.current && clearInterval(timerRef.current);
  }, [questionIndex, questions]);

  function handleUpload(file) {
    setResumeName(file.name);
    return false;
  }

  async function handleSubmit(auto = false) {
    if (!questions[questionIndex]) return;
    if (timerRef.current) clearInterval(timerRef.current);

    const q = questions[questionIndex];
    const answer = (answerText || "").trim();
    setChat((c) => [...c, { who: "You", text: answer || "(no answer)" }]);
    setAnswerText("");
    setAiTyping(true);
    await new Promise((res) => setTimeout(res, 900));

    const { score, feedback } = mockScoreAnswer(q, answer);
    setAnswers((a) => [
      ...a,
      { q, answer, score, feedback, submittedAt: now(), auto },
    ]);
    setChat((c) => [...c, { who: "AI", text: `Score: ${score} — ${feedback}` }]);
    setAiTyping(false);

    setTimeout(() => setQuestionIndex((idx) => idx + 1), 700);
  }

  async function handleFinish() {
    const finalScore =
      Math.round(answers.reduce((acc, a) => acc + (a.score || 0), 0) / Math.max(1, answers.length));
    const candidate = {
      id: uuidv4(),
      name: resumeName ? resumeName.replace(/\.(pdf|docx)$/i, "") : `Candidate-${Date.now()}`,
      email: null,
      phone: null,
      resumeName,
      createdAt: now(),
      finalScore,
      summary: `Auto-summary: Scored ${finalScore}`,
      session: { questions, answers },
    };
    dispatch({ type: "ADD_CANDIDATE", payload: candidate });
    if (typeof onSessionComplete === "function") onSessionComplete(candidate);
    setChat((c) => [...c, { who: "AI", text: `Interview finished. Final score: ${finalScore}` }]);
  }

  function togglePause() {
    setIsPaused((p) => {
      const next = !p;
      if (next && timerRef.current) clearInterval(timerRef.current);
      else if (!next && timeLeft > 0)
        timerRef.current = setInterval(() => setTimeLeft((t) => (t <= 1 ? 0 : t - 1)), 1000);
      return next;
    });
  }

  const TypingDots = () => (
    <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 8 }}>
      <div style={{ width: 8, height: 8, borderRadius: 8, background: "#d9d9d9", animation: "blip 1s infinite" }} />
      <div style={{ width: 8, height: 8, borderRadius: 8, background: "#bfbfbf", animation: "blip 1s .2s infinite" }} />
      <div style={{ width: 8, height: 8, borderRadius: 8, background: "#a6a6a6", animation: "blip 1s .4s infinite" }} />
      <style>{`@keyframes blip {0%{transform:translateY(0)}50%{transform:translateY(-4px)}100%{transform:translateY(0)}}`}</style>
    </div>
  );

  const currentQuestion = questions[questionIndex];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16 }}>
      {/* Left panel omitted for brevity - similar as your original code */}
      {/* Use Input.Search for answer, chat list with AnimatePresence & ChatBubble */}
    </div>
  );
}
