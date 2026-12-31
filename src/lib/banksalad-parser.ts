import * as XLSX from "xlsx";
import { MAX_AMOUNT, MAX_MEMO_LENGTH } from "@/lib/constants";

export type ParsedBankSaladRow = {
  type: "income" | "expense";
  amount: number;
  memo: string;
  occurredOn: string;
  sourceMessageId: string;
};

const SHEET_NAME = "가계부 내역";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// BankSalad stores dates/times as Excel serials. xlsx's cellDates option
// converts those through a JS Date and ends up applying a spurious ~9h shift
// for this file (verified against the raw serials and against openpyxl's
// reading in Python), so parse_date_code is used instead — it decodes the
// serial's calendar fields directly with no Date/timezone involved.
function toDateString(cell: unknown): string | null {
  if (typeof cell !== "number") return null;
  const d = XLSX.SSF.parse_date_code(cell);
  if (!d) return null;
  return `${d.y}-${pad(d.m)}-${pad(d.d)}`;
}

function toTimeString(cell: unknown): string {
  if (typeof cell !== "number") return "00:00:00";
  const d = XLSX.SSF.parse_date_code(cell);
  if (!d) return "00:00:00";
  return `${pad(d.H)}:${pad(d.M)}:${pad(d.S)}`;
}

/**
 * Parses the "가계부 내역" sheet of a BankSalad xlsx export into transaction rows.
 * '이체' (transfer between the user's own accounts) rows are dropped since they
 * aren't actual income/spending. Everything else becomes '기타'-category
 * personal spending, with the original BankSalad category kept in the memo.
 */
export function parseBankSaladRows(data: ArrayBuffer | Buffer): ParsedBankSaladRow[] {
  const workbook = XLSX.read(data, { type: "buffer" });
  const sheet = workbook.Sheets[SHEET_NAME];
  if (!sheet) {
    throw new Error(`"${SHEET_NAME}" 시트를 찾을 수 없습니다. 뱅크샐러드 내보내기 파일이 맞는지 확인해주세요.`);
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, range: 1 });
  const result: ParsedBankSaladRow[] = [];

  for (const row of rows) {
    const [dateCell, timeCell, typ, major, minor, content, amountCell] = row as [
      unknown,
      unknown,
      string,
      string,
      string,
      string,
      unknown,
    ];

    if (typ !== "지출" && typ !== "수입") continue;

    const occurredOn = toDateString(dateCell);
    const amount = Math.abs(Number(amountCell));
    if (!occurredOn || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) continue;

    const timeStr = toTimeString(timeCell);
    const label = [major, minor].filter(Boolean).join("/");
    const memo = `[뱅크샐러드] ${label} ${content ?? ""}`.trim().slice(0, MAX_MEMO_LENGTH);

    result.push({
      type: typ === "지출" ? "expense" : "income",
      amount,
      memo,
      occurredOn,
      sourceMessageId: `banksalad:${occurredOn}:${timeStr}:${amount}:${content ?? ""}`,
    });
  }

  return result;
}
