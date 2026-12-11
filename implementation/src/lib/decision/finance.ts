// Phép tính tài chính dùng chung: trả góp đều, dư nợ giảm dần (BR-OF-02).

/** Kỳ trả hằng tháng, làm tròn đến đồng. */
export function monthlyInstallment(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 12;
  if (r === 0) return Math.round(principal / months);
  return Math.round((principal * r) / (1 - Math.pow(1 + r, -months)));
}

/** Giá trị hiện tại của một dòng kỳ trả đều: số tiền vay tối đa trả được bằng kỳ trả đó. */
export function presentValue(installment: number, annualRate: number, months: number): number {
  const r = annualRate / 12;
  if (installment <= 0) return 0;
  if (r === 0) return installment * months;
  return (installment * (1 - Math.pow(1 + r, -months))) / r;
}

/** Tuổi tròn tại một ngày. */
export function ageAt(dateOfBirth: Date, at: Date): number {
  let age = at.getFullYear() - dateOfBirth.getFullYear();
  const beforeBirthday =
    at.getMonth() < dateOfBirth.getMonth() ||
    (at.getMonth() === dateOfBirth.getMonth() && at.getDate() < dateOfBirth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86_400_000);
}
