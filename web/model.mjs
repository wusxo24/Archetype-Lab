export const ZONE = "Asia/Ho_Chi_Minh";
export const SELF = "self";

export const evidenceTypes = {
  action: "Hành động",
  words: "Lời nói",
  context: "Bối cảnh",
  inner: "Trải nghiệm bên trong",
};

export const levels = [
  { title: "Người quan sát", xp: 0 },
  { title: "Người phân tích", xp: 100 },
  { title: "Người kiểm chứng", xp: 250 },
  { title: "Nhà nghiên cứu", xp: 500 },
  { title: "Người dẫn đường", xp: 900 },
];

export const missions = [
  { id: "observe", title: "Một khoảnh khắc đáng chú ý", short: "Ghi lại một quan sát", text: "Ghi lại một tình huống, chọn một chi tiết và viết suy nghĩ của bạn.", icon: "scan", tone: "lime", xp: 30 },
  { id: "rethink", title: "Thử một góc nhìn khác", short: "Đặt cách giải thích khác", text: "Thử tìm cách giải thích khác cho cùng một hành vi.", icon: "shuffle", tone: "purple", xp: 10 },
  { id: "verify", title: "Điều gì sẽ đổi ý mình?", short: "Đặt câu hỏi kiểm chứng", text: "Nêu một điều bạn có thể quan sát thêm để kiểm tra giả thuyết.", icon: "target", tone: "peach", xp: 10 },
];

export const systems = ["MBTI", "Enneagram", "Socionics", "Attitudinal Psyche", "Big Five", "Khí chất", "Khác"];
export const certainty = { low: "Thấp", medium: "Vừa", high: "Cao" };

export function dayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit"}).formatToParts(date);
  const values = Object.fromEntries(parts.map(({type, value}) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addDays(day, offset) {
  const date = new Date(day + "T12:00:00.000Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function progress(entries, today = dayKey()) {
  const entriesDone = entries.filter(entry => entry.completedAt);
  const days = new Set(entriesDone.map(entry => dayKey(new Date(entry.completedAt))));
  const xp = entriesDone.reduce((sum, entry) => sum + entry.xp, 0);
  const rank = levels.findLastIndex(level => xp >= level.xp);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  let longest = 0;
  let run = 0;
  let last = null;
  for (const day of [...days].sort()) {
    run = last && addDays(last, 1) === day ? run + 1 : 1;
    longest = Math.max(run, longest);
    last = day;
  }
  const recent = entriesDone.filter(entry => dayKey(new Date(entry.completedAt)) === today);
  return {
    xp, rank, streak, longest, days,
    done: {
      observe: recent.length > 0,
      rethink: recent.some(entry => entry.alternateAt && dayKey(new Date(entry.alternateAt)) === today),
      verify: recent.some(entry => entry.testAt && dayKey(new Date(entry.testAt)) === today),
    },
  };
}

export function newEntry(profileId = SELF, mission = "observe") {
  return {
    id: globalThis.crypto.randomUUID(), revision: 0,
    profileId, mission, title: "", day: dayKey(), raw: "",
    evidence: [], reasoning: "", hypothesis: "", alternate: "", test: "",
    system: "", type: "", confidence: "low", linked: [], step: 1,
  };
}

export function suggestions(raw) {
  if (!raw.trim()) return [];
  const segmenter = new Intl.Segmenter("vi", {granularity: "sentence"});
  const pieces = raw.split(/\n+/).flatMap(line => Array.from(segmenter.segment(line), item => item.segment.trim()));
  return [...new Set(pieces.filter(piece => piece && piece.length <= 700))].slice(0, 10);
}

export function hasEvidence(entry) {
  return entry.linked.some(id => entry.evidence.some(item => item.id === id));
}

export function completionProblem(entry, prev) {
  if (!entry.title || !entry.day || !entry.raw) return "Hãy ghi đầy đủ tiêu đề, ngày và sự kiện.";
  if (!hasEvidence(entry)) return "Hãy liên kết ít nhất một dẫn chứng với lập luận.";
  if (!entry.reasoning || !entry.hypothesis) return "Hãy viết lập luận và giả thuyết của bạn.";
  if (!prev?.completedAt && entry.mission === "rethink" && !entry.alternate) return "Hãy viết thêm một cách giải thích khác.";
  if (!prev?.completedAt && entry.mission === "verify" && !entry.test) return "Hãy viết điều bạn muốn kiểm chứng.";
  if (entry.system && !entry.type) return "Hãy nhập giả thuyết typology hoặc bỏ chọn hệ thống.";
  return "";
}
