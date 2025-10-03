export const DIFFICULTY_PLAN = ["Easy", "Easy", "Medium", "Medium", "Hard", "Hard"];
export const DURATIONS = { Easy: 20, Medium: 60, Hard: 120 };

export function mockGenerateQuestion(index) {
  const difficulty = DIFFICULTY_PLAN[index];
  return {
    id: `q-${index + 1}`,
    text: `${difficulty} Q${index + 1}: Explain a core full-stack concept related to ${
      index < 2 ? "frontend" : index < 4 ? "backend" : "system design"
    }.`,
    difficulty,
  };
}

export function mockScoreAnswer(question, answer) {
  const len = (answer || "").trim().length;
  let base = Math.min(100, Math.max(10, Math.floor(len / 5) + Math.floor(Math.random() * 15)));
  const factor = question.difficulty === "Easy" ? 0.9 : question.difficulty === "Medium" ? 1 : 1.1;
  const score = Math.max(0, Math.min(100, Math.round(base * factor)));
  const feedback = `Auto-feedback: ${len} chars, difficulty=${question.difficulty}`;
  return { score, feedback };
}
