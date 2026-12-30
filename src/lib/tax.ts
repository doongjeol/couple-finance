export type TaxTracker = {
  annual_salary: number;
  threshold_rate: number;
  credit_rate: number;
  check_cash_rate: number;
  basic_limit: number;
  marginal_tax_rate: number;
  medical_threshold_rate: number;
  medical_rate: number;
  credit_usage: number;
  check_cash_usage: number;
  medical_usage: number;
};

/**
 * Estimates the Korean 신용카드 등 사용금액 소득공제: usage below the
 * 총급여 x 문턱비율 threshold earns no deduction, and the threshold is consumed by
 * credit card spend first (lower rate) before check/cash-receipt spend (higher rate)
 * counts toward the deductible excess. This mirrors the household's own spreadsheet
 * formulas — it's a reference estimate, not tax advice.
 */
export function computeTaxEstimate(t: TaxTracker) {
  const threshold = t.annual_salary * t.threshold_rate;

  let creditDeductible = 0;
  let checkCashDeductible = 0;

  if (t.credit_usage <= threshold) {
    const remainingThreshold = threshold - t.credit_usage;
    checkCashDeductible = Math.max(0, t.check_cash_usage - remainingThreshold);
  } else {
    creditDeductible = t.credit_usage - threshold;
    checkCashDeductible = t.check_cash_usage;
  }

  const rawDeduction = creditDeductible * t.credit_rate + checkCashDeductible * t.check_cash_rate;
  const cardDeduction = Math.min(rawDeduction, t.basic_limit);
  const cardTaxSaving = cardDeduction * t.marginal_tax_rate;

  const medicalThreshold = t.annual_salary * t.medical_threshold_rate;
  const medicalExcess = Math.max(0, t.medical_usage - medicalThreshold);
  const medicalDeduction = medicalExcess * t.medical_rate;
  const medicalTaxSaving = medicalDeduction * t.marginal_tax_rate;

  const totalUsage = t.credit_usage + t.check_cash_usage;
  const usagePct = threshold > 0 ? Math.min(Math.round((totalUsage / threshold) * 100), 999) : 0;

  return {
    threshold,
    totalUsage,
    usagePct,
    creditDeductible,
    checkCashDeductible,
    cardDeduction,
    cardTaxSaving,
    medicalThreshold,
    medicalExcess,
    medicalDeduction,
    medicalTaxSaving,
    totalTaxSaving: cardTaxSaving + medicalTaxSaving,
  };
}
