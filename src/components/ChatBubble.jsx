import React from "react";
import { motion } from "framer-motion";
import { RobotOutlined, UserOutlined } from "@ant-design/icons";

export default function ChatBubble({ who, text }) {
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
}
