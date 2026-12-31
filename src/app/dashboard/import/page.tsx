"use client";

import { useRef, useState } from "react";
import { importBankSalad } from "./actions";

export default function ImportPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ imported: number; total: number } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const outcome = await importBankSalad(new FormData(e.currentTarget));
      setResult(outcome);
      formRef.current?.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "가져오기에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">뱅크샐러드 가져오기</h2>
        <p className="mt-1 text-sm text-neutral-500">
          뱅크샐러드 앱에서 내보낸 xlsx 파일을 올리면 개인 지출/수입을 거래 내역에 추가해요.
          계좌 간 이체는 자동으로 제외되고, 카테고리는 전부 &ldquo;기타&rdquo;로 들어가며 메모에 원래
          분류가 남아요. 같은 파일을 다시 올려도 중복으로 쌓이지 않아요.
        </p>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="max-w-sm space-y-3">
        <input
          type="file"
          name="file"
          accept=".xlsx"
          required
          className="w-full rounded-lg border border-neutral-300 px-4 py-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />

        {error && <p className="text-sm text-red-500">{error}</p>}
        {result && (
          <p className="text-sm text-green-600 dark:text-green-500">
            {result.total}건 중 {result.imported}건을 새로 가져왔어요.
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {loading ? "가져오는 중..." : "가져오기"}
        </button>
      </form>
    </div>
  );
}
