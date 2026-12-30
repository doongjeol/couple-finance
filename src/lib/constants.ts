// Mirrors the household's own "예산 대비 실제" budget sheet, so budgets and
// day-to-day transactions line up category-for-category.
export const BUDGET_CATEGORIES = [
  "점심식비",
  "저녁식비",
  "생필품",
  "용돈",
  "경조사비",
  "예비비",
  "회복비",
  "병원",
  "화목비",
] as const;

// Transactions also allow "기타" as a catch-all for spend that isn't on a budget line.
export const CATEGORIES = [...BUDGET_CATEGORIES, "기타"] as const;

export const CATEGORY_ICONS: Record<string, string> = {
  점심식비: "🍱",
  저녁식비: "🍚",
  생필품: "🧴",
  용돈: "💰",
  경조사비: "🎊",
  예비비: "🧰",
  회복비: "🧘",
  병원: "🏥",
  화목비: "💞",
  기타: "🗂️",
};

export const MAX_AMOUNT = 100_000_000;
export const MAX_NET_WORTH_AMOUNT = 10_000_000_000;
export const MAX_MEMO_LENGTH = 200;
export const MAX_LABEL_LENGTH = 60;
export const INVITE_CODE_PATTERN = /^[a-f0-9]{8}$/i;
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const ASSET_CATEGORIES = [
  "현금성자산",
  "주식/투자",
  "부동산",
  "연금",
  "기타자산",
] as const;

export const LIABILITY_CATEGORIES = [
  "전세자금대출",
  "신용대출",
  "기타부채",
] as const;

export const MAX_ANNUAL_AMOUNT = 10_000_000_000;

export const TAX_TRACKER_DEFAULTS = {
  thresholdRate: 25,
  creditRate: 15,
  checkCashRate: 30,
  basicLimit: 3_000_000,
  marginalTaxRate: 16.5,
  medicalThresholdRate: 3,
  medicalRate: 0,
} as const;

// Discord snowflake IDs are numeric strings, typically 17-19 digits.
export const DISCORD_ID_PATTERN = /^[0-9]{5,25}$/;
