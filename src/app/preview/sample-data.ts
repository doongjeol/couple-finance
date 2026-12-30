// Hardcoded sample data for the /preview route — no Supabase calls anywhere here.
// Numbers are illustrative only (loosely modeled after a real couple's budget sheet).

export const SAMPLE_ME = { id: "me", displayName: "김다인", isMe: true };
export const SAMPLE_PARTNER = { id: "partner", displayName: "이재훈", isMe: false };
export const SAMPLE_MEMBERS = [SAMPLE_ME, SAMPLE_PARTNER];

export const SAMPLE_FIXED_INCOME = [
  { id: "1", userId: "me", label: "월급", amount: 4_251_706 },
  { id: "2", userId: "me", label: "기타수입", amount: 900_000 },
  { id: "3", userId: "partner", label: "월급", amount: 3_740_000 },
  { id: "4", userId: "partner", label: "기타수입", amount: 600_000 },
];

export const SAMPLE_FIXED_EXPENSE = [
  { id: "5", userId: "me", label: "월세", amount: 165_000 },
  { id: "6", userId: "me", label: "관리비", amount: 50_000 },
  { id: "7", userId: "me", label: "보증금 대출 원리금", amount: 2_236_000 },
  { id: "8", userId: "me", label: "우장산 집 이자", amount: 993_000 },
  { id: "9", userId: "me", label: "건강보험", amount: 258_254 },
  { id: "10", userId: "me", label: "적금", amount: 200_000 },
  { id: "11", userId: "partner", label: "월세", amount: 165_000 },
  { id: "12", userId: "partner", label: "관리비", amount: 50_000 },
  { id: "13", userId: "partner", label: "통신비", amount: 32_700 },
  { id: "14", userId: "partner", label: "건강보험", amount: 149_393 },
  { id: "15", userId: "partner", label: "넷플릭스", amount: 10_000 },
];

export const SAMPLE_BUDGETS: { userId: string; category: string; budget: number; spent: number }[] = [
  { userId: "me", category: "점심식비", budget: 200_000, spent: 124_700 },
  { userId: "me", category: "저녁식비", budget: 150_000, spent: 182_400 },
  { userId: "me", category: "생필품", budget: 50_000, spent: 55_280 },
  { userId: "me", category: "용돈", budget: 300_000, spent: 280_000 },
  { userId: "me", category: "경조사비", budget: 100_000, spent: 0 },
  { userId: "me", category: "예비비", budget: 100_000, spent: 0 },
  { userId: "me", category: "회복비", budget: 100_000, spent: 119_600 },
  { userId: "me", category: "병원", budget: 100_000, spent: 24_000 },
  { userId: "me", category: "화목비", budget: 60_000, spent: 0 },
  { userId: "partner", category: "점심식비", budget: 150_000, spent: 98_000 },
  { userId: "partner", category: "저녁식비", budget: 150_000, spent: 150_000 },
  { userId: "partner", category: "생필품", budget: 30_000, spent: 12_000 },
  { userId: "partner", category: "용돈", budget: 300_000, spent: 260_000 },
  { userId: "partner", category: "경조사비", budget: 100_000, spent: 50_000 },
  { userId: "partner", category: "예비비", budget: 50_000, spent: 0 },
  { userId: "partner", category: "회복비", budget: 50_000, spent: 0 },
  { userId: "partner", category: "병원", budget: 70_000, spent: 0 },
  { userId: "partner", category: "화목비", budget: 60_000, spent: 60_000 },
];

export const SAMPLE_TRANSACTIONS = [
  { id: "t1", userId: "me", type: "expense" as const, category: "점심식비", amount: 15_000, memo: "회사 앞 김밥천국", occurredOn: "2026-12-29" },
  { id: "t2", userId: "partner", type: "expense" as const, category: "저녁식비", amount: 32_000, memo: "삼겹살", occurredOn: "2026-12-29" },
  { id: "t3", userId: "me", type: "expense" as const, category: "생필품", amount: 24_300, memo: "휴지, 세제", occurredOn: "2026-12-28" },
  { id: "t4", userId: "me", type: "expense" as const, category: "병원", amount: 24_000, memo: "내과 진료", occurredOn: "2026-12-27" },
  { id: "t5", userId: "partner", type: "expense" as const, category: "화목비", amount: 60_000, memo: "데이트", occurredOn: "2026-12-26" },
  { id: "t6", userId: "me", type: "income" as const, category: "기타", amount: 100_000, memo: "용돈 환급", occurredOn: "2026-12-25" },
  { id: "t7", userId: "partner", type: "expense" as const, category: "경조사비", amount: 50_000, memo: "동료 결혼식", occurredOn: "2026-12-24" },
  { id: "t8", userId: "me", type: "expense" as const, category: "회복비", amount: 119_600, memo: "한의원 10회권", occurredOn: "2026-12-20" },
];

export const SAMPLE_NET_WORTH = {
  assets: [
    { id: "a1", userId: "me", category: "현금성자산", amount: 5_000_000 },
    { id: "a2", userId: "partner", category: "현금성자산", amount: 3_200_000 },
    { id: "a3", userId: "partner", category: "주식/투자", amount: 4_500_000 },
    { id: "a4", userId: "me", category: "부동산", amount: 300_000_000 },
    { id: "a5", userId: "me", category: "연금", amount: 2_000_000 },
  ],
  liabilities: [{ id: "l1", userId: "me", category: "전세자금대출", amount: 223_600_000 }],
};

export const SAMPLE_TAX = {
  me: {
    annualSalary: 62_000_000,
    thresholdRate: 25,
    creditRate: 15,
    checkCashRate: 30,
    basicLimit: 3_000_000,
    marginalTaxRate: 16.5,
    medicalThresholdRate: 3,
    medicalRate: 15,
    creditUsage: 7_000_000,
    checkCashUsage: 1_200_000,
    medicalUsage: 300_000,
  },
  partner: {
    annualSalary: 53_000_000,
    thresholdRate: 25,
    creditRate: 15,
    checkCashRate: 30,
    basicLimit: 3_000_000,
    marginalTaxRate: 16.5,
    medicalThresholdRate: 3,
    medicalRate: 15,
    creditUsage: 5_200_000,
    checkCashUsage: 600_000,
    medicalUsage: 80_000,
  },
};

export const SAMPLE_GOALS = [
  { id: "g1", userId: "me", name: "비상금", target: 10_000_000, current: 6_500_000, targetDate: "2027-06-30" },
  { id: "g2", userId: "partner", name: "내 집 마련", target: 300_000_000, current: 45_000_000, targetDate: "2032-12-31" },
  { id: "g3", userId: "me", name: "여행자금", target: 5_000_000, current: 1_200_000, targetDate: "2027-08-01" },
];

export const SAMPLE_INVITE_CODE = "a1b2c3d4";
