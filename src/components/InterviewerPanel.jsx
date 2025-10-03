import { Table, Tag, Typography, Button } from "antd";
import { useSelector } from "react-redux";
import { useMemo } from "react";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

const { Text } = Typography;

function InterviewerPanel() {
  const candidates = useSelector((s) => s.candidates || []);

  // ----------------------
  // Excel export function
  // ----------------------
  function exportCandidatesToExcel(candidates) {
    if (!candidates.length) return;

    const data = [];

    candidates.forEach((cand) => {
      const answers = cand.session?.answers || [];
      answers.forEach((a, i) => {
        data.push({
          "Candidate Name": cand.name,
          "Resume Name": cand.resumeName,
          "Q#": i + 1,
          "Question": a.q.text,
          "Difficulty": a.q.difficulty,
          "Answer": a.answer || "(no answer)",
          "Score": a.score,
          "Feedback": a.feedback,
          "Submitted At": a.submittedAt ? new Date(a.submittedAt).toLocaleString() : "-",
        });
      });
      if (!answers.length) {
        data.push({
          "Candidate Name": cand.name,
          "Resume Name": cand.resumeName,
          "Q#": "-",
          "Question": "-",
          "Difficulty": "-",
          "Answer": "-",
          "Score": "-",
          "Feedback": "-",
          "Submitted At": "-",
        });
      }
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Candidates");
    const wbout = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([wbout], { type: "application/octet-stream" }), "candidates_sessions.xlsx");
  }

  // ----------------------
  // Table columns
  // ----------------------
  const columns = useMemo(
    () => [
      { title: "Name", dataIndex: "name", key: "name" },
      { title: "Resume", dataIndex: "resumeName", key: "resumeName" },
      {
        title: "Score",
        dataIndex: "finalScore",
        key: "finalScore",
        render: (score) => (
          <Tag color={score >= 80 ? "green" : score >= 50 ? "blue" : "red"}>{score}</Tag>
        ),
      },
      {
        title: "Created",
        dataIndex: "createdAt",
        key: "createdAt",
        render: (v) => (v ? new Date(v).toLocaleString() : "-"),
      },
    ],
    []
  );

  // ----------------------
  // Expanded row render (Q/A details)
  // ----------------------
  const expandedRowRender = (record) => {
    const answers = record.session?.answers || [];
    if (!answers.length) return <div style={{ padding: 12 }}>No Q/A available</div>;
    return (
      <div style={{ padding: 12 }}>
        {answers.map((a, i) => (
          <div
            key={i}
            style={{ marginBottom: 10, padding: 10, borderRadius: 8, background: "#fafafa" }}
          >
            <Text strong>Q{i + 1}:</Text> <Text>{a.q.text}</Text>
            <div>
              <Text type="secondary">A:</Text> {a.answer || "(no answer)"}
            </div>
            <div>
              <Text type="secondary">Score:</Text> <Tag>{a.score}</Tag>
            </div>
            <div>
              <Text type="secondary">Feedback:</Text> {a.feedback}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Button type="primary" onClick={() => exportCandidatesToExcel(candidates)}>
          Export All Sessions as Excel
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={Array.isArray(candidates) ? candidates : []}
        rowKey="id"
        expandable={{ expandedRowRender }}
        pagination={{ pageSize: 6 }}
      />
    </div>
  );
}

export default InterviewerPanel;
