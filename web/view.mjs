import { SELF, addDays, certainty, dayKey, evidenceTypes, levels, missions, progress, suggestions, systems } from "./model.mjs";

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-1a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-3-3.9M16 4a4 4 0 0 1 0 7.8"/><circle cx="9.5" cy="8" r="4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  chart: '<path d="M4 19V5m0 14h16m-12-3v-3m5 3V8m5 8V6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  scan: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/><circle cx="12" cy="12" r="3"/>',
  shuffle: '<path d="m18 4 3 3-3 3m0 4 3 3-3 3M3 7h3c5 0 7 10 12 10h3M3 17h3c2.5 0 4.3-2.8 6-5.1S15.5 7 18 7h3"/>',
  flame: '<path d="M12 22a7 7 0 0 0 7-7c0-3.5-2-6.3-3.3-7.6 0 2.6-1.5 3.1-1.5 3.1C14.9 6.7 13 4 11 2c.4 3.1-1.5 5.9-3.6 8.5A8 8 0 0 0 5 15a7 7 0 0 0 7 7Z"/><path d="M12 22a3 3 0 0 0 3-3c0-1.9-1.4-3-3-4.5C10.4 16 9 17.1 9 19a3 3 0 0 0 3 3Z"/>',
  gem: '<path d="M3 8.5 6.5 4h11L21 8.5 12 21 3 8.5Zm0 0h18M6.5 4 12 21l5.5-17"/>',
  check: '<path d="m5 12 4 4 10-9"/>',
  book: '<path d="M5 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 18a2 2 0 0 1 2-2h13m-9-8h5m-5 4h5"/>',
  edit: '<path d="m14 5 5 5M5 19l4.3-.9L20 7.4a1.4 1.4 0 0 0 0-2L18.6 4a1.4 1.4 0 0 0-2 0L6 14.7 5 19Z"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4m-5 3h18"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  shield: '<path d="m12 22 1.5-.8C17.4 19.2 20 15.3 20 11V5l-8-3-8 3v6c0 4.3 2.6 8.2 6.5 10.2L12 22Z"/><path d="m9 12 2 2 4-4"/>',
  quote: '<path d="M3 13c0-4 2-6 6-7M13 13c0-4 2-6 6-7"/><rect x="3" y="12" width="7" height="6" rx="1"/><rect x="13" y="12" width="7" height="6" rx="1"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  spark: '<path d="M12 2 14.8 9.2 22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z"/><path d="M10 21v-6h4v6"/>',
};

export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] ?? ""}</svg>`;
}

export function esc(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

const nav = [
  ["home", "grid", "Tổng quan"],
  ["missions", "target", "Nhiệm vụ"],
  ["profiles", "users", "Hồ sơ"],
  ["evidence", "layers", "Dẫn chứng"],
  ["progress", "chart", "Tiến trình"],
];

const logo = `<img class="logo" src="/assets/mark.svg" alt=""><span class="brand-name">Archetype<span> Lab</span><small>Nhật ký quan sát</small></span>`;
const shortDate = day => new Intl.DateTimeFormat("vi-VN", {day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(day+"T12:00Z"));
const fullDate = day => new Intl.DateTimeFormat("vi-VN", {weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(new Date(day+"T12:00Z"));
const firstName = p => p.name.trim().split(/\s+/).slice(-2).map(x => x[0]).join("").toLocaleUpperCase("vi");
const number = value => value.toLocaleString("vi-VN");

export function profileOf(state, id) {
  return state.profiles.find(profile => profile.id === id) ??
    {id: SELF, name: "Bản thân", role: "Hồ sơ cá nhân", color: "purple", note: "", hobbies: "", revision: 0};
}

function avatar(profile, cls = "") {
  return `<span aria-hidden="true" class="avatar tone-${esc(profile.color)} ${cls}">${profile.id === SELF ? icon("user", 22) : esc(firstName(profile))}</span>`;
}

function navLink([key, glyph, label], active) {
  return `<a href="#${key}" class="navlink${active === key ? " selected" : ""}" ${active === key ? 'aria-current="page"' : ""}>${icon(glyph, 19)}<span>${label}</span></a>`;
}

function btn(label, action, glyph = "", extra = "", cls = "button primary") {
  return `<button type="button" class="${cls}" data-action="${action}" ${extra}>${glyph ? icon(glyph, 18) : ""}${label}</button>`;
}

function empty(title, detail, glyph = "book", action = "") {
  return `<div class="empty"><span class="tile tone-purple">${icon(glyph, 22)}</span><div><strong>${title}</strong><p>${detail}</p></div>${action}</div>`;
}

function heading(title, desc = "", action = "") {
  return `<header class="page-heading"><div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ""}</div>${action}</header>`;
}

export function frame(active, state, body) {
  const p = profileOf(state, SELF);
  return `<div class="shell">
    <aside class="sidebar">
      <a class="brand" href="#home" aria-label="Archetype Lab, tổng quan">${logo}</a>
      <nav class="navigation" aria-label="Điều hướng chính">${nav.map(item => navLink(item, active)).join("")}</nav>
      <div class="sidebar-bottom">
        <div class="private-label">${icon("shield", 15)} Không gian riêng tư</div>
        <a class="account" href="#profile/self">${avatar(p)}<span><strong>${esc(p.name)}</strong><small>Hồ sơ của tôi</small></span>${icon("chevron", 16)}</a>
      </div>
    </aside>
    <div class="workspace">
      <header class="topbar"><a href="#home" class="mobile-brand">${logo}</a><span class="date-label">${icon("calendar", 16)} ${fullDate(dayKey())}</span>${active === "editor" ? "" : btn("Ghi sự kiện", "start", "plus", "", "button ink top-create")}</header>
      <main id="main" tabindex="-1" class="page">${body}</main>
    </div>
    <nav class="mobile-nav" aria-label="Điều hướng di động">${nav.map(item => navLink(item, active)).join("")}</nav>
  </div>`;
}

function missionCard(mission, done, compact = false) {
  return `<article class="mission-card ${done ? "mission-done" : ""}">
    <span class="tile tone-${mission.tone}">${icon(mission.icon, 21)}</span>
    <div class="mission-info"><h3>${compact ? mission.short : mission.title}</h3><p>${mission.text}</p></div>
    <div class="mission-end">${done ? `<span class="complete-chip">${icon("check", 15)} Đã xong</span>` :
      `<span class="xp-label">+${mission.xp} XP</span>${btn("Bắt đầu", "start", "", `data-mission="${mission.id}" aria-label="Bắt đầu nhiệm vụ ${mission.short}"`, "button secondary mini")}`}</div>
  </article>`;
}

function weekStrip(stats) {
  const today = dayKey();
  return `<div class="week-strip" aria-label="Hoạt động bảy ngày gần nhất">${Array.from({length:7}, (_, i) => {
    const day = addDays(today, i - 6);
    const date = new Date(day+"T12:00Z");
    const label = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][date.getUTCDay()];
    const done = stats.days.has(day);
    return `<div class="week-day" title="${shortDate(day)}"><span>${label}</span><span class="day-dot ${done ? "is-done" : ""} ${i === 6 ? "is-today" : ""}" aria-label="${shortDate(day)} ${done ? "đã hoàn thành" : "chưa hoàn thành"}">${done ? icon("check", 14) : '<i></i>'}</span></div>`;
  }).join("")}</div>`;
}

function rankCard(stats) {
  const current = levels[stats.rank];
  const next = levels[stats.rank + 1];
  const fill = next ? Math.round(100 * (stats.xp - current.xp) / (next.xp - current.xp)) : 100;
  return `<article class="panel rank-panel"><div class="panel-top"><h3>Cấp bậc</h3><a class="link-icon" href="#progress" aria-label="Xem cấp bậc">${icon("chevron", 17)}</a></div>
    <div class="rank-body"><span class="rank-gem">${icon("gem", 32)}</span><div><span class="rank-level">Cấp ${stats.rank + 1}</span><strong>${current.title}</strong></div></div>
    <div class="progress-track" role="progressbar" aria-label="Tiến độ lên cấp" aria-valuenow="${fill}" aria-valuemin="0" aria-valuemax="100"><span style="width:${fill}%"></span></div>
    <p class="stat-caption"><strong>${number(stats.xp)} XP</strong><span>${next ? `Cấp tiếp theo ở ${number(next.xp)} XP` : "Đã đạt cấp cao nhất"}</span></p>
  </article>`;
}

function streakCard(stats) {
  return `<article class="panel streak-panel"><div class="panel-top"><h3>Chuỗi ngày</h3><span class="flame tone-peach">${icon("flame", 20)}</span></div>
    <div class="streak-number"><strong>${stats.streak}</strong><span>ngày liên tiếp</span></div>${weekStrip(stats)}
    <p class="streak-caption">${stats.days.has(dayKey()) ? "Bạn đã ghi nhận hoạt động hôm nay." : "Hoàn thành một quan sát để tính ngày hôm nay."}</p></article>`;
}

function entryRow(entry, state, showProfile = true) {
  return `<a class="entry-row" href="#entry/${entry.id}"><span class="tile tone-purple">${icon(entry.completedAt ? "book" : "edit", 18)}</span>
    <span><strong>${esc(entry.title)}</strong><small>${showProfile ? `${esc(profileOf(state, entry.profileId).name)} · ` : ""}${shortDate(entry.day)} · ${entry.evidence.length} dẫn chứng</small></span>
    <span class="entry-status">${entry.completedAt ? "Hoàn thành" : "Bản nháp"}</span>${icon("chevron", 16)}</a>`;
}

function sortedEntries(entries) {
  return [...entries].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function dashboard(state) {
  const stats = progress(state.entries);
  const doneCount = Object.values(stats.done).filter(Boolean).length;
  const recent = sortedEntries(state.entries).slice(0, 4);
  return `${heading("Phòng quan sát", "Nhật ký để hiểu cách mình nhìn người và nhìn lại chính mình.")}
    <div class="dashboard-grid">
      <div class="main-column">
        <section class="hero" aria-labelledby="hero-title">
          <div class="hero-art" aria-hidden="true"></div>
          <div class="hero-copy"><span class="hero-label">${icon("scan", 16)} Bắt đầu quan sát</span>
          <h2 id="hero-title">Có gì đáng<br>nhìn lại hôm nay?</h2>
          <p>Ghi lại một tình huống và tự hỏi mình đã hiểu nó như thế nào.</p>
          ${btn("Ghi sự kiện", "start", "plus")}</div>
        </section>
        <section class="mode-grid" aria-label="Chế độ quan sát">
          <a href="#profile/self" class="mode-card self-mode"><span class="tile tone-lime">${icon("user", 22)}</span><div><strong>Bản thân</strong><small>Hồ sơ và phản tư của tôi</small></div>${icon("chevron", 17)}</a>
          <a href="#profiles/others" class="mode-card others-mode"><span class="tile tone-purple">${icon("users", 22)}</span><div><strong>Người khác</strong><small>Hồ sơ người tôi quan sát</small></div>${icon("chevron", 17)}</a>
        </section>
        <section class="section"><div class="section-heading"><h2>Nhiệm vụ hôm nay <span class="count-pill">${doneCount}/3</span></h2><a class="text-link" href="#missions">Xem tất cả</a></div>
          <div class="mission-list">${missions.map(item => missionCard(item, stats.done[item.id], true)).join("")}</div>
        </section>
      </div>
      <aside class="side-column" aria-label="Tiến trình và hoạt động">
        ${rankCard(stats)}${streakCard(stats)}
        <section class="panel recent-panel"><div class="panel-top"><h3>Ghi chép gần đây</h3></div>
          ${recent.length ? recent.map(entry => entryRow(entry, state)).join("") : empty("Chưa có ghi chép", "Sự kiện và bản nháp của bạn sẽ xuất hiện ở đây.")}</section>
      </aside>
    </div>`;
}

export function missionsView(state) {
  const stats = progress(state.entries);
  const drafts = sortedEntries(state.entries.filter(entry => !entry.completedAt));
  return `${heading("Nhiệm vụ", "Chọn một bài tập để thực hành quan sát và tự phản biện.")}
  <div class="dashboard-grid"><div class="main-column">
    <section class="section"><div class="section-heading"><h2>Hôm nay</h2><span class="muted">${Object.values(stats.done).filter(Boolean).length}/3 hoàn thành</span></div>
      <div class="mission-list">${missions.map(item => missionCard(item, stats.done[item.id])).join("")}</div></section>
    <section class="section"><div class="section-heading"><h2>Bản nháp đang làm</h2></div><div class="panel list-panel">${drafts.length ? drafts.map(entry => entryRow(entry, state)).join("") : empty("Chưa có bản nháp", "Bạn có thể lưu và quay lại giữa các bước.")}</div></section>
  </div><aside class="side-column">${rankCard(stats)}${streakCard(stats)}</aside></div>`;
}

export function progressView(state) {
  const stats = progress(state.entries);
  const done = state.entries.filter(entry => entry.completedAt);
  return `${heading("Tiến trình", "Theo dõi thói quen quan sát và tự kiểm tra cách lập luận.")}
    <div class="progress-layout">${rankCard(stats)}${streakCard(stats)}</div>
    <div class="progress-layout progress-details"><section class="panel roomy"><h2>Các cấp bậc</h2><ol class="level-list">${levels.map((level, i) => `<li class="${i === stats.rank ? "current-level" : ""}"><span class="tile tone-purple">${icon(i < stats.rank ? "check" : "gem", 18)}</span><strong>${level.title}${i === stats.rank ? " · Hiện tại" : ""}</strong><span>${number(level.xp)} XP</span></li>`).join("")}</ol></section>
    <section class="panel roomy"><h2>Nhật ký luyện tập</h2><dl class="stat-list"><div><dt>Quan sát hoàn thành</dt><dd>${done.length}</dd></div><div><dt>Tổng ngày có quan sát</dt><dd>${stats.days.size}</dd></div><div><dt>Chuỗi dài nhất</dt><dd>${stats.longest} ngày</dd></div></dl>
    <p class="helper">Mỗi quan sát hoàn thành nhận 30 XP. Một cách giải thích khác và một câu hỏi kiểm chứng có thể thêm 10 XP mỗi mục, một lần trên mỗi quan sát.</p></section></div>`;
}

function profileCard(state, profile) {
  const count = state.entries.filter(entry => entry.profileId === profile.id && entry.completedAt).length;
  return `<a class="panel profile-card" href="#profile/${profile.id}">${avatar(profile, "large")}<div><h3>${esc(profile.name)}</h3><p>${esc(profile.role || (profile.id === SELF ? "Hồ sơ cá nhân" : "Người khác"))}</p><small>${count} quan sát hoàn thành</small></div>${icon("chevron", 18)}</a>`;
}

export function profilesView(state, filter) {
  const people = state.profiles.filter(profile => profile.id !== SELF).sort((a,b) => a.name.localeCompare(b.name, "vi"));
  return `${heading("Hồ sơ", "Xem lại những gì bạn đã quan sát theo từng người.", btn("Tạo hồ sơ", "new-profile", "plus"))}
    <nav class="segmented" aria-label="Lọc hồ sơ">
      <a href="#profiles" ${filter !== "others" ? 'class="on" aria-current="page"' : ""}>Tất cả</a><a href="#profile/self">Bản thân</a><a href="#profiles/others" ${filter === "others" ? 'class="on" aria-current="page"' : ""}>Người khác</a>
    </nav>
    <div class="profile-grid">
      ${filter !== "others" ? profileCard(state, profileOf(state, SELF)) : ""}${people.map(profile => profileCard(state, profile)).join("")}
    </div>
    ${!people.length ? `<div class="panel list-panel inset-top">${empty("Chưa có hồ sơ người khác", "Bạn có thể dùng biệt danh khi thêm một người.", "users", btn("Tạo hồ sơ", "new-profile", "plus", "", "button secondary"))}</div>` : ""}`;
}

export function profileView(state, id) {
  const p = profileOf(state, id);
  const entries = sortedEntries(state.entries.filter(entry => entry.profileId === id));
  const evidenceCount = entries.reduce((sum, entry) => sum + entry.evidence.length, 0);
  const typed = entries.filter(entry => entry.completedAt && entry.system && entry.type);
  return `<a href="#profiles" class="back-link">Hồ sơ</a>
  <div class="profile-hero tone-${esc(p.color)}">
    ${avatar(p, "profile-portrait")}
    <div><span class="profile-kind">${id === SELF ? "Bản thân" : "Người khác"}</span><h1>${esc(p.name)}</h1>${p.role ? `<p>${esc(p.role)}</p>` : ""}</div>
    <div class="profile-actions">${btn("Sửa hồ sơ", "edit-profile", "edit", `data-id="${p.id}"`, "button secondary")}${btn("Ghi sự kiện", "start", "plus", `data-profile="${p.id}"`)}</div>
  </div>
  <div class="dashboard-grid profile-details"><div class="main-column">
    <section><div class="section-heading"><h2>Nhật ký quan sát</h2><a class="text-link" href="#evidence/${p.id}">Xem dẫn chứng</a></div>
    <div class="panel list-panel">${entries.length ? entries.map(entry => entryRow(entry, state, false)).join("") : empty("Chưa có quan sát", "Ghi một sự kiện để bắt đầu xây hồ sơ.")}</div></section>
    <section><div class="section-heading"><h2>Giả thuyết typology</h2></div><div class="panel list-panel">${typed.length ? typed.map(entry => `<a class="entry-row type-row" href="#entry/${entry.id}"><span class="tile tone-lime">${icon("scan", 18)}</span><span><strong>${esc(entry.system)} · ${esc(entry.type)}</strong><small>${esc(entry.title)} · ${shortDate(entry.day)}</small></span><span class="entry-status">${certainty[entry.confidence]}</span>${icon("chevron", 16)}</a>`).join("") : empty("Chưa có giả thuyết theo hệ thống", "Bạn có thể đính kèm một hệ typology khi viết lập luận.", "scan")}</div></section>
  </div><aside class="side-column"><section class="panel roomy"><h3>Thông tin hồ sơ</h3><dl class="stat-list"><div><dt>Quan sát hoàn thành</dt><dd>${entries.filter(entry => entry.completedAt).length}</dd></div><div><dt>Dẫn chứng</dt><dd>${evidenceCount}</dd></div></dl>
    ${p.hobbies ? `<p><strong>Sở thích</strong><br>${esc(p.hobbies)}</p>` : ""}${p.note ? `<p class="multiline">${esc(p.note)}</p>` : ""}</section></aside></div>`;
}

export function evidenceView(state, filters) {
  const profiles = [profileOf(state, SELF), ...state.profiles.filter(item => item.id !== SELF)];
  return `${heading("Dẫn chứng", "Xem lại lời nói, hành động và ngữ cảnh từ các sự kiện đã ghi.", btn("Ghi sự kiện", "start", "plus"))}
    <div class="filter-bar"><label class="search-field">${icon("search", 18)}<input type="search" id="quote-search" placeholder="Tìm đoạn trích hoặc sự kiện" aria-label="Tìm dẫn chứng" value="${esc(filters.search)}"></label>
      <label class="select-filter"><span>Hồ sơ</span><select id="quote-profile"><option value="">Tất cả</option>${profiles.map(p => `<option value="${p.id}" ${filters.profile === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
      <label class="select-filter"><span>Loại</span><select id="quote-type"><option value="">Tất cả</option>${Object.entries(evidenceTypes).map(([key,label]) => `<option value="${key}" ${filters.type === key ? "selected" : ""}>${label}</option>`).join("")}</select></label></div>
      <div id="quote-results">${evidenceResults(state, filters)}</div>`;
}

export function evidenceResults(state, filters) {
  const query = filters.search.trim().toLocaleLowerCase("vi");
  const items = sortedEntries(state.entries).filter(entry => !filters.profile || entry.profileId === filters.profile)
    .flatMap(entry => entry.evidence.filter(item => (!filters.type || item.kind === filters.type) &&
      (!query || `${item.quote} ${entry.title}`.toLocaleLowerCase("vi").includes(query))).map(item => ({entry, item})));
  return items.length ? `<p class="result-count">${items.length} dẫn chứng</p><div class="quote-grid">${items.map(({entry,item}) => `<article class="panel quote-card"><div class="quote-meta"><span class="tag tone-purple">${evidenceTypes[item.kind]}</span><small>${esc(profileOf(state, entry.profileId).name)} · ${shortDate(entry.day)}</small></div><blockquote>${esc(item.quote)}</blockquote><a class="text-link" href="#entry/${entry.id}">Nguồn: ${esc(entry.title)}</a></article>`).join("")}</div>`
    : `<div class="panel list-panel">${empty(filters.profile || filters.search || filters.type ? "Không tìm thấy dẫn chứng" : "Chưa có dẫn chứng", "Dẫn chứng xuất hiện khi bạn chọn đoạn trích từ sự kiện.", "layers")}</div>`;
}

export function entryView(state, entry) {
  const isDone = !!entry.completedAt;
  const linked = entry.evidence.filter(item => entry.linked.includes(item.id));
  return `<a href="#profile/${entry.profileId}" class="back-link">${esc(profileOf(state, entry.profileId).name)}</a>
  ${heading(esc(entry.title), `${shortDate(entry.day)} · ${isDone ? "Hoàn thành" : "Bản nháp"}`, btn(isDone ? "Sửa lập luận" : "Tiếp tục", "resume", "edit", `data-id="${entry.id}"`))}
  <div class="entry-layout"><section class="panel roomy"><h2>Sự kiện gốc</h2><p class="multiline">${esc(entry.raw)}</p></section>
  <section class="panel roomy"><h2>Dẫn chứng ${entry.evidence.length ? `<span class="count-pill">${entry.evidence.length}</span>` : ""}</h2>
    ${entry.evidence.length ? entry.evidence.map(item => `<div class="quote-small"><span class="tag tone-purple">${evidenceTypes[item.kind]}</span><p>${esc(item.quote)}</p></div>`).join("") : '<p class="helper">Bạn chưa tách dẫn chứng từ sự kiện này.</p>'}</section>
  ${isDone ? `<section class="panel roomy analysis-result"><h2>Lập luận & giả thuyết</h2><div class="analysis-values">
  <div><h3>Giả thuyết <span class="tag tone-lime">Độ chắc: ${certainty[entry.confidence]}</span></h3><p>${esc(entry.hypothesis)}</p></div>
  <div><h3>Lập luận</h3><p class="multiline">${esc(entry.reasoning)}</p></div>
  <div><h3>Dẫn chứng liên kết</h3><ul>${linked.map(item => `<li>${esc(item.quote)}</li>`).join("")}</ul></div>
  ${entry.alternate ? `<div><h3>Cách giải thích khác</h3><p>${esc(entry.alternate)}</p></div>` : ""}
  ${entry.test ? `<div><h3>Điều cần kiểm chứng</h3><p>${esc(entry.test)}</p></div>` : ""}
  ${entry.system ? `<div><h3>Góc nhìn typology</h3><p>${esc(entry.system)} · ${esc(entry.type)}</p></div>` : ""}</div></section>` : ""}
  </div><div class="entry-footer">${btn(isDone ? "Xóa sự kiện" : "Xóa bản nháp", "confirm-delete", "trash", `data-id="${entry.id}"`, "button quiet danger")}</div>`;
}

function stepper(step, locked) {
  return `<ol class="stepper" aria-label="Các bước quan sát">${["Sự kiện", "Dẫn chứng", "Lập luận"].map((label,i) => `<li class="${step === i+1 ? "here" : step > i+1 ? "past" : ""}" ${step === i+1 ? 'aria-current="step"' : ""}><button type="button" data-action="step" data-step="${i+1}" ${(i+1 > step || (locked && i < 2)) ? "disabled" : ""}><span>${step > i+1 ? icon("check", 15) : i + 1}</span>${label}</button></li>`).join("")}</ol>`;
}

function control(label, name, value, options = {}) {
  const attrs = `name="${name}" maxlength="${options.max ?? 600}" ${options.required ? "required" : ""} ${options.placeholder ? `placeholder="${esc(options.placeholder)}"` : ""}`;
  return `<label class="field"><span>${label}</span>${options.rows ? `<textarea ${attrs} rows="${options.rows}">${esc(value)}</textarea>` : `<input ${attrs} value="${esc(value)}">`}${options.help ? `<small>${options.help}</small>` : ""}</label>`;
}

export function editorView(state, entry, ui) {
  const person = profileOf(state, entry.profileId);
  const title = ["Ghi lại sự kiện","Tách dẫn chứng","Viết lập luận"][entry.step - 1];
  const mission = missions.find(item => item.id === entry.mission);
  const steps = [firstStep, secondStep, thirdStep];
  return `<div class="editor-wrap">${heading(entry.completedAt ? "Sửa lập luận" : entry.revision ? "Tiếp tục quan sát" : "Quan sát mới",
    entry.completedAt ? esc(entry.title) : mission.short, btn("Đóng", "close-editor", "x", "", "button quiet"))}
    ${stepper(entry.step, entry.completedAt)}
    <form id="editor-form" class="panel editor-panel">
      <div class="editor-header"><h2>${title}</h2>${entry.step > 1 ? `<p class="context-label">${esc(person.name)} · ${esc(entry.title)}</p>` : ""}</div>
      ${steps[entry.step - 1](state, entry, ui)}
      <div id="form-error" class="form-error" role="alert" ${ui.error ? "" : "hidden"}>${esc(ui.error)}</div>
      <div class="editor-actions">${entry.completedAt ? "" : btn("Lưu bản nháp", "save-draft", "", "", "button secondary")}
        <button class="button primary" type="submit">${entry.step < 3 ? "Tiếp tục" : entry.completedAt ? "Lưu chỉnh sửa" : "Hoàn thành quan sát"}</button></div>
    </form></div>`;
}

function firstStep(state, entry) {
  const others = state.profiles.filter(person => person.id !== SELF).sort((a,b) => a.name.localeCompare(b.name,"vi"));
  return `<div class="field"><span>Đối tượng quan sát</span>
  <div class="segmented mode-picker" role="group" aria-label="Đối tượng quan sát">
    ${btn("Bản thân", "mode", "user", `data-mode="self" aria-pressed="${entry.profileId === SELF}"`, entry.profileId === SELF ? "on" : "")}
    ${btn("Người khác", "mode", "users", `data-mode="others" aria-pressed="${entry.profileId !== SELF}"`, entry.profileId !== SELF ? "on" : "")}
  </div></div>
  ${entry.profileId !== SELF ? `<div class="inline-field"><label class="field"><span>Hồ sơ người khác</span><select name="profileId" required><option value="">Chọn một hồ sơ</option>${others.map(person => `<option value="${person.id}" ${person.id === entry.profileId ? "selected" : ""}>${esc(person.name)}</option>`).join("")}</select></label>${btn("Tạo hồ sơ", "new-profile", "plus", "", "button secondary")}</div>` : ""}
  <div class="form-grid">${control("Tiêu đề", "title", entry.title, {max:120, required:true, placeholder:"Ví dụ: Cuộc nói chuyện sau giờ làm"})}
  <label class="field"><span>Ngày quan sát</span><input type="date" name="day" required max="${dayKey()}" value="${esc(entry.day)}"></label></div>
  ${control("Sự kiện gốc", "raw", entry.raw, {rows:7, max:10000, required:true, placeholder:"Việc gì đã xảy ra? Ai nói hoặc làm gì? Nếu nhớ, hãy ghi lại nguyên văn.", help:"Ghi kèm ngữ cảnh đủ để khi đọc lại bạn hiểu chuyện gì đã xảy ra."})}`;
}

function secondStep(_state, entry, ui) {
  const pieces = suggestions(entry.raw).filter(piece => !entry.evidence.some(item => item.quote === piece));
  return `<p class="helper">Chọn một gợi ý hoặc bôi đen một đoạn trong sự kiện. Bạn có thể lấy nhiều dẫn chứng.</p>
  <details class="raw-source" ${pieces.length ? "" : "open"}><summary>Xem sự kiện gốc</summary><p id="raw-source" class="multiline">${esc(entry.raw)}</p>${btn("Dùng đoạn bôi đen", "selection", "quote", "", "button secondary mini")}</details>
  ${pieces.length ? `<div class="candidate-list"><h3>Đoạn trích gợi ý</h3>${pieces.map((piece, i) => `<button type="button" class="candidate" data-action="candidate" data-index="${i}">${icon("quote", 16)}<span>${esc(piece)}</span>${icon("plus", 17)}</button>`).join("")}</div>` : ""}
  <div class="inline-field">
    ${control("Đoạn trích", "quote", ui.quote, {rows:2, max:700, placeholder:"Dán một đoạn nguyên văn từ sự kiện"})}
    <label class="field"><span>Loại dẫn chứng</span><select name="kind">${Object.entries(evidenceTypes).filter(([key]) => key !== "inner" || entry.profileId === SELF).map(([key, label]) => `<option value="${key}" ${key === ui.kind ? "selected" : ""}>${label}</option>`).join("")}</select></label>
  </div>${btn("Thêm dẫn chứng", "add-quote", "plus", "", "button secondary")}
  <div class="saved-quotes"><h3>Dẫn chứng đã chọn <span class="count-pill">${entry.evidence.length}</span></h3>
    ${entry.evidence.map(item => `<div class="quote-small"><span class="tag tone-purple">${evidenceTypes[item.kind]}</span><p>${esc(item.quote)}</p>${btn("", "remove-quote", "x", `data-id="${item.id}" aria-label="Bỏ dẫn chứng ${esc(item.quote)}"`, "icon-button")}</div>`).join("") || '<p class="helper">Chọn ít nhất một dẫn chứng để tiếp tục.</p>'}</div>`;
}

function thirdStep(_state, entry) {
  return `<fieldset class="link-choices"><legend>Dẫn chứng dùng trong lập luận</legend>
    ${entry.evidence.map(item => `<label><input type="checkbox" name="linked" value="${item.id}" ${entry.linked.includes(item.id) ? "checked" : ""}><span><small>${evidenceTypes[item.kind]}</small>${esc(item.quote)}</span></label>`).join("")}</fieldset>
    ${control("Lập luận", "reasoning", entry.reasoning, {rows:4, max:3000, required:true, placeholder:"Chi tiết nào khiến bạn nghĩ vậy? Nó liên quan đến giả thuyết như thế nào?"})}
    ${control("Giả thuyết", "hypothesis", entry.hypothesis, {rows:2, max:600, required:true, placeholder:"Bạn tạm giải thích hành vi hoặc phản ứng này như thế nào?"})}
    <label class="field confidence-field"><span>Độ chắc của giả thuyết</span><select name="confidence">${Object.entries(certainty).map(([key,label]) => `<option value="${key}" ${key === entry.confidence ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <details class="reason-detail" ${entry.alternate || entry.test || entry.mission !== "observe" ? "open" : ""}><summary>Tự phản biện ${entry.mission === "observe" ? '<span class="muted">Tùy chọn</span>' : ""}</summary>
      ${control(`Cách giải thích khác${entry.mission === "rethink" && !entry.completedAt ? " (theo nhiệm vụ)" : ""}`, "alternate", entry.alternate, {rows:2, max:1200, placeholder:"Bối cảnh này còn có thể được giải thích ra sao?"})}
      ${control(`Điều cần kiểm chứng${entry.mission === "verify" && !entry.completedAt ? " (theo nhiệm vụ)" : ""}`, "test", entry.test, {rows:2, max:1200, placeholder:"Nếu quan sát được điều gì, bạn sẽ đổi ý?"})}
    </details>
    <details class="reason-detail" ${entry.system ? "open" : ""}><summary>Góc nhìn typology <span class="muted">Tùy chọn</span></summary>
      <div class="form-grid"><label class="field"><span>Hệ thống</span><select name="system"><option value="">Bỏ qua</option>${systems.map(system => `<option ${entry.system === system ? "selected" : ""}>${system}</option>`).join("")}</select></label>
      ${control("Giả thuyết theo hệ", "type", entry.type, {max:80, placeholder:"Ví dụ: có xu hướng dùng Ti trong tình huống này"})}</div>
      <p class="helper">Giả thuyết sẽ xuất hiện trong hồ sơ cùng với sự kiện làm nguồn.</p>
    </details>`;
}

export function profileDialog(profile) {
  return `<div class="dialog-head"><h2 id="dialog-title">${profile ? "Sửa hồ sơ" : "Tạo hồ sơ người khác"}</h2>${btn("", "close-dialog", "x", 'aria-label="Đóng"', "icon-button")}</div>
  <form id="profile-form" data-id="${profile?.id ?? ""}">
    ${control("Tên hiển thị", "name", profile?.name, {max:60, required:true, placeholder:"Tên hoặc biệt danh"})}
    ${control(profile?.id === SELF ? "Công việc hoặc vai trò" : "Mối quan hệ hoặc vai trò", "role", profile?.role, {max:80, placeholder:"Ví dụ: Bạn học"})}
    ${control("Sở thích (tùy chọn)", "hobbies", profile?.hobbies, {max:160})}
    ${control("Ghi chú (tùy chọn)", "note", profile?.note, {rows:2, max:600})}
    <label class="field"><span>Màu hồ sơ</span><select name="color">${[["purple","Tím"],["peach","Cam đào"],["mint","Xanh bạc hà"],["lime","Xanh chanh"]].map(([key,label]) => `<option value="${key}" ${profile?.color === key ? "selected" : ""}>${label}</option>`).join("")}</select></label>
    <p class="form-error" role="alert" hidden></p><div class="dialog-actions">${btn("Hủy", "close-dialog", "", "", "button secondary")}<button class="button primary">Lưu hồ sơ</button></div>
  </form>`;
}

export function confirmDialog(title, body, action, label, extra = "") {
  return `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${btn("", "close-dialog", "x", 'aria-label="Đóng"', "icon-button")}</div>
    <p>${body}</p><p class="form-error" role="alert" hidden></p><div class="dialog-actions">${btn("Quay lại", "close-dialog", "", "", "button secondary")}${btn(label, action, "", extra, "button ink")}</div>`;
}
