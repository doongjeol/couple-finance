import { computeTaxEstimate } from "@/lib/tax";
import { SAMPLE_TAX } from "../sample-data";

export default function PreviewTaxPage() {
  const year = new Date().getFullYear();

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

      <TaxCard title="김다인 (나)" data={SAMPLE_TAX.me} />
      <TaxCard title="이재훈 (배우자)" data={SAMPLE_TAX.partner} />
    </div>
  );
}

function TaxCard({ title, data }: { title: string; data: (typeof SAMPLE_TAX)["me"] }) {
  const estimate = computeTaxEstimate({
    annual_salary: data.annualSalary,
    threshold_rate: data.thresholdRate / 100,
    credit_rate: data.creditRate / 100,
    check_cash_rate: data.checkCashRate / 100,
    basic_limit: data.basicLimit,
    marginal_tax_rate: data.marginalTaxRate / 100,
    medical_threshold_rate: data.medicalThresholdRate / 100,
    medical_rate: data.medicalRate / 100,
    credit_usage: data.creditUsage,
    check_cash_usage: data.checkCashUsage,
    medical_usage: data.medicalUsage,
  });

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-xl">
      <h3 className="text-lg font-semibold">{title}</h3>

      <div className="grid grid-cols-2 gap-3 rounded-lg bg-neutral-50 p-3 text-sm dark:bg-neutral-900">
        <Stat label="공제 문턱 금액" value={`${Math.round(estimate.threshold).toLocaleString()}원`} />
        <Stat label="올해 카드 사용액" value={`${estimate.totalUsage.toLocaleString()}원 (${estimate.usagePct}%)`} />
        <Stat label="예상 카드 소득공제액" value={`${Math.round(estimate.cardDeduction).toLocaleString()}원`} />
        <Stat label="예상 절세액 (카드)" value={`${Math.round(estimate.cardTaxSaving).toLocaleString()}원`} highlight />
        <Stat label="의료비 문턱 초과분" value={`${Math.round(estimate.medicalExcess).toLocaleString()}원`} />
        <Stat label="예상 절세액 (의료비)" value={`${Math.round(estimate.medicalTaxSaving).toLocaleString()}원`} highlight />
        <div className="col-span-2 border-t border-neutral-200 pt-2 dark:border-neutral-800">
          <Stat label="총 예상 절세액" value={`${Math.round(estimate.totalTaxSaving).toLocaleString()}원`} highlight big />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <Field label="연간 총급여" value={data.annualSalary.toLocaleString()} />
        <Field label="공제 문턱 비율 (%)" value={String(data.thresholdRate)} />
        <Field label="신용카드 공제율 (%)" value={String(data.creditRate)} />
        <Field label="체크/현금영수증 공제율 (%)" value={String(data.checkCashRate)} />
        <Field label="기본 공제 한도" value={data.basicLimit.toLocaleString()} />
        <Field label="한계세율 (%)" value={String(data.marginalTaxRate)} />
        <Field label="올해 신용카드 사용액" value={data.creditUsage.toLocaleString()} />
        <Field label="올해 체크/현금영수증 사용액" value={data.checkCashUsage.toLocaleString()} />
        <Field label="올해 의료비 사용액" value={data.medicalUsage.toLocaleString()} />
      </div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="space-y-1">
      <span className="block text-xs text-neutral-500">{label}</span>
      <input
        disabled
        defaultValue={value}
        className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
      />
    </label>
  );
}

function Stat({ label, value, highlight, big }: { label: string; value: string; highlight?: boolean; big?: boolean }) {
  return (
    <div>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className={`${big ? "text-lg" : ""} font-semibold ${highlight ? "text-blue-600" : ""}`}>{value}</p>
    </div>
  );
}
