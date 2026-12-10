# API SPEC

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

## 1. Cách đọc

Mỗi tích hợp gồm: endpoint, trường dữ liệu chính và nơi trường đó được dùng, ví dụ, lỗi nghiệp vụ. Quy ước chung (xác thực, header, định dạng lỗi, thời gian chờ) nằm ở [Tổng quan tích hợp](integration-overview.md) và không nhắc lại. Kiểu dữ liệu và schema đầy đủ nằm ở [lendflow-integrations.openapi.yaml](lendflow-integrations.openapi.yaml).

Đường dẫn là hợp đồng với lớp adapter (D-06), không phải API thật của nhà cung cấp nào.

## 2. INT-01 eKYC

**Bước:** T-03, T-04. **Ràng buộc:** C-01, C-02, C-08.

| Endpoint | Gọi bởi | Mục đích |
| --- | --- | --- |
| `POST /ekyc/v1/sessions` | LendFlow | Tạo phiên eKYC, trả token cho SDK trên ứng dụng |
| `GET /ekyc/v1/sessions/{sessionId}/result` | LendFlow | Lấy kết quả sau khi SDK báo hoàn tất |

Ứng dụng chỉ nhận `sdkToken`; ảnh và dữ liệu chip đi thẳng từ SDK đến nhà cung cấp, không qua LendFlow. Khi SDK báo hoàn tất, LendFlow gọi `GET .../result` từ server (nguyên tắc 2).

**Kết quả:**

| Trường | Ý nghĩa | Dùng ở |
| --- | --- | --- |
| `status` | `PASSED`, `FAILED`, `PENDING` | `PASSED` thì sang T-05; `FAILED` thì tính một lần không đạt (D-01) |
| `chip.authentic` | Chữ ký số của chip CCCD hợp lệ | Điều kiện của `PASSED` |
| `chip.idNumber`, `fullName`, `dateOfBirth`, `expiryDate` | Thông tin đọc từ chip | Định danh hồ sơ; tuổi cho KO-01; tên cho BR-SG-01 |
| `liveness.passed` | Người thật, không phải ảnh hay video | Điều kiện của `PASSED` |
| `faceMatch.score`, `faceMatch.passed` | Khớp khuôn mặt với ảnh trong chip, ngưỡng do nhà cung cấp đặt | Điều kiện của `PASSED` |
| `failureReasons` | `CHIP_NOT_AUTHENTIC`, `LIVENESS_FAILED`, `FACE_MISMATCH`, `ID_EXPIRED` | Hướng dẫn khách chụp lại |
| `evidenceId` | Mã bằng chứng lưu tại nhà cung cấp | Lưu vào hồ sơ (C-08) |

```json
{
  "sessionId": "eks_7f3a",
  "status": "PASSED",
  "chip": { "authentic": true, "idNumber": "079095001234", "fullName": "NGUYEN VAN AN",
            "dateOfBirth": "1995-03-12", "expiryDate": "2035-03-12" },
  "liveness": { "passed": true },
  "faceMatch": { "score": 0.97, "passed": true },
  "failureReasons": [],
  "evidenceId": "evd_19c2",
  "completedAt": "2026-12-10T09:12:40+07:00"
}
```

| Lỗi | HTTP | Xử lý |
| --- | --- | --- |
| `SESSION_NOT_FOUND` | 404 | Tạo phiên mới |
| `SESSION_EXPIRED` | 410 | Tạo phiên mới; không tính là lần không đạt |
| `RESULT_NOT_READY` | 409 | Gọi lại sau 2 giây, tối đa 5 lần |

## 3. INT-02 CIC

**Bước:** T-07. **Ràng buộc:** C-02. **Quy tắc:** BR-CR-01, BR-CR-05.

| Endpoint | Mục đích |
| --- | --- |
| `POST /cic/v1/reports` | Tra báo cáo tín dụng của khách hàng |

Thông tin định danh đặt trong body, không đặt trên URL, để không lọt vào nhật ký máy chủ. Trước khi gọi, LendFlow kiểm tra hồ sơ đã có báo cáo dưới 7 ngày chưa; có thì dùng lại.

**Yêu cầu:** `applicationId`, `idNumber`, `fullName`, `dateOfBirth`, `consentId`, `consentAt`. Thiếu `consentId` thì LendFlow không được gọi (BR-CR-01).

**Kết quả** (khớp đầu vào bảng D2):

| Trường | Ý nghĩa | Dùng ở |
| --- | --- | --- |
| `hasRecord` | Có bản ghi tín dụng hay không | D2 dòng 3 |
| `worstCurrentDebtGroup` | Nhóm nợ cao nhất hiện tại, 1–5 | D2 dòng 2, 4, 7 |
| `activeLenderCount` | Số tổ chức tín dụng đang có dư nợ | D2 dòng 5 |
| `hadBadDebtLast36Months` | Từng có nợ nhóm 3–5 trong 36 tháng | D2 dòng 6 |
| `totalOutstanding` | Tổng dư nợ tại tổ chức khác, đồng | D4 nghĩa vụ hiện tại |
| `reportId`, `queriedAt` | Mã báo cáo, thời điểm tra | Lưu hồ sơ; tính hạn 7 ngày |

Khách chưa có lịch sử tín dụng là kết quả nghiệp vụ hợp lệ: trả `200` với `hasRecord: false`, không trả `404`.

```json
{
  "reportId": "cic_20261210_88412",
  "queriedAt": "2026-12-10T09:14:05+07:00",
  "hasRecord": true,
  "worstCurrentDebtGroup": 1,
  "activeLenderCount": 1,
  "hadBadDebtLast36Months": false,
  "totalOutstanding": 40000000
}
```

| Lỗi | HTTP | Xử lý |
| --- | --- | --- |
| `IDENTITY_MISMATCH` | 422 | Số CCCD và họ tên không khớp dữ liệu CIC; chuyển thẩm định, RF-07 |
| `CIC_TIMEOUT`, `CIC_UNAVAILABLE` | 504, 503 | Thử lại theo D-07; hết lượt thì RF-07 |
| `QUOTA_EXCEEDED` | 429 | Thử lại; báo CNTT nếu kéo dài |

## 4. INT-03 Chấm điểm

**Bước:** T-08. **Chủ sở hữu:** Quản lý Rủi ro (A-13).

| Endpoint | Mục đích |
| --- | --- |
| `POST /scoring/v1/scores` | Tính điểm tín dụng cho một hồ sơ |

**Yêu cầu:** `applicationId` và nhóm biến `features`: tuổi, thu nhập, số tiền, kỳ hạn, các trường CIC ở mục 3, dư nợ tại Lumen. Không gửi họ tên, số CCCD, số điện thoại (nguyên tắc 4).

**Kết quả:**

| Trường | Ý nghĩa | Dùng ở |
| --- | --- | --- |
| `score` | Điểm 300–850 | D3 |
| `modelVersion` | Phiên bản mô hình | Lưu cùng quyết định (BR-GEN-02) |
| `reasonCodes` | Tối đa 4 yếu tố ảnh hưởng nhiều nhất | Màn hình thẩm định; không gửi khách (BR-GEN-03) |

```json
{ "applicationId": "APP-000123", "score": 740, "modelVersion": "PD-2026.2",
  "reasonCodes": ["LOW_DTI", "LONG_CREDIT_HISTORY"], "scoredAt": "2026-12-10T09:14:07+07:00" }
```

| Lỗi | HTTP | Xử lý |
| --- | --- | --- |
| `MISSING_FEATURE` | 422 | Lỗi dữ liệu của LendFlow; chuyển thẩm định, RF-07, báo CNTT |
| `MODEL_UNAVAILABLE` | 503 | Thử lại theo D-07; hết lượt thì RF-07 |

## 5. INT-04 Xác minh tài khoản

**Bước:** T-13. **Quy tắc:** BR-SG-01, BR-SG-02.

| Endpoint | Mục đích |
| --- | --- |
| `POST /account-verification/v1/inquiries` | Tra tên chủ tài khoản theo mã ngân hàng và số tài khoản |

**Yêu cầu:** `bankCode`, `accountNumber`. **Kết quả:** `accountStatus` (`ACTIVE`, `CLOSED`, `NOT_FOUND`), `accountName`.

Dịch vụ chỉ trả tên; việc so khớp với họ tên trên chip CCCD do LendFlow làm theo BR-SG-01, để quy tắc so khớp nằm trong tay Lumen. Sau đó LendFlow kiểm tra BR-SG-02 trên dữ liệu của chính mình.

```json
{ "bankCode": "970400", "accountNumber": "0123456789", "accountStatus": "ACTIVE", "accountName": "NGUYEN VAN AN" }
```

| Lỗi hoặc kết quả | Xử lý |
| --- | --- |
| `accountStatus` khác `ACTIVE` | Báo khách nhập tài khoản khác (EX-05) |
| Tên không khớp BR-SG-01 | Báo khách nhập tài khoản đứng tên mình (EX-05) |
| `BANK_NOT_SUPPORTED` (422) | Báo khách chọn ngân hàng khác |

## 6. INT-05 Ký điện tử

**Bước:** T-14, T-15. **Ràng buộc:** C-05, C-06. **Quy tắc:** BR-SG-03, BR-SG-04, D-10.

| Endpoint | Mục đích |
| --- | --- |
| `POST /esign/v1/envelopes` | Tạo hợp đồng chờ ký |
| `POST /esign/v1/envelopes/{envelopeId}/otp` | Gửi OTP đến số điện thoại của khách |
| `POST /esign/v1/envelopes/{envelopeId}/sign` | Khách nhập OTP để ký |
| `GET /esign/v1/envelopes/{envelopeId}` | Tra trạng thái và bằng chứng |
| `GET /esign/v1/envelopes/{envelopeId}/document` | Tải hợp đồng đã ký (PDF) |
| Webhook `envelope.signed` | Nhà cung cấp báo hợp đồng đã ký |

**Tạo hợp đồng:** LendFlow gửi file PDF, `documentHash` (SHA-256), `templateVersion` và người ký (`fullName`, `idNumber`, `phone`). Hash giúp chứng minh nội dung khách đã đọc ở T-14 chính là nội dung được ký.

**Ký:** LendFlow gửi `otp`, `disclosureAcknowledgedAt` (thời điểm khách xác nhận đã nhận đủ thông tin, C-06), `deviceId`, `ipAddress`.

**Bằng chứng trả về** (lưu theo BR-SG-04):

```json
{
  "envelopeId": "env_5521",
  "status": "SIGNED",
  "signedAt": "2026-12-10T09:31:10+07:00",
  "templateVersion": "HDTD-TC-2026.1",
  "documentHash": "9f2c...e1",
  "signedDocumentHash": "b71a...04",
  "evidence": { "otpTransactionId": "otp_77d1", "phone": "09xxxx5678", "ipAddress": "203.0.113.10" }
}
```

Q-04 (chữ ký số có chứng thư hay OTP) chưa đóng. Nếu chọn chữ ký số, `evidence` thêm mã chứng thư; các endpoint không đổi.

| Lỗi | HTTP | Xử lý |
| --- | --- | --- |
| `OTP_INVALID` | 422 | Trả `attemptsLeft`; hết lượt thì khách lấy OTP mới (D-10) |
| `OTP_EXPIRED` | 410 | Khách lấy OTP mới |
| `OTP_LIMIT_REACHED` | 423 | Khóa hợp đồng 24 giờ (D-10) |
| `ENVELOPE_EXPIRED` | 410 | Đề nghị đã hết hạn (EX-06) |

## 7. INT-06 Core banking

**Bước:** T-05, T-16, sau T-17. **Quy tắc:** BR-DB-01, BR-DB-03, D-09, D-11.

| Endpoint | Bước | Mục đích |
| --- | --- | --- |
| `POST /core/v1/exposure-inquiries` | T-05 | Lấy dư nợ, kỳ trả, quá hạn tại Lumen |
| `POST /core/v1/loans` | T-16 | Tạo khoản vay ở trạng thái chờ giải ngân |
| `POST /core/v1/loans/{loanId}/activation` | Sau T-17 thành công | Kích hoạt khoản vay, lịch trả nợ tính từ ngày giải ngân |
| `POST /core/v1/loans/{loanId}/cancellation` | Sau T-17 thất bại hẳn | Hủy khoản vay chưa giải ngân |

**Tra dư nợ** trả `outstandingBalance`, `monthlyInstallment`, `maxDaysPastDue`, dùng cho KO-03, KO-04 và D4. Khách mới trả về các giá trị 0.

**Tạo khoản vay:** `Idempotency-Key` là mã hợp đồng, nên gửi lại bao nhiêu lần cũng chỉ có một khoản vay.

| Trường yêu cầu | Nguồn |
| --- | --- |
| `contractId`, `signedAt` | INT-05 |
| `customer.idNumber`, `fullName`, `dateOfBirth`, `phone` | INT-01 |
| `principal`, `termMonths`, `annualRate`, `repaymentMethod: ANNUITY` | Đề nghị đã ký (BR-OF-02) |
| `disbursementAccount.bankCode`, `accountNumber`, `accountName` | INT-04 |
| `decisionId`, `ruleSetVersion` | Quyết định tín dụng (BR-GEN-02) |

Kết quả: `loanId`, `status: PENDING_DISBURSEMENT`, `installmentAmount`.

| Lỗi | HTTP | Xử lý |
| --- | --- | --- |
| `EXPOSURE_LIMIT_EXCEEDED` | 422 | Tổng dư nợ vượt 100 triệu (BR-DB-03); không giải ngân, chuyển Vận hành |
| `CUSTOMER_DATA_CONFLICT` | 422 | Thông tin khách khác hồ sơ khách cũ trên core; chuyển Vận hành |
| `CORE_UNAVAILABLE` | 503 | Thử lại 3 lần cùng khóa; hết lượt thì chuyển Vận hành (EX-07) |

## 8. INT-07 Cổng giải ngân

**Bước:** T-17. **Ràng buộc:** C-07. **Quy tắc:** BR-DB-01, BR-DB-02, BR-DB-04, D-08.

| Endpoint | Mục đích |
| --- | --- |
| `POST /payouts/v1/payouts` | Gửi lệnh chi, trả `202` ngay |
| `GET /payouts/v1/payouts/{payoutId}` | Tra trạng thái lệnh |
| Webhook `payout.completed`, `payout.failed` | Cổng báo kết quả |

**Yêu cầu:** `payoutId` (đồng thời là `Idempotency-Key`), `loanId`, `amount`, `beneficiary` (`bankCode`, `accountNumber`, `accountName`), `narrative` dạng `LUMEN GIAI NGAN <contractId>`. `payoutId` có dạng `<contractId>-<lần>`, lần đầu là `-1`.

**Trạng thái:** `PROCESSING` → `SUCCEEDED` hoặc `FAILED`. Chỉ `SUCCEEDED` và `FAILED` là cuối cùng.

```json
{
  "eventId": "evt_90a1",
  "type": "payout.failed",
  "payoutId": "HD-000123-1",
  "status": "FAILED",
  "failureCode": "BENEFICIARY_BANK_UNAVAILABLE",
  "retryable": true,
  "occurredAt": "2026-12-10T09:33:02+07:00"
}
```

| `failureCode` | Tạm thời | Xử lý |
| --- | --- | --- |
| `BENEFICIARY_BANK_UNAVAILABLE`, `NETWORK_ERROR` | Có | Tạo lệnh mới `-2`, `-3` (D-08) |
| `ACCOUNT_CLOSED`, `ACCOUNT_NOT_FOUND`, `NAME_MISMATCH` | Không | Chuyển Vận hành ngay; Vận hành liên hệ khách lấy tài khoản khác hoặc hủy (EX-08) |
| `INSUFFICIENT_FUNDS` | Không | Tài khoản chi của Lumen thiếu tiền; chuyển Vận hành, báo cả nhóm Ngân quỹ |

Không nhận được webhook sau 15 phút thì LendFlow gọi `GET` để tra. Gửi lệnh mà hết thời gian chờ thì cũng tra bằng `GET` với cùng `payoutId`, không tạo lệnh mới (D-08).
