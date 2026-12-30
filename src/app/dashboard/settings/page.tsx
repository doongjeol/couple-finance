import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHouseholdContext, memberLabel } from "@/lib/household";
import { setHouseholdDiscordChannel, setMyDiscordUserId } from "./actions";

export default async function SettingsPage() {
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

  const supabase = await createClient();
  const [{ data: householdRow }, { data: myProfile }] = await Promise.all([
    supabase.from("households").select("discord_channel_id").eq("id", household.householdId).single(),
    supabase.from("profiles").select("discord_user_id").eq("id", household.userId).single(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">설정</h2>
        <p className="mt-1 text-sm text-neutral-500">디스코드에 올리는 공통 비용 메시지를 거래 내역으로 자동 동기화해요.</p>
      </div>

      <section className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-lg">
        <h3 className="font-semibold">1. 메시지 형식</h3>
        <ul className="list-inside list-disc space-y-1 text-sm text-neutral-600 dark:text-neutral-300">
          <li>
            <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">점심 15000 생필품</code> → 지출
            15,000원, 생필품 카테고리, 메모 &quot;점심&quot;
          </li>
          <li>
            <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">스타벅스 4500</code> → 카테고리
            생략 시 자동으로 &quot;기타&quot;
          </li>
          <li>
            <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">+보너스 100000 용돈</code> → 맨
            앞에 <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">+</code>를 붙이면 수입으로 기록
          </li>
          <li>금액은 메시지에서 처음 나오는 숫자를 사용해요. 숫자가 없으면 거래로 등록되지 않아요.</li>
        </ul>
        <p className="text-xs text-neutral-400">
          등록된 디스코드 채널의 새 메시지를 주기적으로 가져와 반영해요 (실시간은 아니에요).
        </p>
      </section>

      <section className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-lg">
        <h3 className="font-semibold">2. 우리 가구 디스코드 채널 연결</h3>
        <p className="text-sm text-neutral-500">
          디스코드 설정 {">"} 고급 {">"} 개발자 모드를 켠 뒤, 채널을 우클릭해 &quot;채널 ID 복사&quot;로 가져와
          붙여넣어주세요. 봇이 해당 채널을 볼 수 있어야 해요.
        </p>
        <form action={setHouseholdDiscordChannel} className="flex gap-2">
          <input
            name="discord_channel_id"
            defaultValue={householdRow?.discord_channel_id ?? ""}
            placeholder="예: 1234567890123456"
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900">
            저장
          </button>
        </form>
      </section>

      <section className="space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800 sm:max-w-lg">
        <h3 className="font-semibold">3. 내 디스코드 계정 연결</h3>
        <p className="text-sm text-neutral-500">
          디스코드에서 내 프로필을 우클릭해 &quot;사용자 ID 복사&quot;로 가져와 붙여넣어주세요. 이 ID로 올린
          메시지가 {memberLabel(household.me)}의 거래로 등록돼요.
        </p>
        <form action={setMyDiscordUserId} className="flex gap-2">
          <input
            name="discord_user_id"
            defaultValue={myProfile?.discord_user_id ?? ""}
            placeholder="예: 1234567890123456"
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900">
            저장
          </button>
        </form>
        {household.partner && (
          <p className="text-xs text-neutral-400">
            {memberLabel(household.partner)}도 각자 로그인해서 본인 디스코드 ID를 연결해야 해요.
          </p>
        )}
      </section>
    </div>
  );
}
