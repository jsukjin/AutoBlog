# AutoBlog 현재 구현 계획 및 운영 기준

이 문서는 다른 AI 또는 개발자가 `jsukjin/AutoBlog` 작업을 이어받을 때 사용하는 기준 문서다. 현재 운영 구조와 이미 완료된 작업을 먼저 설명하고, 이후 자동화 확장 순서를 기록한다.

## 1. 현재 운영 상태

- 저장소: `https://github.com/jsukjin/AutoBlog`
- 프레임워크: Next.js 15 + TypeScript + Tailwind CSS
- Vercel 프로젝트: `auto-blog` / 팀 `blog-bab7`
- 운영 주소: `https://auto-blog-steel.vercel.app`
- 배포 브랜치: `main`
- CMS: Sanity (`projectId=6q43sdo9`, `dataset=production`)
- 이미지 저장소: Cloudflare R2 공개 URL
- 콘텐츠 원본: Sanity
- GitHub PR 승인 흐름: 사용하지 않음

현재 사용자 흐름:

```text
Python/n8n이 Sanity Draft 생성
        ↓
Sanity Studio에서 사람이 검토·수정
        ↓
reviewStatus = approved 설정 후 Publish
        ↓
Sanity Webhook → Vercel Deploy Hook
        ↓
Vercel이 한 번 빌드하며 Sanity의 승인 글 조회
        ↓
정적 HTML/캐시 배포
```

방문자가 블로그를 열 때마다 Sanity API를 호출하지 않는다. Publish 때 실행된 Vercel 빌드 결과를 방문자에게 제공한다.

## 2. 구현 완료 항목

### 블로그와 Sanity 연결

- `src/lib/sanity.ts`: Sanity Query API 클라이언트. `reviewStatus == "approved"`이고 Draft가 아닌 글만 조회하며 `cache: "force-cache"`를 사용한다.
- `src/lib/wisp.ts`: 이름은 Wisp 호환 어댑터지만 실제 공개 콘텐츠는 Sanity에서 읽는다. Sanity 글을 기존 템플릿 컴포넌트 형식으로 변환한다.
- `src/app/page.tsx`: 홈 목록 정적 생성. 검색은 빌드된 글 목록을 브라우저에서 필터링한다.
- `src/app/post/[slug]/page.tsx`: `generateStaticParams()`로 승인 글의 상세 페이지를 정적 생성한다.
- `src/app/category/[tag]/page.tsx`: Sanity 카테고리별 정적 페이지를 생성한다.
- `src/app/category/page.tsx`, `src/app/rss/route.ts`, `src/app/sitemap.ts`: 정적 생성한다.

### 자동 재배포

- Vercel Deploy Hook: `sanity-publish`
- Sanity Webhook: `sanity-publish-to-vercel`
- Dataset: `production`
- Trigger: `Create` + `Update`
- Filter: `_type == 'post'`
- Draft 변경 감지: 비활성화

모든 Publish된 post 변경이 Vercel 빌드를 시작한다. 실제 블로그 노출 여부는 빌드 쿼리의 `reviewStatus == "approved"`가 결정한다. 승인 글을 `rejected`로 바꾸고 Publish하면 다음 빌드에서 사이트에서 제거된다.

상세 설정은 [`docs/SANITY_DEPLOY_HOOK_WORKFLOW.md`](docs/SANITY_DEPLOY_HOOK_WORKFLOW.md)를 참고한다.

### Python Draft 생성

- `scripts/create_sanity_draft.py`: Sanity에 `drafts.python-draft-*` 문서를 만들고, 활성 카테고리 중 첫 번째 카테고리를 연결한다. 상태는 `needs_review`이며 R2 URL을 대표 이미지와 Markdown 본문 이미지에 사용한다.
- `run_sanity_draft.bat`: Windows 더블클릭 실행 파일
- `scripts/run_sanity_draft.ps1`: BAT에서 Python을 호출하는 보조 스크립트

```bat
run_sanity_draft.bat
run_sanity_draft.bat "테스트 제목" "https://R2_PUBLIC_URL/test.jpg"
```

인수를 생략하면 `scripts/sanity.local.json`의 이미지 URL을 사용한다. 이 파일은 `.gitignore` 대상이며 토큰을 Git에 커밋하지 않는다.

## 3. 주요 파일 구조

```text
AutoBlog/
├─ src/
│  ├─ app/                         # Next.js 페이지와 API 라우트
│  ├─ components/                 # 블로그 UI
│  ├─ lib/
│  │  ├─ sanity.ts                 # Sanity Query API
│  │  ├─ wisp.ts                   # Sanity → 템플릿 호환 어댑터
│  │  ├─ airtable.ts               # 키워드 저장소 클라이언트
│  │  └─ automation-auth.ts        # 자동화 API 인증
│  └─ content/README.md            # 레거시 로컬 글 구조 설명
├─ studio/
│  ├─ sanity.config.ts
│  └─ schemaTypes/{post,category}.ts
├─ scripts/
│  ├─ create_sanity_draft.py       # Python Draft 생성
│  ├─ run_sanity_draft.ps1         # Windows 실행 보조
│  └─ sanity.local.json            # 로컬 전용, Git 제외
├─ run_sanity_draft.bat
├─ docs/
├─ AUTOBLOG_PLAN.md
└─ package.json
```

`src/content`의 글별 폴더 구조는 로컬 보관을 위한 레거시 문서다. 현재 공개 콘텐츠의 원본과 검토 상태는 Git 파일이 아니라 Sanity에서 관리한다.

## 4. 환경 변수

Vercel Production에는 다음 서버 환경 변수가 필요하다.

```env
SANITY_PROJECT_ID=6q43sdo9
SANITY_DATASET=production
SANITY_API_VERSION=2025-02-19
SANITY_API_TOKEN=<server-only-token>
```

자동화 확장용 변수:

```env
AIRTABLE_TOKEN=
AIRTABLE_BASE_ID=
AIRTABLE_TABLE_NAME=Keywords
AUTOMATION_API_TOKEN=
OPENAI_API_KEY=
SEARCH_API_KEY=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=
```

보안 규칙:

- Sanity 토큰, R2 Secret, Airtable 토큰, AI 키는 Git에 저장하지 않는다.
- `scripts/sanity.local.json`은 로컬 테스트 전용이며 커밋하지 않는다.
- 브라우저에 필요한 값은 공개 URL과 Sanity Project ID 정도로 제한한다.
- R2 쓰기 권한과 이미지 공개 읽기 권한을 분리한다.

## 5. 검증 명령

```powershell
cd "C:\Users\jsukjin\Documents\ChatGPT\블로그자동화\AutoBlog"
npm run build
```

정상적인 빌드에서는 홈, 카테고리, 포스트, RSS, sitemap이 `Static` 또는 `SSG`로 표시되어야 한다. Vercel의 npm deprecated·audit 메시지는 경고일 수 있으며, 배포 상태가 `Ready`인지 먼저 확인한다.

Python Draft 테스트:

```powershell
$py = "C:\Users\jsukjin\AppData\Local\Python\bin\python.exe"
& $py scripts\create_sanity_draft.py "테스트 제목" "https://R2_PUBLIC_URL/test.jpg"
```

## 6. 수동 운영 절차

1. Python/n8n으로 Draft를 생성한다.
2. Sanity Studio에서 제목, 본문, 카테고리, 대표 이미지, 출처를 확인한다.
3. 필요한 내용을 수정한다.
4. `reviewStatus`를 `approved`로 설정한다.
5. Sanity에서 Publish한다.
6. Sanity Webhook delivery와 Vercel Deployments에서 새 배포를 확인한다.
7. 배포가 `Ready`가 된 뒤 블로그 URL에서 확인한다.

Draft 저장만으로는 블로그에 노출되지 않는다. Publish하지 않으면 Vercel 빌드도 시작되지 않는다.

## 7. 다음 구현 우선순위

### 우선순위 A: 운영 안정화

- [ ] Sanity Studio에서 작성자 필드와 카테고리 필수 규칙 확정
- [ ] 대표 이미지가 없는 글의 placeholder 정책 확정
- [ ] Webhook delivery 실패 알림 추가
- [ ] 게시 글 수가 100개를 넘을 때 Sanity Query pagination 구현
- [ ] Vercel 배포 후 운영 URL에서 새 글·카테고리·본문 이미지 확인 자동화

### 우선순위 B: R2 업로드 자동화

- [ ] R2 버킷과 공개 도메인 확정
- [ ] 이미지 MIME type·용량·확장자 검증
- [ ] Python/n8n용 R2 업로드 모듈 구현
- [ ] 썸네일과 본문 이미지 경로 규칙 적용
- [ ] 실패 업로드 재시도와 중복 파일명 방지

권장 경로:

```text
blog/thumbnails/YYYY/MM/<slug>-cover.ext
blog/content/YYYY/MM/<slug>/<filename>.ext
```

### 우선순위 C: 키워드·AI 자동화

- [ ] Airtable 또는 Supabase 중 하나를 최종 선택
- [ ] 키워드 상태를 `idea → researching → draft → review → published`로 관리
- [ ] 검색 API로 관련 자료 4~5개와 URL 저장
- [ ] AI 목차와 Markdown 초안 생성
- [ ] 출처, 생성 시각, 모델, 비용을 Sanity 문서에 기록
- [ ] 중복 `jobId`, retry, dead-letter queue를 포함한 Cloudflare Worker/Queue 구현

권장 자동화 흐름:

```text
키워드 저장소
  → Cloudflare Worker
  → Cloudflare Queue
  → 검색 자료 수집
  → AI 초안 생성
  → R2 이미지 업로드
  → Sanity Draft 생성
  → 사람 검토 및 Publish
  → Vercel 정적 배포
```

## 8. 절대 지켜야 할 기준

- AI가 생성한 글을 승인 전 공개하지 않는다.
- 검색 결과를 그대로 복사하지 않고 요약·재구성한다.
- 출처 URL과 생성 상태를 남긴다.
- 외부 API 요청에는 timeout, retry, rate limit, 비용 제한을 둔다.
- 변경 후 `npm run build`를 실행한다.
- 공개 사이트의 콘텐츠 원본은 Sanity 하나로 유지한다.
- GitHub PR 흐름을 다시 도입하지 않는다. 현재 승인 지점은 Sanity Publish다.
