import { SELF, completionProblem, newEntry, suggestions } from "./model.mjs";
import {
  confirmDialog, dashboard, editorView, entryView, esc, evidenceResults, evidenceView,
  frame, icon, missionsView, profileDialog, profileOf, profilesView, profileView, progressView,
} from "./view.mjs";

const root = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const notices = document.querySelector("#notices");
const state = {profiles: [], entries: []};
const filters = {search: "", profile: "", type: ""};
const ui = {quote: "", kind: "action", error: ""};
let loaded = false;
let route = readRoute();
let entry = null;
let returnTo = "home";
let dirty = false;
let busy = false;

function readRoute() {
  const raw = location.hash.slice(1);
  return /^(home|missions|profiles|progress|evidence|editor|profiles\/others|(?:entry|profile|evidence)\/[a-z0-9-]{1,40})$/.test(raw) ? raw : "home";
}

function replaceRoute(target) {
  history.replaceState(null, "", "#" + target);
}

function navigate(target, ignoreDirty = false, push = true) {
  if (busy) {
    replaceRoute(route);
    return;
  }
  if (entry && dirty && target !== "editor" && !ignoreDirty) {
    replaceRoute(route);
    openDialog(confirmDialog("Rời bản đang nhập?", "Những thay đổi từ lần lưu gần nhất sẽ bị bỏ.", "discard", "Rời trang", `data-target="${esc(target)}"`));
    return;
  }
  if (target === "editor" && !entry) target = "home";
  if (route === target && location.hash === "#" + target) {
    render(true);
    return;
  }
  if (target !== "editor") {
    entry = null;
    dirty = false;
  }
  if (target.startsWith("evidence") && route !== target) {
    Object.assign(filters, {search: "", profile: target.split("/")[1] ?? "", type: ""});
  }
  route = target;
  if (push && location.hash !== "#" + target) history.pushState(null, "", "#" + target);
  else if (location.hash !== "#" + target) replaceRoute(target);
  render(true);
}

function missing() {
  return '<div class="panel roomy"><h1>Không tìm thấy mục này</h1><p><a class="text-link" href="#home">Về tổng quan</a></p></div>';
}

function render(moveFocus = false) {
  if (!loaded) return;
  const [section, id] = route.split("/");
  const pages = {
    home: () => dashboard(state), missions: () => missionsView(state),
    profiles: () => profilesView(state, id), progress: () => progressView(state),
    evidence: () => evidenceView(state, filters),
    profile: () => id === SELF || state.profiles.some(p => p.id === id) ? profileView(state, id) : missing(),
    entry: () => state.entries.some(item => item.id === id) ? entryView(state, state.entries.find(item => item.id === id)) : missing(),
    editor: () => entry ? editorView(state, entry, ui) : dashboard(state),
  };
  root.innerHTML = frame(section === "profile" ? "profiles" : section, state, (pages[section] ?? pages.home)());
  if (moveFocus) {
    window.scrollTo(0, 0);
    document.querySelector("#main")?.focus({preventScroll:true});
  }
}

async function api(path, method = "GET", input) {
  const res = await fetch("/api/" + path, {
    method,
    headers: input ? {"content-type": "application/json"} : {},
    body: input ? JSON.stringify(input) : undefined,
    cache: "no-store",
  });
  const value = await res.json().catch(() => ({}));
  if (!res.ok || res.redirected) throw new Error(value.error || "Không kết nối được với kho nhật ký. Vui lòng thử lại.");
  return value;
}

async function init() {
  root.innerHTML = '<div class="loading" role="status">Đang mở Archetype Lab…</div>';
  try {
    const data = await api("data");
    Object.assign(state, data);
    loaded = true;
    route = readRoute();
    if (route === "editor") {
      route = "home";
      replaceRoute(route);
    }
    filters.profile = route.startsWith("evidence/") ? route.split("/")[1] : "";
    render();
  } catch (error) {
    root.innerHTML = `<div class="loading"><img src="/assets/mark.svg" width="48" height="48" alt=""><h1>Archetype Lab</h1><p>${esc(error.message)}</p><button type="button" class="button primary" data-action="retry">Thử lại</button></div>`;
  }
}

function toast(message) {
  const item = document.createElement("div");
  item.className = "toast";
  item.innerHTML = `${icon("check", 18)}<span>${esc(message)}</span>`;
  notices.append(item);
  setTimeout(() => item.remove(), 4300);
}

function showError(message, inDialog = false) {
  const field = inDialog ? dialog.querySelector(".form-error") : document.querySelector("#form-error");
  if (!inDialog) ui.error = message;
  if (!field) return;
  field.textContent = message;
  field.hidden = !message;
  if (message) field.scrollIntoView({block:"nearest"});
}

function setBusy(value) {
  busy = value;
  const region = dialog.open ? dialog : document.querySelector("#editor-form");
  if (!region) return;
  region.setAttribute("aria-busy", String(value));
  if (value) {
    region.querySelectorAll("input:not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)").forEach(control => {
      control.disabled = true;
      control.dataset.pending = "true";
    });
  } else {
    region.querySelectorAll("[data-pending]").forEach(control => {
      control.disabled = false;
      delete control.dataset.pending;
    });
  }
}

function upsert(key, item) {
  state[key] = [...state[key].filter(value => value.id !== item.id), item];
}

function openDialog(html) {
  dialog.innerHTML = html;
  if (!dialog.open) dialog.showModal();
}

function start(profile, mission, existing) {
  if (entry && dirty) return;
  returnTo = route === "editor" ? "home" : route;
  entry = existing ? structuredClone(existing) : newEntry(profile, mission);
  Object.assign(ui, {quote:"", kind:"action", error:""});
  dirty = false;
  navigate("editor", true);
}

function validation() {
  if (!entry.profileId) return "Hãy chọn hoặc tạo hồ sơ người khác.";
  if (!entry.title.trim() || !entry.day || !entry.raw.trim()) return "Hãy ghi đầy đủ tiêu đề, ngày và sự kiện.";
  if (entry.step === 2 && ui.quote.trim()) return "Hãy thêm đoạn trích đang nhập hoặc xóa nội dung đó trước.";
  return "";
}

async function saveEntry(intent) {
  const finish = intent === "submit" && entry.step === 3;
  const problem = validation() || (finish ? completionProblem(entry, entry) : "");
  if (problem) return showError(problem);
  const nextStep = intent === "submit" ? Math.min(3, entry.step + 1) : entry.step;
  const evidence = entry.evidence.filter(item => entry.raw.includes(item.quote));
  if (nextStep === 3 && !evidence.length) return showError("Hãy thêm ít nhất một dẫn chứng.");
  const isEdit = !!entry.completedAt;
  const previousXp = entry.xp ?? 0;
  showError("");
  setBusy(true);
  let saved;
  try {
    saved = await api("entry/" + entry.id, "PUT", {...entry, evidence, finish, step: nextStep});
  } catch (error) {
    showError(error.message);
  } finally {
    setBusy(false);
  }
  if (!saved) return;
  upsert("entries", saved);
  const removed = evidence.length < entry.evidence.length;
  entry = structuredClone(saved);
  dirty = false;
  if (finish) {
    const gained = saved.xp - previousXp;
    toast(isEdit ? (gained ? `Đã lưu chỉnh sửa · +${gained} XP` : "Đã lưu chỉnh sửa") : `Đã hoàn thành quan sát · +${gained} XP`);
    navigate("entry/" + entry.id, true);
  } else if (intent === "draft") {
    toast(removed ? "Đã lưu bản nháp và bỏ các dẫn chứng không còn khớp." : "Đã lưu bản nháp");
    render();
  } else {
    if (removed) toast("Đã bỏ các dẫn chứng không còn khớp với sự kiện.");
    render(true);
  }
}

function addQuote() {
  const quote = ui.quote.trim();
  if (!quote || !entry.raw.includes(quote)) return showError("Hãy chọn đoạn trích nguyên văn từ sự kiện.");
  if (entry.evidence.some(item => item.quote === quote)) return showError("Đoạn trích này đã được thêm.");
  if (entry.evidence.length >= 20) return showError("Mỗi sự kiện có thể lưu tối đa 20 dẫn chứng.");
  const item = {id: crypto.randomUUID(), quote, kind: ui.kind};
  entry.evidence.push(item);
  entry.linked.push(item.id);
  ui.quote = "";
  ui.error = "";
  dirty = true;
  render();
  document.querySelector('[name="quote"]').focus({preventScroll:true});
}

function setQuote(quote) {
  if (!quote) return showError("Hãy bôi đen một đoạn trong sự kiện gốc.");
  if (quote.length > 700) return showError("Hãy chọn một đoạn tối đa 700 ký tự.");
  ui.quote = quote;
  const field = document.querySelector('[name="quote"]');
  field.value = quote;
  dirty = true;
  showError("");
  field.focus();
}

function refreshEvidence() {
  const results = document.querySelector("#quote-results");
  if (results) results.innerHTML = evidenceResults(state, filters);
}

function handleInput(event) {
  const input = event.target;
  if (input.id === "quote-search") {
    filters.search = input.value;
    refreshEvidence();
  }
  if (input.id === "quote-profile" || input.id === "quote-type") {
    filters[input.id === "quote-profile" ? "profile" : "type"] = input.value;
    refreshEvidence();
  }
  if (!entry || input.form?.id !== "editor-form" || !input.name) return;
  const key = input.name;
  if (key === "linked") {
    entry.linked = [...input.form.querySelectorAll('[name="linked"]:checked')].map(item => item.value);
  } else if (key === "quote" || key === "kind") {
    ui[key] = input.value;
  } else if (Object.hasOwn(entry, key)) {
    entry[key] = input.value;
  }
  if (key !== "kind") dirty = true;
  if (ui.error) showError("");
}

async function saveProfile(form) {
  const existing = form.dataset.id ? profileOf(state, form.dataset.id) : null;
  const id = existing?.id ?? crypto.randomUUID();
  const values = Object.fromEntries(new FormData(form));
  setBusy(true);
  let saved;
  try {
    saved = await api("profile/" + id, "PUT", {...values, revision: existing?.revision ?? 0});
  } catch (error) {
    showError(error.message, true);
  } finally {
    setBusy(false);
  }
  if (!saved) return;
  upsert("profiles", saved);
  dialog.close();
  toast("Đã lưu hồ sơ");
  if (route === "editor" && entry) {
    entry.profileId = id;
    dirty = true;
    render();
    document.querySelector('[name="profileId"]')?.focus();
  } else {
    navigate("profile/" + id);
  }
}

async function deleteEntry(id) {
  const target = state.entries.find(item => item.id === id);
  if (!target) return;
  setBusy(true);
  let deleted = false;
  try {
    await api("entry/" + id, "DELETE", {revision: target.revision});
    deleted = true;
  } catch (error) {
    showError(error.message, true);
  } finally {
    setBusy(false);
  }
  if (!deleted) return;
  state.entries = state.entries.filter(item => item.id !== id);
  dialog.close();
  toast("Đã xóa sự kiện");
  navigate("profile/" + target.profileId, true);
}

const actions = {
  retry: init,
  start: data => start(data.profile ?? SELF, data.mission ?? "observe"),
  resume: data => {
    const item = state.entries.find(item => item.id === data.id);
    if (item) start(item.profileId, item.mission, item);
  },
  "close-editor": () => navigate(returnTo),
  "close-dialog": () => dialog.close(),
  discard: data => {
    dialog.close();
    navigate(data.target, true);
  },
  mode: data => {
    const id = data.mode === "self" ? SELF : entry.profileId === SELF ? "" : entry.profileId;
    if (id === entry.profileId) return;
    entry.profileId = id;
    ui.error = "";
    dirty = true;
    render();
    document.querySelector(`[data-mode="${data.mode}"]`).focus();
  },
  step: data => {
    if (Number(data.step) === entry.step) return;
    if (entry.step === 2 && ui.quote.trim()) return showError("Hãy thêm đoạn trích đang nhập hoặc xóa nội dung đó trước.");
    entry.step = Number(data.step);
    ui.error = "";
    render(true);
  },
  "save-draft": () => saveEntry("draft"),
  candidate: data => {
    const list = suggestions(entry.raw).filter(piece => !entry.evidence.some(item => item.quote === piece));
    setQuote(list[Number(data.index)]);
  },
  selection: () => {
    const selection = window.getSelection();
    const source = document.querySelector("#raw-source");
    setQuote(selection?.anchorNode && source.contains(selection.anchorNode) && source.contains(selection.focusNode) ? selection.toString().trim() : "");
  },
  "add-quote": addQuote,
  "remove-quote": data => {
    entry.evidence = entry.evidence.filter(item => item.id !== data.id);
    entry.linked = entry.linked.filter(id => id !== data.id);
    dirty = true;
    render();
    document.querySelector('[name="quote"]')?.focus({preventScroll:true});
  },
  "new-profile": () => openDialog(profileDialog(null)),
  "edit-profile": data => openDialog(profileDialog(profileOf(state, data.id))),
  "confirm-delete": data => openDialog(confirmDialog("Xóa sự kiện?", "Sự kiện, dẫn chứng, lập luận và XP từ sự kiện này sẽ bị xóa.", "delete", "Xóa sự kiện", `data-id="${data.id}"`)),
  delete: data => deleteEntry(data.id),
};

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (button) {
    if (!busy) actions[button.dataset.action]?.(button.dataset);
    return;
  }
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const target = link.getAttribute("href").slice(1);
  if (target === "main") document.querySelector("#main")?.focus();
  else navigate(target);
});

document.addEventListener("submit", event => {
  if (!["editor-form", "profile-form"].includes(event.target.id)) return;
  event.preventDefault();
  if (busy) return;
  if (event.target.id === "editor-form") saveEntry("submit");
  else saveProfile(event.target);
});
document.addEventListener("input", handleInput);
document.addEventListener("change", event => {
  if (event.target.tagName === "SELECT") handleInput(event);
});
dialog.addEventListener("cancel", event => { if (busy) event.preventDefault(); });
window.addEventListener("hashchange", () => { if (loaded && readRoute() !== route) navigate(readRoute(), false, false); });
window.addEventListener("beforeunload", event => { if (entry && dirty) event.preventDefault(); });

init();
