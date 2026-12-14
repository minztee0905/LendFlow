// Chạy thử kịch bản UAT (validation/uat-plan.md) trên prototype qua API, trước khi giao người dùng nghiệp vụ.
// Cần server đang chạy (npm run dev). Mỗi kịch bản tạo lại database lendflow từ đầu.
// Chạy: npm run uat            Chỉ vài kịch bản: ONLY=UAT-08,UAT-11 npm run uat
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = "http://localhost:3000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) => execSync(`psql -d lendflow -Atc "${q.replace(/"/g, '\\"')}"`).toString().trim();
const json = { "content-type": "application/json" };
async function req(path, { body, headers = {}, method } = {}) {
  const init = { method: method ?? (body === undefined ? "GET" : "POST"), headers: { ...json, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) };
  // Ngay sau khi tạo lại database, kết nối cũ của server bị cắt; gọi lại một lần nếu lỗi mạng.
  const r = await fetch(B + path, init).catch(() => sleep(1000).then(() => fetch(B + path, init)));
  const t = await r.text();
  let d; try { d = JSON.parse(t); } catch { d = t; }
  return { ok: r.ok, status: r.status, data: d };
}
const sw = (key, value) => req("/sandbox/switches", { body: value ? { key, value } : { key } });
let n = 0;
class Customer {
  constructor(persona, { amount = 30_000_000, term = 24, dev, income = 15_000_000 } = {}) {
    Object.assign(this, { persona, amount, term, income, dev: dev ?? `uat-${persona}-${++n}-${Date.now() % 1e6}` });
  }
  h() { return { "x-device-id": this.dev }; }
  act(a, body = {}) { return req(`/api/applications/${this.id}/${a}`, { body, headers: this.h() }); }
  async view() { return (await req(`/api/applications/${this.id}`, { headers: this.h() })).data; }
  status() { return sql(`select status from application where id='${this.id}'`); }
  async start() {
    const phone = "09" + String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
    const r = await req("/api/applications", { body: { amount: this.amount, term: this.term, income: this.income, phone }, headers: this.h() });
    this.id = r.data.id;
    await this.act("consents");
    return this;
  }
  async ekyc(outcome = "PASSED") {
    const s = (await this.act("ekyc-start")).data;
    if (!s.sessionId) return s;
    await req(`/sandbox/ekyc/v1/sessions/${s.sessionId}/simulate`, { body: { sdkToken: s.sdkToken, personaId: this.persona, outcome } });
    return (await this.act("ekyc-complete", { sessionId: s.sessionId })).data;
  }
  async consentCic(otp = "123456") {
    await this.act("cic-otp");
    return this.act("cic-consent", { otp });
  }
  async toDecision() {
    await this.start(); await this.ekyc(); await sleep(1500); await this.consentCic(); await this.waitNot(["UNDER_DECISION", "SCREENING", "AWAITING_CIC_CONSENT"]);
    return this;
  }
  async waitNot(list, ms = 20000) {
    const t = Date.now();
    while (Date.now() - t < ms) { const s = this.status(); if (!list.includes(s)) return s; await this.view(); await sleep(500); }
    return this.status();
  }
  async waitFor(target, ms = 25000) {
    const t = Date.now();
    while (Date.now() - t < ms) { const s = this.status(); if (s === target) return s; await this.view(); await sleep(500); }
    return this.status();
  }
  async sign({ amount, term, account = "0123456789", bank = "970400" } = {}) {
    await this.act("offer", { amount: amount ?? this.amount, term: term ?? this.term });
    const acc = await this.act("account", { bankCode: bank, accountNumber: account });
    if (!acc.ok) return acc;
    await this.act("contract");
    await this.act("sign-otp", { disclosureAcknowledged: true });
    return this.act("sign", { otp: "123456" });
  }
}
const staff = (id) => ({ "x-staff-id": String(id) });
const uw = (id, app, action, body) => req(`/api/underwriting/${app}${action ? "/" + action : ""}`, { headers: staff(id), body });
const ops = (app, action, body = {}) => req(`/api/disbursement-exceptions/${app}/${action}`, { headers: staff(3), body });
const templates = (id) => sql(`select string_agg(template_code, ',' order by id) from notification where application_id='${id}'`);

const results = [];
async function run(code, title, fn) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(code)) return;
  // Mỗi kịch bản chạy trên database sạch, để hồ sơ còn mở của kịch bản trước không chặn khách mẫu (BR-EL-02)
  execSync("npm run -s db:setup", { cwd: ROOT, stdio: "ignore" });
  await sw("all");
  try {
    const { pass, note } = await fn();
    results.push({ code, title, pass, note });
  } catch (e) {
    results.push({ code, title, pass: false, note: "Lỗi khi chạy: " + e.message });
  }
  await sw("all");
  const r = results.at(-1);
  console.log(`${r.code} ${r.pass ? "ĐẠT" : "KHÔNG ĐẠT"}  ${r.title}\n         ${r.note}`);
}

await sw("all");

await run("UAT-01", "Luồng chính: tự động duyệt đến giải ngân", async () => {
  const c = await new Customer("an").toDecision();
  const s1 = c.status();
  await c.sign();
  const s2 = await c.waitFor("DISBURSED");
  return { pass: s1 === "OFFERED" && s2 === "DISBURSED", note: `${s1} → ${s2}; thông báo ${templates(c.id)}` };
});
await run("UAT-02", "Bị loại ở kiểm tra loại trừ (KO-01)", async () => {
  const c = await new Customer("lananh").start(); await c.ekyc(); const s = await c.waitNot(["SCREENING"]);
  const v = await c.view();
  return { pass: s === "REJECTED" && !JSON.stringify(v).includes("KO-01"), note: `${s}; khách thấy "${v.label}", không thấy mã rule` };
});
await run("UAT-03", "Tự động từ chối vì nợ xấu (RJ-01)", async () => {
  const c = await new Customer("viet").toDecision();
  return { pass: c.status() === "REJECTED", note: `${c.status()}; thông báo ${templates(c.id)}` };
});
await run("UAT-04", "eKYC không đạt đủ 3 lần thì dừng hồ sơ", async () => {
  const c = await new Customer("an").start();
  await c.ekyc("FACE_MISMATCH"); const s1 = c.status(); await c.ekyc("LIVENESS_FAILED"); await c.ekyc("FACE_MISMATCH");
  return { pass: s1 === "DRAFT" && c.status() === "EKYC_FAILED", note: `sau lần 1: ${s1}, sau lần 3: ${c.status()}` };
});
await run("UAT-05", "eKYC không đạt lần 1, đạt lần 2", async () => {
  const c = await new Customer("an").start();
  await c.ekyc("FACE_MISMATCH"); await c.ekyc("PASSED"); const s = await c.waitNot(["SCREENING", "DRAFT"]);
  return { pass: s === "AWAITING_CIC_CONSENT", note: `${s}; số lần thử ${sql(`select count(*) from ekyc_attempt where application_id='${c.id}'`)}` };
});
await run("UAT-06", "Nhà cung cấp eKYC không phản hồi thì không trừ lượt", async () => {
  await sw("ekyc", "UNAVAILABLE");
  const c = await new Customer("an").start(); const r = await c.ekyc();
  const failed = sql(`select count(*) from ekyc_attempt where application_id='${c.id}' and status='FAILED'`);
  await sw("ekyc"); await c.ekyc(); const s = await c.waitNot(["DRAFT", "SCREENING"]);
  return { pass: failed === "0" && s === "AWAITING_CIC_CONSENT", note: `khách được báo "${r.error ?? JSON.stringify(r)}"; lượt bị trừ ${failed}; khi eKYC phục hồi: ${s}` };
});
await run("UAT-07", "Nhập sai OTP đồng ý tra CIC", async () => {
  const c = await new Customer("an").start(); await c.ekyc(); await sleep(1500);
  const bad = await c.consentCic("000000"); const s = c.status();
  return { pass: !bad.ok && s === "AWAITING_CIC_CONSENT", note: `báo "${bad.data.error}"; hồ sơ vẫn ${s}, chưa tra CIC` };
});
let binh;
await run("UAT-08", "Chuyển thẩm định RF-06, thẩm định viên duyệt trong hạn mức", async () => {
  binh = await new Customer("binh", { amount: 60_000_000 }).toDecision();
  const s1 = binh.status();
  const open = await uw(1, binh.id);
  const r = await uw(1, binh.id, "approve", { amount: 60_000_000, term: 24, reason: "MA-01" });
  return { pass: s1 === "REFERRED" && r.ok && binh.status() === "OFFERED", note: `${s1}, hạn mức ${open.data.limit?.creditLimit / 1e6} triệu → ${binh.status()}` };
});
await run("UAT-09", "Thẩm định viên duyệt vượt hạn mức hoặc vượt số đề nghị bị chặn", async () => {
  const c = await new Customer("binh", { amount: 60_000_000 }).toDecision();
  await uw(1, c.id);
  const over = await uw(1, c.id, "approve", { amount: 100_000_000, term: 24, reason: "MA-01" });
  const more = await uw(1, c.id, "approve", { amount: 70_000_000, term: 24, reason: "MA-01" });
  return { pass: !over.ok && !more.ok && c.status() === "REFERRED", note: `100 triệu: "${over.data.error}"; 70 triệu: "${more.data.error}"` };
});
await run("UAT-10", "Thẩm định viên từ chối có mã lý do", async () => {
  const c = await new Customer("quan").toDecision();
  await uw(1, c.id);
  const noReason = await uw(1, c.id, "reject", { reason: "" });
  const r = await uw(1, c.id, "reject", { reason: "MR-03", note: "UAT" });
  const v = await c.view();
  return { pass: !noReason.ok && r.ok && c.status() === "REJECTED" && !JSON.stringify(v).includes("MR-03"), note: `không chọn mã: "${noReason.data.error}"; sau khi chọn: ${c.status()}, khách thấy "${v.label}"` };
});
await run("UAT-11", "Hồ sơ trùng thiết bị (RF-01) cần người thứ hai phê duyệt", async () => {
  const dev = `uat-dup-${Date.now() % 1e6}`;
  await new Customer("an", { dev }).toDecision();
  const c = await new Customer("mai", { dev }).toDecision();
  await uw(1, c.id);
  await uw(1, c.id, "approve", { amount: 30_000_000, term: 24, reason: "MA-03" });
  const s1 = c.status();
  const self = await uw(1, c.id, "second-approve", { reason: "MA-03" });
  const other = await uw(2, c.id, "second-approve", { reason: "MA-03" });
  return { pass: s1 === "PENDING_SECOND_APPROVAL" && !self.ok && other.ok && c.status() === "OFFERED", note: `sau người 1: ${s1}; người 1 tự phê duyệt: "${self.data.error}"; người 2: ${c.status()}` };
});
await run("UAT-12", "CIC không phản hồi (RF-07), chạy lại khi CIC phục hồi", async () => {
  const c = await new Customer("hoa").toDecision();
  const s1 = c.status();
  await uw(1, c.id);
  const early = await uw(1, c.id, "approve", { amount: 30_000_000, term: 24, reason: "MA-01" });
  await sw("cic", "RECOVERED");
  await uw(1, c.id, "rerun", {});
  const after = c.status();
  const rules = sql(`select string_agg(rule_code, ',' order by rule_code) from decision_rule_hit where decision_id=(select max(id) from credit_decision where application_id='${c.id}' and stage='AUTOMATED')`);
  const ok = after !== "REFERRED" || (await uw(1, c.id, "approve", { amount: 30_000_000, term: 24, reason: "MA-04" })).ok;
  return { pass: s1 === "REFERRED" && !early.ok && ok, note: `${s1}; duyệt khi chưa có CIC: "${early.data.error}"; chạy lại: ${after} (${rules}) → ${c.status()}` };
});
await run("UAT-13", "Khách chọn số tiền thấp hơn và kỳ hạn ngắn hơn", async () => {
  const c = await new Customer("an").toDecision();
  const q = await c.act("quote", { amount: 20_000_000, term: 12 });
  const over = await c.act("offer", { amount: 40_000_000, term: 24 });
  await c.sign({ amount: 20_000_000, term: 12 });
  const k = sql(`select principal||' '||term_months from contract where application_id='${c.id}'`);
  return { pass: q.ok && !over.ok && k === "20000000 12", note: `kỳ trả ${q.data.installment?.toLocaleString("vi-VN")} đ; chọn vượt số duyệt: "${over.data.error}"; hợp đồng ${k}` };
});
await run("UAT-14", "Tên chủ tài khoản không khớp thì không được ký", async () => {
  const c = await new Customer("an").toDecision();
  await c.act("offer", { amount: 30_000_000, term: 24 });
  const bad = await c.act("account", { bankCode: "970400", accountNumber: "0987654321" });
  const k = await c.act("contract");
  return { pass: !bad.ok && !k.ok, note: `báo "${bad.data.error}"; tạo hợp đồng: "${k.data.error}"` };
});
await run("UAT-15", "Ký hợp đồng: OTP sai rồi đúng", async () => {
  const c = await new Customer("an").toDecision();
  await c.act("offer", { amount: 30_000_000, term: 24 }); await c.act("account", { bankCode: "970400", accountNumber: "0123456789" }); await c.act("contract");
  const noAck = await c.act("sign-otp", { disclosureAcknowledged: false });
  await c.act("sign-otp", { disclosureAcknowledged: true });
  const bad = await c.act("sign", { otp: "000000" }); const good = await c.act("sign", { otp: "123456" });
  return { pass: !noAck.ok && !bad.ok && good.ok && c.status() !== "OFFERED", note: `chưa xác nhận đọc: "${noAck.data.error}"; OTP sai: "${bad.data.error}"; OTP đúng: ${c.status()}` };
});
await run("UAT-16", "Đề nghị hết hạn sau 7 ngày", async () => {
  const c = await new Customer("an").toDecision();
  await req("/sandbox/time", { body: { applicationId: c.id } });
  await c.view();
  const s = await c.waitFor("EXPIRED", 5000);
  return { pass: s === "EXPIRED", note: `${s}` };
});
await run("UAT-17", "Lệnh chi lỗi tạm thời, hệ thống tự gửi lại", async () => {
  const c = await new Customer("an").toDecision();
  await sw("payout", "BENEFICIARY_BANK_UNAVAILABLE");
  await c.sign();
  const t = Date.now();
  while (Date.now() - t < 10000 && sql(`select count(*) from payout p join contract k on k.id=p.contract_id where k.application_id='${c.id}'`) === "0") await sleep(200);
  await sleep(300); await sw("payout");
  const s = await c.waitFor("DISBURSED", 30000);
  const p = sql(`select string_agg(p.attempt_no||':'||p.status, ',' order by p.attempt_no) from payout p join contract k on k.id=p.contract_id where k.application_id='${c.id}'`);
  return { pass: s === "DISBURSED", note: `${s}; lệnh ${p}` };
});
await run("UAT-18", "Lệnh chi lỗi vĩnh viễn, Vận hành gửi tới tài khoản mới", async () => {
  const c = await new Customer("an").toDecision();
  await sw("payout", "ACCOUNT_CLOSED"); await c.sign();
  const s1 = await c.waitFor("DISBURSEMENT_EXCEPTION"); await sw("payout");
  const list = (await req("/api/disbursement-exceptions", { headers: staff(3) })).data.map((x) => x.id);
  const wrong = await ops(c.id, "resend", { bankCode: "970401", accountNumber: "0987654321" });
  const r = await ops(c.id, "resend", { bankCode: "970401", accountNumber: "0123456789" });
  const s2 = await c.waitFor("DISBURSED");
  return { pass: s1 === "DISBURSEMENT_EXCEPTION" && list.includes(c.id) && !wrong.ok && r.ok && s2 === "DISBURSED", note: `${s1}, có trên SCR-12; tài khoản người khác: "${wrong.data.error}"; tài khoản đúng: ${s2}` };
});
await run("UAT-19", "Tạo khoản vay trên core lỗi, Vận hành thử lại cùng khóa", async () => {
  const c = await new Customer("an").toDecision();
  await sw("core-loan", "UNAVAILABLE"); await c.sign();
  const s1 = await c.waitFor("DISBURSEMENT_EXCEPTION"); await sw("core-loan");
  await ops(c.id, "retry-loan");
  const s2 = await c.waitFor("DISBURSED");
  const loans = sql(`select count(*) from sandbox.core_loan where idempotency_key=(select id from contract where application_id='${c.id}')`);
  return { pass: s1 === "DISBURSEMENT_EXCEPTION" && s2 === "DISBURSED" && loans === "1", note: `${s1} → ${s2}; số khoản vay trên core ${loans}` };
});
await run("UAT-20", "Vận hành hủy khoản vay không giải ngân được", async () => {
  const c = await new Customer("an").toDecision();
  await sw("payout", "ACCOUNT_CLOSED"); await c.sign();
  await c.waitFor("DISBURSEMENT_EXCEPTION"); await sw("payout");
  await ops(c.id, "cancel");
  const loan = sql(`select l.status from loan l join contract k on k.id=l.contract_id where k.application_id='${c.id}'`);
  return { pass: c.status() === "CANCELLED" && loan === "CANCELLED" && templates(c.id).includes("TB-10"), note: `hồ sơ ${c.status()}, khoản vay ${loan}; thông báo ${templates(c.id)}` };
});
await run("UAT-21", "Cổng giải ngân gửi webhook trùng", async () => {
  const c = await new Customer("an").toDecision();
  await sw("payout-webhook", "DUPLICATE"); await c.sign();
  const s = await c.waitFor("DISBURSED"); await sleep(1500);
  const ok = sql(`select count(*) from payout p join contract k on k.id=p.contract_id where k.application_id='${c.id}' and p.status='SUCCEEDED'`);
  const tb07 = sql(`select count(*) from notification where application_id='${c.id}' and template_code='TB-07'`);
  return { pass: s === "DISBURSED" && ok === "1" && tb07 === "1", note: `${s}; lệnh thành công ${ok}, thông báo TB-07 gửi ${tb07} lần` };
});
await run("UAT-23", "Phân quyền web nội bộ", async () => {
  const a = await req("/api/kpi", { headers: staff(1) });
  const b = await req("/api/underwriting", { headers: staff(6) });
  const c = await req("/api/disbursement-exceptions", { headers: staff(1) });
  const d = await req("/api/kpi", { headers: staff(6) });
  return { pass: !a.ok && !b.ok && !c.ok && d.ok, note: `thẩm định viên xem dashboard: "${a.data.error}"; Sponsor xem hàng đợi: "${b.data.error}"; Sponsor xem dashboard: được` };
});

await run("UAT-22", "Sponsor xem dashboard KPI và lọc theo kênh", async () => {
  execSync("npm run -s db:history", { cwd: ROOT, stdio: "ignore" });
  const all = (await req("/api/kpi", { headers: staff(6) })).data;
  const q = `?from=${all.range.from}&to=${all.range.to}`;
  const sales = (await req(`/api/kpi${q}&channel=SALES`, { headers: staff(6) })).data;
  const conv = (d) => d.summary.find((x) => x.code === "KPI-04");
  const steps = all.funnel.map((f) => f.applications);
  const funnelOk = steps.every((v, i) => i === 0 || v <= steps[i - 1]);
  return {
    pass: all.summary.length === 12 && funnelOk && conv(sales).sample < conv(all).sample && !!all.refreshedAt,
    note: `${all.range.from} đến ${all.range.to}; KPI-04 tất cả ${(conv(all).value * 100).toFixed(1)}% (n = ${conv(all).sample}), kênh bán hàng ${(conv(sales).value * 100).toFixed(1)}% (n = ${conv(sales).sample}); cập nhật lúc ${all.refreshedAt}`,
  };
});

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} kịch bản đạt`);
process.exit(passed === results.length ? 0 : 1);
