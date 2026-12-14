const headers = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin",
  "cache-control": "no-store",
};

function json(data, status = 200) {
  return Response.json(data, {status, headers});
}

function bad(message, status = 400) {
  return json({error: message}, status);
}

function clean(value, limit) {
  return (typeof value === "string" ? value.trim() : "").slice(0, limit);
}

function validId(id) {
  return /^[a-z0-9-]{1,40}$/.test(id ?? "");
}

function cleanProfile(input, id) {
  const name = clean(input.name, 60);
  if (!name) throw new Error("Hãy nhập tên hiển thị.");
  return {
    id, name, role: clean(input.role, 80), note: clean(input.note, 600),
    hobbies: clean(input.hobbies, 160), color: ["purple", "peach", "mint", "lime"].includes(input.color) ? input.color : "purple",
  };
}

function cleanEntry(input, id, previous, finish) {
  const raw = previous?.completedAt ? previous.raw : clean(input.raw, 10000);
  const profileId = previous?.completedAt ? previous.profileId : input.profileId;
  const day = previous?.completedAt ? previous.day : input.day;
  const title = previous?.completedAt ? previous.title : clean(input.title, 120);
  const mission = previous?.completedAt ? previous.mission : (missions.some(item => item.id === input.mission) ? input.mission : "observe");
  if (!title || !raw || !/^\d{4}-\d{2}-\d{2}$/.test(day ?? "") || day > dayKey() ||
      Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) {
    throw new Error("Hãy kiểm tra tiêu đề, ngày quan sát và nội dung sự kiện.");
  }
  const evidence = [];
  for (const item of (Array.isArray(input.evidence) ? input.evidence.slice(0, 20) : [])) {
    const quote = clean(item?.quote, 700);
    if (!validId(item?.id) || evidence.some(saved => saved.id === item.id) || !quote || !raw.includes(quote)) {
      throw new Error("Mỗi dẫn chứng phải trích nguyên văn từ sự kiện.");
    }
    evidence.push({id: item.id, quote, kind: Object.hasOwn(evidenceTypes, item.kind) && (item.kind !== "inner" || profileId === SELF) ? item.kind : "context"});
  }
  const linked = [...new Set(Array.isArray(input.linked) ? input.linked : [])].filter(link => evidence.some(item => item.id === link));
  const system = systems.includes(input.system) ? input.system : "";
  const entry = {
    id, profileId, title, day, raw, mission, evidence, linked, system,
    reasoning: clean(input.reasoning, 3000), hypothesis: clean(input.hypothesis, 600),
    alternate: clean(input.alternate, 1200), test: clean(input.test, 1200),
    type: system ? clean(input.type, 80) : "",
    confidence: Object.hasOwn(certainty, input.confidence) ? input.confidence : "low",
    step: [1, 2, 3].includes(input.step) ? input.step : 1,
    updatedAt: new Date().toISOString(),
  };
  if (entry.step >= 3 && !evidence.length) throw new Error("Hãy thêm ít nhất một dẫn chứng.");
  if (finish || previous?.completedAt) {
    const problem = completionProblem(entry, previous);
    if (problem) throw new Error(problem);
    entry.completedAt = previous?.completedAt ?? entry.updatedAt;
    entry.alternateAt = previous?.alternateAt ?? (entry.alternate ? entry.completedAt : null);
    entry.testAt = previous?.testAt ?? (entry.test ? entry.completedAt : null);
    entry.xp = 30 + (entry.alternateAt ? 10 : 0) + (entry.testAt ? 10 : 0);
    entry.step = 3;
  }
  return entry;
}

function parseRecord(row) {
  return row ? {...JSON.parse(row.payload), revision: row.revision} : null;
}

async function appApi(request, env, url) {
  const owner = request.headers.get("oai-authenticated-user-id");
  if (!owner) return bad("Hãy mở ứng dụng bằng tài khoản ChatGPT của bạn.", 401);
  if (!env.DB) return bad("Kho nhật ký hiện chưa sẵn sàng.", 503);
  if (request.method === "GET" && url.pathname === "/api/data") {
    const result = await env.DB.prepare("SELECT kind, revision, payload FROM journal_records WHERE owner = ?").bind(owner).all();
    const data = {profiles: [], entries: []};
    for (const row of result.results) data[row.kind === "profile" ? "profiles" : "entries"].push(parseRecord(row));
    return json(data);
  }

  const match = /^\/api\/(profile|entry)\/([a-z0-9-]{1,40})$/.exec(url.pathname);
  if (!match) return bad("Không tìm thấy dữ liệu.", 404);
  if (!["PUT", "DELETE"].includes(request.method)) return bad("Thao tác này không được hỗ trợ.", 405);
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (request.headers.get("origin") && request.headers.get("origin") !== url.origin)) {
    return bad("Yêu cầu lưu không đến từ ứng dụng.", 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return bad("Dữ liệu lưu không hợp lệ.", 415);
  const [, kind, id] = match;
  const body = await request.text();
  if (body.length > 55000) return bad("Nội dung vượt quá giới hạn lưu.", 413);
  let input;
  try { input = JSON.parse(body); } catch { return bad("Dữ liệu lưu không hợp lệ."); }
  if (!input || !Number.isInteger(input.revision) || input.revision < 0) return bad("Phiên bản dữ liệu không hợp lệ.");

  const record = await env.DB.prepare("SELECT revision, payload FROM journal_records WHERE owner = ? AND kind = ? AND id = ?")
    .bind(owner, kind, id).first();
  const previous = parseRecord(record);
  if ((previous?.revision ?? 0) !== input.revision) return bad("Mục này vừa thay đổi ở nơi khác. Hãy sao chép phần đang nhập và mở lại để tiếp tục.", 409);

  if (request.method === "DELETE") {
    if (kind !== "entry" || !previous) return bad("Không tìm thấy sự kiện.", 404);
    const result = await env.DB.prepare("DELETE FROM journal_records WHERE owner = ? AND kind = ? AND id = ? AND revision = ?")
      .bind(owner, kind, id, input.revision).run();
    return result.meta.changes ? json({ok: true}) : bad("Sự kiện vừa thay đổi ở nơi khác.", 409);
  }

  let next;
  try {
    next = kind === "profile" ? cleanProfile(input, id) : cleanEntry(input, id, previous, input.finish === true);
  } catch (error) {
    return bad(error.message);
  }
  if (kind === "entry" && next.profileId !== SELF) {
    if (!validId(next.profileId)) return bad("Hãy chọn hồ sơ quan sát.");
    const profile = await env.DB.prepare("SELECT id FROM journal_records WHERE owner = ? AND kind = 'profile' AND id = ?")
      .bind(owner, next.profileId).first();
    if (!profile) return bad("Không tìm thấy hồ sơ đã chọn.");
  }

  const update = previous
    ? env.DB.prepare("UPDATE journal_records SET payload = ?, revision = revision + 1 WHERE owner = ? AND kind = ? AND id = ? AND revision = ?")
      .bind(JSON.stringify(next), owner, kind, id, input.revision)
    : env.DB.prepare("INSERT INTO journal_records (owner, kind, id, revision, payload) VALUES (?, ?, ?, 1, ?) ON CONFLICT DO NOTHING")
      .bind(owner, kind, id, JSON.stringify(next));
  const result = await update.run();
  return result.meta.changes
    ? json({...next, revision: input.revision + 1})
    : bad("Mục này vừa thay đổi ở nơi khác. Hãy mở lại để tiếp tục.", 409);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await appApi(request, env, url); }
      catch (error) {
        console.error("Journal storage failure", error);
        return bad("Không kết nối được với kho nhật ký. Vui lòng thử lại.", 503);
      }
    }
    const asset = Object.hasOwn(assets, url.pathname) ? assets[url.pathname] : null;
    if (!asset) return new Response("Không tìm thấy trang.", {status: 404, headers});
    if (!["GET", "HEAD"].includes(request.method)) return new Response(null, {status: 405, headers});
    const body = asset.binary ? Uint8Array.from(atob(asset.body), char => char.charCodeAt(0)) : asset.body;
    return new Response(request.method === "HEAD" ? null : body, {
      headers: {
        ...headers, "content-type": asset.type,
        "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'",
      },
    });
  },
};
