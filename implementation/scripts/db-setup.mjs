// Tạo lại database lendflow: schema chính, phần riêng của prototype, dữ liệu nền.
// Chạy: npm run db:setup
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const dbName = process.env.PGDATABASE ?? "lendflow";

const admin = new pg.Client({ database: "postgres" });
await admin.connect();
await admin.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
await admin.query(`CREATE DATABASE ${dbName}`);
await admin.end();

const db = new pg.Client({ database: dbName });
await db.connect();
await db.query(readFileSync(join(root, "data-models", "lendflow-schema.sql"), "utf8"));
await db.query(readFileSync(join(here, "..", "db", "prototype.sql"), "utf8"));
await db.query(readFileSync(join(root, "data-models", "kpi-queries.sql"), "utf8"));

await db.query(`
  INSERT INTO staff_user (full_name, role) VALUES
    ('Phạm Thu Hà', 'UNDERWRITER'),
    ('Đỗ Quang Huy', 'UNDERWRITER'),
    ('Võ Thanh Tùng', 'OPERATIONS'),
    ('Hoàng Thị Lan', 'RISK_MANAGER'),
    ('Ngô Thị Mai Anh', 'BUSINESS'),
    ('Trần Quốc Bảo', 'SPONSOR');
  INSERT INTO staff_user (full_name, role, referral_code) VALUES ('Lê Minh Khoa', 'SALES', 'KHOA01');
`);
const dmn = readFileSync(join(root, "requirements", "business-rules", "loan-decision.dmn"), "utf8");
await db.query(
  `INSERT INTO ruleset_version (version, status, definition, proposed_by, approved_by, effective_from)
   SELECT 'RS-1.0', 'ACTIVE', $1, id, id, now() FROM staff_user WHERE role = 'RISK_MANAGER'`,
  [dmn],
);
await db.end();
console.log(`Đã tạo database ${dbName}.`);
