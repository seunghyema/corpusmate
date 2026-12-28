import { compareExpressions, findSentences, searchCorpus } from "./corpus";

export type Level = "middle" | "high";

export type KwicLine = {
  id: string;
  left: string;
  key: string;
  right: string;
  text: string;
};

export function maxLenFor(level: Level) {
  return level === "middle" ? 80 : 140;
}

export function splitKwic(sentence: string, expression: string): Omit<KwicLine, "id"> | null {
  const lower = sentence.toLowerCase();
  const target = expression.trim().toLowerCase();
  const start = lower.indexOf(target);
  if (start < 0) return null;
  return {
    left: sentence.slice(0, start),
    key: sentence.slice(start, start + expression.trim().length),
    right: sentence.slice(start + expression.trim().length),
    text: sentence,
  };
}

export function toKwic(hits: { id: string; text: string }[], expression: string): KwicLine[] {
  return hits
    .map((hit) => {
      const line = splitKwic(hit.text, expression);
      return line ? { ...line, id: hit.id } : null;
    })
    .filter((line): line is KwicLine => line !== null);
}

export function isPhrase(expression: string) {
  return expression.trim().split(/\s+/).length >= 2;
}

export type QuizItem = {
  id: string;
  sentenceId: string;
  prompt: string;
  answer: string;
  choices: string[];
  hints: string[];
  explanation: string;
  source: string;
};

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function makeCloze(sentence: string, expression: string) {
  const words = expression.trim().split(/\s+/);
  if (words.length < 2) return null;
  const answer = words[0];
  const rest = words.slice(1).join(" ");
  const pattern = new RegExp(escapeRegExp(expression.trim()), "i");
  if (!pattern.test(sentence)) return null;
  const prompt = sentence.replace(pattern, `_____ ${rest}`);
  return { answer, rest, prompt };
}

export function verifiedDistractors(answerPhrase: string, rest: string, candidates: string[]) {
  const checked = candidates
    .map((word) => word.trim().toLowerCase())
    .filter((word) => word && word !== answerPhrase.split(/\s+/)[0].toLowerCase())
    .map((word) => {
      const expression = `${word} ${rest}`;
      const count = searchCorpus(expression, 1).count;
      return { word, expression, count };
    })
    .filter((item) => item.count === 0);

  const unique: typeof checked = [];
  for (const item of checked) {
    if (!unique.some((u) => u.word === item.word)) unique.push(item);
  }
  return unique.slice(0, 3);
}

export function pickQuizSentences(expression: string, level: Level, limit = 3) {
  return findSentences(expression, 12, maxLenFor(level)).slice(0, limit);
}

export function compareForStudent(expressions: string[]) {
  return compareExpressions(expressions).map((r) => ({
    expression: r.expression,
    count: r.count,
    source: r.source,
  }));
}

export function shuffle<T>(items: T[]) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
