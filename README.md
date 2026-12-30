# 우리집 가계부 (파일럿)

남편과 함께 쓰는 가계부 웹앱. Next.js + Supabase + Vercel 무료 플랜으로 구성했습니다.

- 로그인: 이메일/비밀번호 + 구글 OAuth (Supabase Auth)
- 데이터: 거래 내역(수입/지출) — 초대 코드로 둘이 같은 "스페이스"에 참여해서 공유
- 예산: 사람별 고정 수입/지출 설정 + 카테고리별(점심식비·저녁식비·생필품·용돈·경조사비·예비비·회복비·병원·화목비) 월 예산 대비 실제 지출 비교, 초과 시 경고
- 순자산: 자산/부채 수동 입력으로 순자산 추적
- 절세 관리: 신용카드 등 사용금액 소득공제 추적(문턱값·공제율·한도·한계세율 직접 조정) + 예상 절세액 계산, 의료비 공제 포함
- 목표 저축: 비상금/내 집 마련 등 목표금액 대비 달성률(progress bar) 추적
- 디스코드 연동: 공용 비용을 올리는 디스코드 채널의 메시지("점심 15000 생필품")를 주기적으로(하루 1회) 자동으로 거래 내역에 반영
- 레이아웃: 데스크톱은 사이드바, 모바일은 하단 탭 네비게이션(홈/거래내역/예산/더보기)으로 반응형 대응. 순자산·절세·목표저축·설정은 "더보기" 허브에서 진입

## 1. Supabase 프로젝트 만들기

1. https://supabase.com 에서 무료 계정으로 새 프로젝트를 생성합니다.
2. 프로젝트의 **SQL Editor**에서 `supabase/schema.sql` 파일 내용을 그대로 붙여넣고 실행합니다. (테이블, RLS 정책, 초대 코드 join 함수까지 한 번에 생성됩니다.)
3. **Authentication > URL Configuration**에서 Site URL과 Redirect URLs에 다음을 추가합니다.
   - 로컬 개발: `http://localhost:3000/auth/callback`
   - 배포 후: `https://<your-vercel-domain>/auth/callback`
4. 구글 로그인을 쓰려면 **Authentication > Providers > Google**에서 활성화하고, Google Cloud Console에서 발급한 Client ID/Secret을 등록합니다.
5. **Project Settings > API**에서 `Project URL`과 `anon public` 키를 복사해둡니다. (이 anon 키는 공개되어도 되는 키입니다 — 실제 접근 제어는 전부 DB의 RLS 정책이 담당합니다. **절대 `service_role` 키는 복사/사용하지 마세요.**)
6. **Authentication > Policies**에서 비밀번호 최소 길이를 8자 이상으로 올려주세요. (이 앱의 가입 폼도 8자 이상을 요구하지만, DB 설정도 맞춰야 우회를 막을 수 있습니다.)
7. 가능하면 **Authentication > Rate Limits / Attack Protection**에서 봇 가입 방지(캡차) 옵션도 켜두는 걸 추천합니다.

## 2. 로컬 환경 변수

`.env.local.example`을 복사해 `.env.local`을 만들고 위에서 복사한 값을 채웁니다.

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

디스코드 연동을 쓰지 않는다면 나머지 환경 변수(`SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_BOT_TOKEN`, `CRON_SECRET`)는 비워둬도 됩니다 — 아래 "5. 디스코드 연동" 섹션 참고.

## 3. 로컬 실행

```bash
npm install
npm run dev
```

http://localhost:3000 접속 → 회원가입 → 로그인 후 대시보드에서 "새 스페이스 만들기"를 누르면 초대 코드가 생성됩니다. 남편 계정으로 가입한 뒤 그 코드를 입력하면 같은 가계부를 공유합니다.

## 4. 무료 배포 (Vercel)

1. 이 레포를 GitHub에 올립니다.
2. https://vercel.com 에서 무료 계정으로 로그인 후 "Add New Project"로 해당 GitHub 레포를 가져옵니다.
3. 배포 설정 화면에서 Environment Variables에 `.env.local`과 동일한 값을 추가합니다.
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy를 누르면 끝입니다. 이후 Supabase Auth URL Configuration에 배포된 도메인의 `/auth/callback`을 꼭 추가해주세요.

Vercel/Supabase 모두 무료 티어로 개인/파일럿 용도에는 충분합니다.

## 5. 디스코드 연동 (선택)

디스코드에 올리는 공용 비용 메시지를 자동으로 거래 내역에 반영하고 싶다면 설정하세요. 안 쓰면 이 섹션은 건너뛰어도 됩니다.

1. [Discord Developer Portal](https://discord.com/developers/applications)에서 **New Application**으로 앱을 만들고, **Bot** 탭에서 봇을 추가합니다.
2. **Bot** 탭에서 **MESSAGE CONTENT INTENT**를 켭니다 (서버 100개 미만 봇은 승인 없이 토글만으로 가능합니다). **Reset Token**으로 봇 토큰을 발급받아 복사해둡니다 — 이게 `DISCORD_BOT_TOKEN`입니다.
3. **OAuth2 > URL Generator**에서 scope는 `bot`, 권한은 **View Channel**, **Read Message History**만 체크해서 생성된 링크로 봇을 본인 디스코드 서버에 초대합니다.
4. 디스코드 **설정 > 고급 > 개발자 모드**를 켠 뒤:
   - 공용 비용을 올릴 채널을 우클릭 → **채널 ID 복사** (앱의 설정 페이지에서 "우리 가구 디스코드 채널"에 입력)
   - 본인 프로필을 우클릭 → **사용자 ID 복사** (앱의 설정 페이지에서 "내 디스코드 계정"에 입력, 배우자도 각자 로그인해서 본인 걸 입력)
5. Vercel 프로젝트 Environment Variables에 다음을 추가합니다.
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase **Project Settings > API**의 `service_role` 키 (이번에만 사용, 아래 보안 섹션 참고)
   - `DISCORD_BOT_TOKEN` — 2번에서 발급받은 토큰
   - `CRON_SECRET` — 아무 랜덤 문자열이나 직접 만들어서 입력 (예: `openssl rand -hex 32`)
6. `vercel.json`에 등록된 cron이 매일 한 번(UTC 15:00 = 한국시간 00:00) `/api/cron/discord-sync`를 호출해 새 메시지를 가져옵니다.
   - **Vercel 무료(Hobby) 플랜은 Cron Job이 하루 1회로 제한됩니다.** 더 자주 동기화하고 싶다면 [cron-job.org](https://cron-job.org) 같은 무료 외부 스케줄러로 `https://<배포 도메인>/api/cron/discord-sync`를 원하는 주기로 호출하되, 요청 헤더에 `Authorization: Bearer <CRON_SECRET>`을 똑같이 넣어주세요.
7. 메시지 형식: `점심 15000 생필품` (내용 금액 카테고리), 카테고리 생략 시 "기타", 맨 앞에 `+`를 붙이면 수입으로 기록됩니다. 자세한 설명은 앱의 "더보기 > 설정" 페이지에도 있습니다.

## 모바일 웹

별도 앱 설치 없이 모바일 브라우저에서 배포된 URL로 접속하면 하단 탭 네비게이션이 있는 반응형 레이아웃이 적용됩니다. 필요하면 추후 PWA(홈 화면 추가) 설정을 추가할 수 있습니다.

## 보안 설계 요약

재정 데이터를 다루는 만큼 여러 레이어에서 방어하도록 구성했습니다.

- **DB 접근 제어(RLS)** — 모든 테이블에 Row Level Security + `FORCE ROW LEVEL SECURITY`를 적용해 테이블 소유자 권한으로도 다른 가구의 데이터를 조회/수정할 수 없습니다. 각 사용자는 자기 프로필과 자기 가구(household)의 데이터만 볼 수 있습니다.
- **쓰기 경로 최소화** — `households`/`profiles` 테이블에는 직접 INSERT/UPDATE 정책을 두지 않았습니다. 가구 생성·초대 코드로 참여하는 로직은 `create_household()` / `join_household()` 라는 `SECURITY DEFINER` 함수로만 가능하게 해서, 클라이언트가 임의로 `household_id`를 바꿔 남의 가구에 들어가는 경로를 원천 차단했습니다. 두 함수 모두 `authenticated` 역할에만 실행 권한을 부여했습니다.
- **입력 검증 이중화** — 거래 금액(상한 1억원)·카테고리(허용 목록)·메모 길이(200자)·날짜 형식을 서버 액션과 DB의 `CHECK` 제약 양쪽에서 검증합니다. 한쪽을 우회해도 다른 쪽에서 막힙니다.
- **오픈 리다이렉트 방지** — `/auth/callback`의 `next` 파라미터는 `/`로 시작하고 `//`, `/\`로 시작하지 않는 같은 사이트 경로만 허용합니다.
- **인증 경로 분리** — 미들웨어(`src/proxy.ts`)가 로그인하지 않은 요청을 공개 경로(`/login`, `/signup`, `/auth/callback`) 외에는 전부 `/login`으로 돌려보냅니다. 경로 매칭은 접두사 일치가 아니라 정확한 경로/하위 경로 일치로 처리해 `/login-something` 같은 우회를 막았습니다.
- **HTTP 보안 헤더** — `next.config.ts`에서 CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS를 전 경로에 적용합니다.
- **비밀 키 분리** — 로그인·거래·예산 등 사용자가 직접 쓰는 모든 경로는 Supabase `anon` 키만 사용해 RLS를 그대로 적용받습니다. `service_role` 키는 디스코드 동기화 cron 한 곳(`src/app/api/cron/discord-sync`, `src/lib/supabase/admin.ts`)에서만 의도적으로 사용합니다 — 로그인 세션이 없는 백그라운드 작업이라 특정 사용자로 가장할 수 없어서, 코드가 직접 `household_id`/`user_id`를 검증한 뒤 최소한으로 기록합니다. 이 키는 `NEXT_PUBLIC_` 접두사 없이 서버 전용으로만 두고, `server-only` 패키지로 클라이언트 번들에 섞이면 빌드가 실패하도록 막아뒀습니다. 해당 라우트는 `CRON_SECRET`과 일치하지 않으면 무조건 거부합니다. `.env*`는 `.gitignore`에 포함되어 커밋되지 않습니다.

### 알아두면 좋은 한계 (파일럿 범위 밖)

- CSP의 `script-src`는 Next.js 하이드레이션 스크립트 때문에 `'unsafe-inline'`을 포함합니다. nonce 기반 CSP로 더 조이는 건 다음 단계 개선 과제입니다.
- 거래·고정 수입지출·예산·자산·목표저축·절세 정보는 모두 "같은 가구는 서로 조회 가능, 수정/삭제는 본인 소유 항목만 가능"하도록 통일했습니다. 배우자 항목을 대신 수정하고 싶다면 정책을 더 풀어야 합니다.
- 로그인/가입 시도에 대한 속도 제한은 Supabase Auth의 기본 설정에 의존합니다. 트래픽이 늘면 Supabase 대시보드의 Rate Limit 설정을 함께 점검하세요.
- 절세 관리의 예상 절세액은 신용카드 등 소득공제 규정을 바탕으로 한 참고용 추정치입니다. 실제 공제/절세액은 국세청 연말정산 간소화 서비스나 세무 전문가를 통해 확인하세요 (세무 자문이 아닙니다).
- 디스코드 동기화는 "디스코드 사용자 ID = 그 계정으로 로그인한 디스코드 사용자"라는 전제에 의존합니다. 연동한 채널에 접근 가능한 사람이면 누구나 그 채널에 글을 쓸 수 있으니, 가계부를 공유하는 두 사람만 있는 비공개 채널에 연결하는 걸 전제로 설계했습니다.
