import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdContext, memberLabel } from "@/lib/household";
import { MAX_ANNUAL_AMOUNT, TAX_TRACKER_DEFAULTS } from "@/lib/constants";
import { computeTaxEstimate, type TaxTracker } from "@/lib/tax";
import { upsertTaxTracker } from "./actions";

export default async function TaxPage() {
  const household = await getHouseholdContext();

  if (!household) {
    return (
      <p className="text-sm text-neutral-500">
        먼저{" "}
        <Link href="/dashboard" className="underline">
          대시보드
        </Link>
        에서 가계부 스페이스를 만들어주세요.
      </p>
    );
  }

  const year = new Date().getFullYear();
  const supabase = await createClient();
  const { data: trackers } = await supabase
    .from("tax_trackers")
    .select(
      "user_id, year, annual_salary, threshold_rate, credit_rate, check_cash_rate, basic_limit, marginal_tax_rate, medical_threshold_rate, medical_rate, credit_usage, check_cash_usage, medical_usage"
    )
    .eq("household_id", household.householdId)
    .eq("year", year);

  const myTracker = (trackers ?? []).find((t) => t.user_id === household.userId) ?? null;
  const partnerTracker = household.partner
    ? (trackers ?? []).find((t) => t.user_id === household.partner!.id) ?? null
    : null;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">절세 관리 ({year}년)</h2>
        <p className="mt-1 text-sm text-neutral-500">
          신용카드 등 사용금액 소득공제를 추적하고 예상 절세액을 계산해요. 아래 비율·한도는 직접 조정할 수 있어요.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400 sm:max-w-lg">
        세법/본인 소득 구간에 따라 실제 공제액은 다를 수 있는 참고용 추정치예요. 정확한 금액은 국세청 연말정산
        간소화 서비스나 세무 전문가를 통해 확인해주세요.
      </div>

      <TaxCard
        title={`${memberLabel(household.me)} (나)`}
        year={year}
        tracker={myTracker}
        editable
      />

      {household.partner && (
        <TaxCard
          title={`${memberLabel(household.partner)} (배우자)`}
          year={year}
          tracker={partnerTracker}
          editable={false}
        />
      )}
    </div>
  );
}

function TaxCard({
  title,
  year,
  tracker,
  editable,
}: {
  title: string;
  year: number;
  tracker: TaxTracker & { year?: number } | null;
  editable: boolean;
}) {
  const d = TAX_TRACKER_DEFAULTS;
  const values = {
    annual_salary: tracker?.annual_salary ?? 0,
    threshold_rate: tracker ? tracker.threshold_rate * 100 : d.thresholdRate,
    credit_rate: tracker ? tracker.credit_rate * 100 : d.creditRate,
    check_cash_rate: tracker ? tracker.check_cash_rate * 100 : d.checkCashRate,
    basic_limit: tracker?.basic_limit ?? d.basicLimit,
    marginal_tax_rate: tracker ? tracker.marginal_tax_rate * 100 : d.marginalTaxRate,
    medical_threshold_rate: tracker ? tracker.medical_threshold_rate * 100 : d.medicalThresholdRate,
    medical_rate: tracker ? tracker.medical_rate * 100 : d.medicalRate,
    credit_usage: tracker?.credit_usage ?? 0,
    check_cash_usage: tracker?.check_cash_usage ?? 0,
    medical_usage: tracker?.medical_usage ?? 0,
  };

  const estimate = computeTaxEstimate({
    annual_salary: values.annual_salary,
    threshold_rate: values.threshold_rate / 100,
    credit_rate: values.credit_rate / 100,
    check_cash_rate: values.check_cash_rate / 100,
    basic_limit: values.basic_limit,
    marginal_tax_rate: values.marginal_tax_rate / 100,
    medical_threshold_rate: values.medical_threshold_rate / 100,
    medical_rate: values.medical_rate / 100,
    credit_usage: values.credit_usage,
    check_cash_usage: values.check_cash_usage,
    medical_usage: values.medical_usage,
  });

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-xl">
      <h3 className="text-lg font-semibold">{title}</h3>

      {!editable && !tracker && (
        <p className="text-sm text-neutral-500">아직 입력한 정보가 없어요.</p>
      )}

      {(editable || tracker) && (
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-neutral-50 p-3 text-sm dark:bg-neutral-900">
          <Stat label="공제 문턱 금액" value={`${Math.round(estimate.threshold).toLocaleString()}원`} />
          <Stat label="올해 카드 사용액" value={`${estimate.totalUsage.toLocaleString()}원 (${estimate.usagePct}%)`} />
          <Stat label="예상 카드 소득공제액" value={`${Math.round(estimate.cardDeduction).toLocaleString()}원`} />
          <Stat
            label="예상 절세액 (카드)"
            value={`${Math.round(estimate.cardTaxSaving).toLocaleString()}원`}
            highlight
          />
          <Stat label="의료비 문턱 초과분" value={`${Math.round(estimate.medicalExcess).toLocaleString()}원`} />
          <Stat
            label="예상 절세액 (의료비)"
            value={`${Math.round(estimate.medicalTaxSaving).toLocaleString()}원`}
            highlight
          />
          <div className="col-span-2 border-t border-neutral-200 pt-2 dark:border-neutral-800">
            <Stat label="총 예상 절세액" value={`${Math.round(estimate.totalTaxSaving).toLocaleString()}원`} highlight big />
          </div>
        </div>
      )}

      {editable && (
        <form action={upsertTaxTracker} className="grid grid-cols-2 gap-3 text-sm">
          <input type="hidden" name="year" value={year} />

          <Field label="연간 총급여">
            <AmountInput name="annual_salary" defaultValue={values.annual_salary} />
          </Field>
          <Field label="공제 문턱 비율 (%)">
            <RateInput name="threshold_rate" defaultValue={values.threshold_rate} />
          </Field>

          <Field label="신용카드 공제율 (%)">
            <RateInput name="credit_rate" defaultValue={values.credit_rate} />
          </Field>
          <Field label="체크/현금영수증 공제율 (%)">
            <RateInput name="check_cash_rate" defaultValue={values.check_cash_rate} />
          </Field>

          <Field label="기본 공제 한도">
            <AmountInput name="basic_limit" defaultValue={values.basic_limit} />
          </Field>
          <Field label="한계세율 (지방세 포함, %)">
            <RateInput name="marginal_tax_rate" defaultValue={values.marginal_tax_rate} />
          </Field>

          <Field label="의료비 공제 문턱 비율 (%)">
            <RateInput name="medical_threshold_rate" defaultValue={values.medical_threshold_rate} />
          </Field>
          <Field label="의료비 공제율 (%)">
            <RateInput name="medical_rate" defaultValue={values.medical_rate} />
          </Field>

          <Field label="올해 신용카드 사용액 (누적)">
            <AmountInput name="credit_usage" defaultValue={values.credit_usage} />
          </Field>
          <Field label="올해 체크/현금영수증 사용액 (누적)">
            <AmountInput name="check_cash_usage" defaultValue={values.check_cash_usage} />
          </Field>

          <Field label="올해 의료비 사용액 (누적)">
            <AmountInput name="medical_usage" defaultValue={values.medical_usage} />
          </Field>

          <button className="col-span-2 mt-1 rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white dark:bg-white dark:text-neutral-900">
            저장
          </button>
        </form>
      )}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1">
      <span className="block text-xs text-neutral-500">{label}</span>
      {children}
    </label>
  );
}

function AmountInput({ name, defaultValue }: { name: string; defaultValue: number }) {
  return (
    <input
      name={name}
      type="number"
      min={0}
      max={MAX_ANNUAL_AMOUNT}
      defaultValue={defaultValue || undefined}
      className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
    />
  );
}

function RateInput({ name, defaultValue }: { name: string; defaultValue: number }) {
  return (
    <input
      name={name}
      type="number"
      min={0}
      max={100}
      step={0.1}
      defaultValue={defaultValue}
      className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
    />
  );
}

function Stat({ label, value, highlight, big }: { label: string; value: string; highlight?: boolean; big?: boolean }) {
  return (
    <div>
      <p className="text-xs text-neutral-500">{label}</p>
      <p
        className={`${big ? "text-lg" : ""} font-semibold ${highlight ? "text-blue-600" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}
