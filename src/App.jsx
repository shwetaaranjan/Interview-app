// src/App.jsx
import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  Layout,
  Tabs,
  Upload,
  Button,
  Table,
  Tag,
  Progress,
  Input,
  Avatar,
  Switch,
  Space,
  Typography,
  Modal,
} from "antd";
import {
  UploadOutlined,
  UserOutlined,
  RobotOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons";
import { motion, AnimatePresence } from "framer-motion";

import { Provider, useDispatch, useSelector } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";
import { PersistGate } from "redux-persist/integration/react";
import { v4 as uuidv4 } from "uuid";

import "./App.css";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

/* -----------------------------
   Redux Store & Reducer
----------------------------- */
const initialState = { candidates: [] };
function rootReducer(state = initialState, action) {
  switch (action.type) {
    case "ADD_CANDIDATE":
      return { ...state, candidates: [...state.candidates, action.payload] };
    case "UPDATE_CANDIDATE":
      return {
        ...state,
        candidates: state.candidates.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case "SET_CANDIDATES":
      return { ...state, candidates: action.payload };
    default:
      return state;
  }
}

const persistConfig = { key: "swipe_interview_v1", storage };
const persistedReducer = persistReducer(persistConfig, rootReducer);
const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
});
const persistor = persistStore(store);

/* -----------------------------
   Mock AI Questions & Scoring
----------------------------- */
const DIFFICULTY_PLAN = ["Easy", "Easy", "Medium", "Medium", "Hard", "Hard"];
const DURATIONS = { Easy: 20, Medium: 60, Hard: 120 };

function mockGenerateQuestion(index) {
  const difficulty = DIFFICULTY_PLAN[index];
  return {
    id: `q-${index + 1}`,
    text: `${difficulty} Q${index + 1}: Explain a core full-stack concept related to ${
      index < 2 ? "frontend" : index < 4 ? "backend" : "system design"
    }.`,
    difficulty,
  };
}

function mockScoreAnswer(question, answer) {
  const len = (answer || "").trim().length;
  let base =
    Math.min(100, Math.max(10, Math.floor(len / 5) + Math.floor(Math.random() * 15)));
  const factor = question.difficulty === "Easy" ? 0.9 : question.difficulty === "Medium" ? 1 : 1.1;
  const score = Math.max(0, Math.min(100, Math.round(base * factor)));
  const feedback = `Auto-feedback: ${len} chars, difficulty=${question.difficulty}`;
  return { score, feedback };
}

/* -----------------------------
   Helpers
----------------------------- */
const now = () => Date.now();

/* -----------------------------
   Chat Bubble
----------------------------- */
const ChatBubble = ({ who, text }) => {
  const isAI = who === "AI";
  return (
    <motion.div
      initial={{ opacity: 0, x: isAI ? -12 : 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      style={{ display: "flex", justifyContent: isAI ? "flex-start" : "flex-end", marginBottom: 8 }}
    >
      <div
        style={{
          maxWidth: "78%",
          padding: "10px 12px",
          borderRadius: 14,
          background: isAI ? "#f5f5f7" : "#096dd9",
          color: isAI ? "#000" : "#fff",
          boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {isAI ? <RobotOutlined /> : <UserOutlined />}
          <strong style={{ fontSize: 13 }}>{isAI ? "AI" : "You"}</strong>
        </div>
        <div style={{ marginTop: 6, whiteSpace: "pre-wrap", fontSize: 14 }}>{text}</div>
      </div>
    </motion.div>
  );
};

/* -----------------------------
   Interviewee Panel
----------------------------- */
function IntervieweePanel({ onSessionComplete }) {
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
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleSubmit(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [questionIndex, questions]);

  function handleUpload(file) {
    setResumeName(file.name);
    return false;
  }

  async function handleSubmit(auto = false) {
    if (!questions[questionIndex]) return;
    clearInterval(timerRef.current);
    timerRef.current = null;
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
    const finalScore = Math.round(
      answers.reduce((acc, a) => acc + (a.score || 0), 0) / Math.max(1, answers.length)
    );
    const candidate = {
      id: uuidv4(),
      name: resumeName ? resumeName.replace(/\.(pdf|docx)$/i, "") : `Candidate-${Date.now()}`,
      resumeName,
      createdAt: now(),
      finalScore,
      summary: `Auto-summary: Scored ${finalScore}`,
      session: { questions, answers },
    };
    dispatch({ type: "ADD_CANDIDATE", payload: candidate });
    if (onSessionComplete) onSessionComplete(candidate);
    setChat((c) => [...c, { who: "AI", text: `Interview finished. Final score: ${finalScore}` }]);
  }

  function togglePause() {
    setIsPaused((p) => {
      const next = !p;
      if (next) clearInterval(timerRef.current);
      else if (timeLeft > 0) {
        timerRef.current = setInterval(() => setTimeLeft((t) => (t <= 1 ? 0 : t - 1)), 1000);
      }
      return next;
    });
  }

  const TypingDots = () => (
    <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 8 }}>
      {[0, 0, 0].map((_, i) => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: 8,
            background: "#bfbfbf",
            animation: `blip 1s ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <style>{`@keyframes blip {0%{transform:translateY(0)}50%{transform:translateY(-4px)}100%{transform:translateY(0)}}`}</style>
    </div>
  );

  const currentQuestion = questions[questionIndex];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16 }}>
      {/* Left: Chat + question */}
      <div style={{ background: "#fff", borderRadius: 8, padding: 16, minHeight: 560 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <Title level={5} style={{ margin: 0 }}>Mock Interview</Title>
          <Space>
            <Upload beforeUpload={handleUpload} showUploadList={false}>
              <Button icon={<UploadOutlined />}>
                Resume: {resumeName ?? "Not uploaded"}
              </Button>
            </Upload>
            <Button onClick={togglePause} icon={isPaused ? <PlayCircleOutlined /> : <PauseCircleOutlined />}>
              {isPaused ? "Resume" : "Pause"}
            </Button>
          </Space>
        </div>

        <Text type="secondary">Question progress</Text>
        <Progress percent={Math.round((questionIndex / questions.length) * 100)} size="small" style={{ marginBottom: 12 }}/>

        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ padding: 16, borderRadius: 8, background: "#fafafa", minHeight: 120, marginBottom: 8 }}>
              <Text strong>Question</Text>
              <div style={{ marginTop: 8, minHeight: 48, fontSize: 15 }}>
                {currentQuestion?.text ?? "Interview not started or finished."}
              </div>
              <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Text type="secondary">Difficulty: {currentQuestion?.difficulty ?? "-"}</Text>
                <Progress type="circle" percent={timeLeft ? Math.round((timeLeft / (DURATIONS[currentQuestion?.difficulty] ?? 30)) * 100) : 0} width={60} format={(p) => `${timeLeft ?? 0}s`} />
              </div>
            </div>

            <div style={{ height: 260, overflowY: "auto", padding: 10 }}>
              <AnimatePresence>
                {chat.map((m, i) => <ChatBubble key={i} {...m} />)}
                {aiTyping && <TypingDots />}
              </AnimatePresence>
            </div>

            <Input.Search
              placeholder="Type your answer..."
              enterButton="Submit"
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              onSearch={() => handleSubmit(false)}
              allowClear
            />
          </div>

          <div style={{ width: 360 }}>
            <div style={{ background: "#fff", padding: 12, borderRadius: 8, marginBottom: 12 }}>
              <Title level={5} style={{ margin: 0 }}>Session Summary</Title>
              <Text>Question #{questionIndex + 1} / {questions.length}</Text>
              <div style={{ marginTop: 8 }}>
                {answers.slice(-3).map((a, i) => (
                  <div key={i}>
                    <Text strong>Q{questionIndex - 2 + i}:</Text> {a.q.text}
                    <div>Score: <Tag color="blue">{a.score}</Tag></div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: "#fff", padding: 12, borderRadius: 8 }}>
              <Title level={5}>Quick Actions</Title>
              <Space direction="vertical" style={{ marginTop: 12, width: "100%" }}>
                <Button onClick={() => { setQuestionIndex(0); setAnswers([]); setChat([]); setAnswerText(""); }}>
                  Restart Session
                </Button>
                <Button danger onClick={() => {
                  const candidate = { id: uuidv4(), name: resumeName ?? `Candidate-${Date.now()}`, resumeName, createdAt: now(), finalScore: Math.round(answers.reduce((acc,a)=>acc+(a.score||0),0)/Math.max(1,answers.length)), summary: "Partial session", session: {questions,answers}};
                  dispatch({ type: "ADD_CANDIDATE", payload: candidate });
                  Modal.info({ title: "Session saved", content: "Partial session saved to dashboard." });
                }}>
                  Save Partial Session
                </Button>
              </Space>
            </div>
          </div>
        </div>
      </div>

      {/* Right column: Live metrics */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ background: "#fff", borderRadius: 8, padding: 12 }}>
          <Title level={5}>Live Metrics</Title>
          <Text type="secondary">Questions answered</Text>
          <Progress percent={Math.round((answers.length / questions.length) * 100)} />
          <Text type="secondary">Avg score (so far)</Text>
          <Tag color="blue">{answers.length ? Math.round(answers.reduce((s,a)=>s+a.score,0)/answers.length) : "-"}</Tag>
        </div>
        <div style={{ background: "#fff", borderRadius: 8, padding: 12 }}>
          <Title level={5}>Candidate Info</Title>
          <Text strong>Name</Text>
          <div>{resumeName ?? "No resume"}</div>
        </div>
      </div>
    </div>
  );
}

/* -----------------------------
   Interviewer Panel
----------------------------- */
function InterviewerPanel() {
  const candidates = useSelector((s) => s.candidates || []);

  const columns = useMemo(() => [
    { title: "Name", dataIndex: "name", key: "name" },
    { title: "Resume", dataIndex: "resumeName", key: "resumeName" },
    { title: "Score", dataIndex: "finalScore", key: "finalScore",
      render: (score) => <Tag color={score>=80?"green":score>=50?"blue":"red"}>{score}</Tag> },
    { title: "Created", dataIndex: "createdAt", key: "createdAt", render: v=>v?new Date(v).toLocaleString():"-" },
  ], []);

  const expandedRowRender = (record) => {
    const answers = record.session?.answers || [];
    if (!answers.length) return <div style={{ padding: 12 }}>No Q/A available</div>;
    return (
      <div style={{ padding: 12 }}>
        {answers.map((a,i)=>(
          <div key={i} style={{ marginBottom:10, padding:10, borderRadius:8, background:"#fafafa" }}>
            <Text strong>Q{i+1}:</Text> <Text>{a.q.text}</Text>
            <div><Text type="secondary">A:</Text> {a.answer||"(no answer)"}</div>
            <div><Text type="secondary">Score:</Text> <Tag>{a.score}</Tag></div>
            <div><Text type="secondary">Feedback:</Text> {a.feedback}</div>
          </div>
        ))}
      </div>
    );
  };

  return <Table columns={columns} dataSource={candidates} rowKey="id" expandable={{ expandedRowRender }} pagination={{ pageSize:6 }}/>;
}

/* -----------------------------
   Root App
----------------------------- */
export default function RootApp() {
  const [dark, setDark] = useState(false);
  useEffect(() => { if(dark) document.documentElement.classList.add("dark-theme"); else document.documentElement.classList.remove("dark-theme"); }, [dark]);
  const tabItems = [
    { key:"1", label:"Interviewee", children:<IntervieweePanel /> },
    { key:"2", label:"Interviewer", children:<InterviewerPanel /> },
  ];

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <Layout style={{ minHeight:"100vh" }}>
          <Header style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background: dark?"#0f1724":"#001529" }}>
            <Space>
              <Avatar icon={<RobotOutlined />} />
              <Title level={4} style={{ color:"#fff", margin:0 }}>AI Interview Assistant</Title>
            </Space>
            <Space>
              <Text style={{ color:"#fff" }}>{dark?"Dark":"Light"}</Text>
              <Switch checked={dark} onChange={setDark} />
            </Space>
          </Header>
          <Content style={{ padding:20, background: dark?"#071124":"#f0f2f5" }}>
            <div style={{ maxWidth:1200, margin:"0 auto" }}><Tabs defaultActiveKey="1" items={tabItems} /></div>
          </Content>
        </Layout>
      </PersistGate>
    </Provider>
  );
}
