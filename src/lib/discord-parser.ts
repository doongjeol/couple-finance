import { CATEGORIES, MAX_AMOUNT, MAX_MEMO_LENGTH } from "@/lib/constants";

export type ParsedExpense = {
  type: "income" | "expense";
  amount: number;
  category: string;
  memo: string | null;
};

const AMOUNT_PATTERN = /\d[\d,]*\d|\d/;

/**
 * Parses a casual chat message like "점심 15000 생필품" into a transaction.
 * Format: `[+]<내용> <금액> [카테고리]` — amount is the first number found, category
 * is matched against the app's known category list (defaults to "기타" otherwise),
 * and everything else becomes the memo. A leading "+" marks it as income.
 * Returns null when the message doesn't look like an expense entry at all (no number).
 */
export function parseDiscordMessage(rawContent: string): ParsedExpense | null {
  const content = rawContent.trim();
  if (!content) return null;

  const isIncome = content.startsWith("+");
  const withoutSign = isIncome ? content.slice(1).trim() : content;

  const amountMatch = withoutSign.match(AMOUNT_PATTERN);
  if (!amountMatch) return null;

  const amount = Number(amountMatch[0].replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) return null;

  const remainder = (
    withoutSign.slice(0, amountMatch.index) + withoutSign.slice((amountMatch.index ?? 0) + amountMatch[0].length)
  )
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  let category = "기타";
  const memoTokens: string[] = [];
  for (const token of remainder) {
    if ((CATEGORIES as readonly string[]).includes(token)) {
      category = token;
    } else {
      memoTokens.push(token);
    }
  }

  const memo = memoTokens.join(" ").trim().slice(0, MAX_MEMO_LENGTH);

  return {
    type: isIncome ? "income" : "expense",
    amount,
    category,
    memo: memo || null,
  };
}
