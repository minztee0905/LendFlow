# SEQUENCE DIAGRAM

**Dự án:** LendFlow

**Doanh nghiệp:** Lumen Finance (giả định)

---

Sơ đồ dùng endpoint trong [API spec](api-spec.md) và chính sách thử lại trong [Tổng quan tích hợp](integration-overview.md). Header xác thực và `X-Request-Id` được lược bỏ cho gọn.

| Mã | Tình huống | Bước, ngoại lệ |
| --- | --- | --- |
| SD-01 | Luồng chính: tự động duyệt đến giải ngân | T-01 đến T-18 |
| SD-02 | eKYC không đạt, khách thử lại | EX-01, D-01 |
| SD-03 | CIC không phản hồi, chuyển thẩm định | EX-03, D-03 |
| SD-04 | Tạo khoản vay trên core lỗi | EX-07, Q-17 |
| SD-05 | Giải ngân lỗi và thử lại | EX-08, D-08, D-11 |

## SD-01 Luồng chính

```mermaid
sequenceDiagram
  autonumber
  actor KH as Khách hàng (ứng dụng)
  participant LF as LendFlow
  participant EK as eKYC
  participant CB as Core banking
  participant CIC as CIC
  participant SC as Chấm điểm
  participant AV as Xác minh TK
  participant ES as Ký điện tử
  participant PG as Cổng giải ngân

  KH->>LF: Khoản vay, thông tin cá nhân, đồng ý xử lý dữ liệu (T-01, T-02)
  LF->>EK: POST /ekyc/v1/sessions
  EK-->>LF: sessionId, sdkToken
  LF-->>KH: sdkToken
  KH->>EK: SDK đọc chip, chụp khuôn mặt (T-03)
  KH->>LF: SDK báo hoàn tất
  LF->>EK: GET /sessions/{id}/result (T-04)
  EK-->>LF: PASSED, dữ liệu chip
  LF->>CB: POST /core/v1/exposure-inquiries
  CB-->>LF: dư nợ, kỳ trả, quá hạn tại Lumen
  LF->>LF: D1 kiểm tra loại trừ, kiểm tra trùng lặp (T-05)
  LF-->>KH: Xin đồng ý tra CIC
  KH->>LF: Đồng ý, xác thực OTP (T-06)
  LF->>CIC: POST /cic/v1/reports kèm consentId (T-07)
  CIC-->>LF: Báo cáo tín dụng
  LF->>SC: POST /scoring/v1/scores (T-08)
  SC-->>LF: score, modelVersion
  LF->>LF: D2 đến D5, lưu quyết định và phiên bản rule (T-09)
  LF-->>KH: Đề nghị: hạn mức, lãi suất, lịch trả nợ (T-11)
  KH->>LF: Chọn số tiền, kỳ hạn, tài khoản nhận tiền (T-12)
  LF->>AV: POST /account-verification/v1/inquiries (T-13)
  AV-->>LF: ACTIVE, tên chủ tài khoản
  LF->>LF: So tên với chip CCCD (BR-SG-01, BR-SG-02)
  LF->>ES: POST /esign/v1/envelopes (PDF, hash)
  ES-->>LF: envelopeId
  LF-->>KH: Hợp đồng để đọc
  KH->>LF: Xác nhận đã nhận đủ thông tin, yêu cầu OTP (T-14)
  LF->>ES: POST /envelopes/{id}/otp
  ES-->>KH: SMS OTP
  KH->>LF: Nhập OTP
  LF->>ES: POST /envelopes/{id}/sign
  ES-->>LF: SIGNED, bằng chứng (T-15)
  LF->>CB: POST /core/v1/loans, Idempotency-Key = contractId (T-16)
  CB-->>LF: loanId, PENDING_DISBURSEMENT
  LF->>PG: POST /payouts/v1/payouts, payoutId = contractId-1 (T-17)
  PG-->>LF: 202 PROCESSING
  PG-)LF: Webhook payout.completed
  LF->>PG: GET /payouts/{payoutId} để đối chiếu
  PG-->>LF: SUCCEEDED
  LF->>CB: POST /loans/{loanId}/activation
  CB-->>LF: ACTIVE, lịch trả nợ
  LF-->>KH: Đã giải ngân (T-18)
```

## SD-02 eKYC không đạt

```mermaid
sequenceDiagram
  actor KH as Khách hàng
  participant LF as LendFlow
  participant EK as eKYC

  loop Tối đa 3 lần không đạt (D-01)
    LF->>EK: POST /ekyc/v1/sessions
    EK-->>LF: sdkToken
    KH->>EK: SDK đọc chip, chụp khuôn mặt
    LF->>EK: GET /sessions/{id}/result
    alt Lỗi kỹ thuật (hết thời gian chờ, 5xx)
      LF->>EK: Thử lại 2 lần
      LF-->>KH: Thử lại sau, không tính là một lần không đạt
    else FAILED
      EK-->>LF: failureReasons
      LF-->>KH: Hướng dẫn theo lý do, ví dụ chụp lại nơi đủ sáng
    else PASSED
      EK-->>LF: Dữ liệu chip
      LF-->>KH: Tiếp tục sang T-05
    end
  end
  LF-->>KH: Lần thứ 3 không đạt: dừng hồ sơ
```

## SD-03 CIC không phản hồi

```mermaid
sequenceDiagram
  participant LF as LendFlow
  participant CIC as CIC
  participant SC as Chấm điểm
  actor TD as Thẩm định viên

  LF->>LF: Có báo cáo CIC dưới 7 ngày? Không
  LF->>CIC: POST /cic/v1/reports
  Note over LF,CIC: Hết 30 giây
  LF->>CIC: Thử lại sau 10 giây
  Note over LF,CIC: Hết 30 giây
  LF->>CIC: Thử lại sau 30 giây
  Note over LF,CIC: Hết 30 giây
  LF->>SC: POST /scoring/v1/scores, không có trường CIC
  SC-->>LF: score
  LF->>LF: D2 = Thiếu, D5 = RF-07 (D-03)
  LF->>TD: Đưa vào hàng đợi, lý do RF-07
  TD->>LF: Chạy lại tra CIC và chấm điểm
  LF->>CIC: POST /cic/v1/reports
  CIC-->>LF: Báo cáo tín dụng
  LF->>LF: Tính lại D2 đến D5, hiển thị cho thẩm định viên
  TD->>LF: Duyệt hoặc từ chối, chọn mã lý do (BR-CR-09)
```

## SD-04 Tạo khoản vay trên core lỗi

```mermaid
sequenceDiagram
  participant LF as LendFlow
  participant CB as Core banking
  actor VH as Vận hành

  LF->>CB: POST /core/v1/loans, Idempotency-Key = HD-000123
  Note over LF,CB: Hết 30 giây, không rõ đã tạo hay chưa
  loop Tối đa 3 lần, cùng Idempotency-Key
    LF->>CB: POST /core/v1/loans, Idempotency-Key = HD-000123
  end
  alt Core đã tạo ở lần đầu
    CB-->>LF: 201, trả lại loanId cũ, không tạo khoản thứ hai
    LF->>LF: Tiếp tục T-17
  else Vẫn lỗi
    LF->>VH: Chuyển xử lý thủ công (EX-07)
    LF->>LF: Hồ sơ ở trạng thái chờ Vận hành, khách thấy "đang giải ngân"
  end
```

## SD-05 Giải ngân lỗi

```mermaid
sequenceDiagram
  actor KH as Khách hàng
  participant LF as LendFlow
  participant PG as Cổng giải ngân
  participant CB as Core banking
  actor VH as Vận hành

  LF->>PG: POST /payouts, payoutId = HD-000123-1
  alt Hết thời gian chờ
    LF->>PG: GET /payouts/HD-000123-1, không tạo lệnh mới (D-08)
  end
  PG-)LF: Webhook payout.failed
  LF->>PG: GET /payouts/HD-000123-1 để đối chiếu
  PG-->>LF: FAILED, failureCode
  alt Lỗi tạm thời, chưa đủ 2 lần gửi lại
    LF->>PG: POST /payouts, payoutId = HD-000123-2
  else Lỗi vĩnh viễn hoặc đã gửi lại 2 lần
    LF->>VH: Chuyển xử lý (EX-08)
    alt Vận hành có tài khoản mới đã xác minh
      VH->>LF: Gửi lại với tài khoản mới đã qua BR-SG-01, BR-SG-02
      LF->>PG: POST /payouts, payoutId = HD-000123-n (lần kế tiếp)
    else Không xử lý được
      VH->>LF: Hủy
      LF->>CB: POST /loans/{loanId}/cancellation (D-11)
      LF-->>KH: Thông báo hủy giải ngân
    end
  end
```
