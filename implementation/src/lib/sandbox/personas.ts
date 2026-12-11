// Khách hàng mẫu cho các hệ thống giả lập. Mỗi người ứng với một ca kiểm thử của decision table,
// với số tiền và thu nhập theo mặc định của mục 12 (thu nhập 15 triệu, vay 30 triệu trong 24 tháng).

export interface Persona {
  id: string;
  scenario: string; // điều sẽ xảy ra với hồ sơ
  testCase: string;
  chip: { idNumber: string; fullName: string; dateOfBirth: string; expiryDate: string };
  lumen: { outstandingBalance: number; monthlyInstallment: number; maxDaysPastDue: number };
  cic:
    | { kind: "RECORD"; worstCurrentDebtGroup: number; activeLenderCount: number; hadBadDebtLast36Months: boolean; totalOutstanding: number }
    | { kind: "NO_RECORD" }
    | { kind: "TIMEOUT" };
  score: number;
  account: { bankCode: string; accountNumber: string };
}

const M = 1_000_000;
const normal = (totalOutstanding = 40 * M) =>
  ({ kind: "RECORD", worstCurrentDebtGroup: 1, activeLenderCount: 1, hadBadDebtLast36Months: false, totalOutstanding }) as const;
const noLumen = { outstandingBalance: 0, monthlyInstallment: 0, maxDaysPastDue: 0 };

export const PERSONAS: Persona[] = [
  {
    id: "an", testCase: "TC-01", scenario: "Hồ sơ tốt, tự động duyệt",
    chip: { idNumber: "079095001234", fullName: "NGUYEN VAN AN", dateOfBirth: "1995-03-12", expiryDate: "2035-03-12" },
    lumen: noLumen, cic: normal(), score: 740, account: { bankCode: "970400", accountNumber: "0123456789" },
  },
  {
    id: "binh", testCase: "TC-05", scenario: "Điểm 680 (nhóm B); vay trên 50 triệu thì chuyển thẩm định",
    chip: { idNumber: "079088004321", fullName: "TRAN VAN BINH", dateOfBirth: "1988-07-20", expiryDate: "2028-07-20" },
    lumen: noLumen, cic: normal(), score: 680, account: { bankCode: "970401", accountNumber: "0987654321" },
  },
  {
    id: "mai", testCase: "TC-06", scenario: "Chưa có lịch sử tín dụng, chuyển thẩm định",
    chip: { idNumber: "001199002468", fullName: "LE THI MAI", dateOfBirth: "1999-11-02", expiryDate: "2039-11-02" },
    lumen: noLumen, cic: { kind: "NO_RECORD" }, score: 700, account: { bankCode: "970400", accountNumber: "0246813579" },
  },
  {
    id: "quan", testCase: "TC-14", scenario: "Nợ cần chú ý (CIC nhóm 2), chuyển thẩm định",
    chip: { idNumber: "036092007531", fullName: "PHAN MINH QUAN", dateOfBirth: "1992-04-18", expiryDate: "2032-04-18" },
    lumen: noLumen, cic: { ...normal(), worstCurrentDebtGroup: 2 }, score: 735, account: { bankCode: "970402", accountNumber: "0753197531" },
  },
  {
    id: "thao", testCase: "TC-15", scenario: "Điểm 630 (nhóm C), chuyển thẩm định",
    chip: { idNumber: "048097003690", fullName: "DO THI THAO", dateOfBirth: "1997-09-09", expiryDate: "2037-09-09" },
    lumen: noLumen, cic: normal(), score: 630, account: { bankCode: "970401", accountNumber: "0369036903" },
  },
  {
    id: "hoa", testCase: "TC-12", scenario: "CIC không phản hồi, chuyển thẩm định (RF-07)",
    chip: { idNumber: "075096008642", fullName: "DINH THI HOA", dateOfBirth: "1996-01-25", expiryDate: "2036-01-25" },
    lumen: noLumen, cic: { kind: "TIMEOUT" }, score: 720, account: { bankCode: "970400", accountNumber: "0864208642" },
  },
  {
    id: "viet", testCase: "TC-04", scenario: "Nợ xấu (CIC nhóm 3), tự động từ chối",
    chip: { idNumber: "052090009753", fullName: "HO QUOC VIET", dateOfBirth: "1990-05-30", expiryDate: "2030-05-30" },
    lumen: noLumen, cic: { ...normal(), worstCurrentDebtGroup: 3 }, score: 610, account: { bankCode: "970402", accountNumber: "0975397539" },
  },
  {
    id: "huy", testCase: "TC-07", scenario: "Điểm 520, tự động từ chối",
    chip: { idNumber: "040093001357", fullName: "NGO DUC HUY", dateOfBirth: "1993-12-14", expiryDate: "2033-12-14" },
    lumen: noLumen, cic: normal(), score: 520, account: { bankCode: "970401", accountNumber: "0135713571" },
  },
  {
    id: "lananh", testCase: "TC-02", scenario: "19 tuổi, bị loại ở kiểm tra loại trừ (KO-01)",
    chip: { idNumber: "079207005555", fullName: "VU THI LAN ANH", dateOfBirth: "2007-06-01", expiryDate: "2032-06-01" },
    lumen: noLumen, cic: { kind: "NO_RECORD" }, score: 650, account: { bankCode: "970400", accountNumber: "0555505555" },
  },
  {
    id: "tam", testCase: "KO-03", scenario: "Đang quá hạn tại Lumen, bị loại ở kiểm tra loại trừ",
    chip: { idNumber: "089085006666", fullName: "PHAN MINH TAM", dateOfBirth: "1985-08-08", expiryDate: "2030-08-08" },
    lumen: { outstandingBalance: 20 * M, monthlyInstallment: 1_200_000, maxDaysPastDue: 15 },
    cic: normal(), score: 700, account: { bankCode: "970402", accountNumber: "0666606666" },
  },
];

export const BANKS: { code: string; name: string }[] = [
  { code: "970400", name: "Ngân hàng A" },
  { code: "970401", name: "Ngân hàng B" },
  { code: "970402", name: "Ngân hàng C" },
];

/** Tài khoản đặc biệt để thử lỗi ở SCR-07. */
export const SPECIAL_ACCOUNTS: Record<string, { accountStatus: "ACTIVE" | "CLOSED"; accountName: string }> = {
  "1111111111": { accountStatus: "ACTIVE", accountName: "TRAN THI KHAC" },
  "9999999999": { accountStatus: "CLOSED", accountName: "NGUYEN VAN AN" },
};

export const personaById = (id: string) => PERSONAS.find((p) => p.id === id);
export const personaByIdNumber = (idNumber: string) => PERSONAS.find((p) => p.chip.idNumber === idNumber);
