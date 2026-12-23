# AutoBlog 구현 계획

이 문서는 `jsukjin/AutoBlog` 저장소의 현재 상태와 다음 구현 순서를 기록한 작업 기준서입니다.

## 1. 현재 상태

- Wisp Corporate Blog Starter 기반의 Next.js 블로그 적용 완료
- GitHub 저장소: `https://github.com/jsukjin/AutoBlog`
- Vercel 프로젝트: `autoblog`
- 운영 주소: `https://autoblog-flax.vercel.app`
- 배포 브랜치: `main`
- 로컬 테스트 글과 SVG 썸네일 제거
- `npm run build` 성공 및 Vercel Production 배포 확인
- 운영 사이트는 Wisp CMS에 공개된 글만 표시하며 로컬 fallback을 사용하지 않음
- Airtable 키워드 조회 API와 `review` 상태 검증 후 Wisp Draft 생성 API 골격 구현

## 2. 목표 아키텍처

```text
키워드 수집
  -> Airtable 또는 Google Sheets
  -> Cloudflare Worker API
  -> Cloudflare Queue
  -> 검색·자료 수집
  -> AI 초안 생성
  -> 검토용 CMS(Wisp)
  -> 사용자가 승인/발행
  -> Next.js 블로그(Vercel)
  -> 이미지 저장(Cloudflare R2)
```

핵심 원칙은 AI가 자동으로 바로 공개하지 않고, 초안 생성 후 사람이 검토하고 발행하는 것입니다.

## 3. 우선순위별 다음 단계

### 1단계: 콘텐츠 관리 방식 확정

현재 템플릿은 Wisp CMS를 콘텐츠 공급원으로 사용합니다. 먼저 Wisp 프로젝트와 Blog ID를 확정하고 Vercel 환경 변수에 연결합니다.

필요한 값:

```env
NEXT_PUBLIC_BLOG_ID=실제_Wisp_Blog_ID
NEXT_PUBLIC_BASE_URL=https://auto-blog-steel.vercel.app
```

확인할 것:

- Wisp에서 글 작성, 임시 저장, 발행이 가능한지
- 작성자와 카테고리 입력 규칙
- 대표 이미지 업로드 및 썸네일 노출 방식
- 발행된 글이 Vercel 사이트에 표시되는지

Wisp Content API는 공개 발행 글을 읽는 용도이고, Draft 생성은 Wisp REST API와 서버 전용 `WISP_API_KEY`를 사용합니다. REST API는 Wisp 요금제/API Key 정책을 확인해야 합니다.

구현된 서버 API:

- `GET /api/keywords?status=review`: Airtable에서 검토 대상 키워드 조회
- `POST /api/wisp/drafts`: Airtable 레코드가 `review`일 때만 Wisp Draft 생성

두 API 모두 `Authorization: Bearer $AUTOMATION_API_TOKEN` 또는 `x-automation-token`이 필요합니다.

### 2단계: 이미지 저장소 R2 연결

이미지 파일은 R2에 저장하고 블로그에는 공개 URL만 저장합니다.

권장 버킷 구조:

```text
blog/
  thumbnails/YYYY/MM/
  content/YYYY/MM/
  authors/
```

필요한 Cloudflare 설정:

- R2 bucket 생성
- 공개 접근용 Custom Domain 또는 제한된 이미지 전달 방식 결정
- Worker에서 업로드 URL 발급 API 구현
- 파일 타입, 용량, 확장자 검증
- 썸네일과 본문 이미지의 크기 제한 분리

주의: R2 Access Key와 Secret은 브라우저 코드나 GitHub에 넣지 않고 Vercel/Cloudflare의 환경 변수에만 저장합니다.

### 3단계: 키워드 관리표 구축

초기 저장소는 Airtable로 선택하고 서버 전용 조회 클라이언트를 구현했습니다.

권장 필드:

| 필드 | 설명 |
|---|---|
| keyword | 핵심 키워드 |
| intent | 정보성, 비교, 구매 등 검색 의도 |
| status | idea, researching, draft, review, published |
| priority | 우선순위 |
| target_date | 발행 목표일 |
| notes | 참고 메모 |
| article_url | 발행 후 URL |

### 4단계: 자동화 Worker와 Queue 구현

Cloudflare Worker는 요청을 접수하고, Queue는 시간이 걸리는 작업을 비동기로 처리합니다.

권장 큐:

- `keyword-research`: 키워드별 검색 자료 수집
- `article-outline`: 4~5개 관련 주제와 글 구조 생성
- `article-draft`: AI 초안 생성
- `image-process`: 이미지 검증 및 R2 저장
- `publish-sync`: 검토 완료 콘텐츠를 CMS에 반영

각 메시지는 재처리를 고려해 다음 형태를 사용합니다.

```json
{
  "jobId": "unique-job-id",
  "keyword": "cloudflare r2 blog image",
  "step": "article-outline",
  "attempt": 1,
  "createdAt": "2026-12-22T00:00:00.000Z"
}
```

필수 안전장치:

- 중복 작업 방지용 `jobId`
- 실패 시 재시도 횟수 제한
- 실패 메시지용 dead-letter queue
- API 요청 제한과 인증 토큰
- 원문 출처 URL 보관
- AI 결과를 자동 공개하지 않는 승인 상태

### 5단계: 검색 및 AI 작성 기능

자동화 순서는 다음과 같습니다.

1. 키워드의 검색 의도와 대상 독자를 정의
2. 신뢰할 수 있는 자료 4~5개 수집
3. 자료별 URL, 제목, 핵심 주장, 날짜 저장
4. 자료를 바탕으로 목차와 내부 링크 계획 생성
5. AI가 초안 작성
6. 사실 확인, 중복 문장, 출처 누락 검사
7. 사람이 CMS에서 수정 후 발행

AI가 생성한 글에는 반드시 다음 메타데이터를 남깁니다.

- 사용한 키워드
- 참고한 출처 목록
- 생성 시각
- 사용한 모델
- 검토 상태
- 최종 수정자

## 4. 저장소 구현 규칙

```text
AutoBlog/
  src/
    app/                 # 페이지와 라우트
    components/          # 화면 컴포넌트
    lib/                 # Wisp, R2, API 클라이언트
    content/             # 글별 카테고리/폴더/본문/이미지 메모
    data/                # 로컬 fallback 목록
    config.ts            # 사이트 기본 설정
  public/                # 정적 이미지와 아이콘
  docs/                  # 상세 설계 문서
  AUTOBLOG_PLAN.md       # 현재 문서
```

구현 시 지킬 규칙:

- 외부 API 호출은 `src/lib` 안에 캡슐화
- 화면 컴포넌트에서 API Key를 직접 사용하지 않기
- 이미지 URL은 하드코딩하지 않고 CMS/R2 데이터에서 받기
- 새 기능마다 로컬 build와 Vercel Preview를 확인
- `main`에는 검증된 변경만 병합

### 글별 로컬 콘텐츠 구조

테스트 글과 CMS 연결 전의 로컬 콘텐츠는 글마다 독립 폴더로 관리합니다.

```text
src/content/[category]/[order]-[slug]/
├─ post.ts         # 제목, 설명, 태그, 대표 이미지 URL, 발행일
├─ content.ts      # HTML 본문
└─ pic/            # 글 전용 로컬 이미지 또는 이미지 메모
```

운영 이미지는 Cloudflare R2에 올리고 `post.ts` 또는 `content.ts`에 R2 URL을 기록합니다. 저장소의 `pic/`은 임시 첨부나 원본 관리가 필요할 때만 사용합니다. 모든 글은 Next.js의 공통 `/post/[slug]` 페이지가 렌더링하므로 글마다 페이지 코드를 복제하지 않습니다.

## 5. 환경 변수 계획

### 현재 또는 예정

```env
# 블로그
NEXT_PUBLIC_BASE_URL=https://auto-blog-steel.vercel.app
NEXT_PUBLIC_BLOG_ID=

# CMS 선택에 따라 사용
WISP_API_KEY=
SANITY_PROJECT_ID=
SANITY_DATASET=production
SANITY_API_VERSION=2025-01-01
SANITY_API_TOKEN=

# Cloudflare R2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=

# 자동화 및 AI
AIRTABLE_TOKEN=
AIRTABLE_BASE_ID=
AIRTABLE_TABLE_NAME=Keywords
AUTOMATION_API_TOKEN=
OPENAI_API_KEY=
SEARCH_API_KEY=
WORKER_INTERNAL_TOKEN=
```

실제 값은 `.env.local`, Vercel Environment Variables, Cloudflare Worker Secrets에만 저장합니다. `.env.example`에는 변수명만 기록합니다.

## 6. 운영 방식

### 수동 발행

1. 키워드 표에서 상태를 `idea`로 등록
2. Worker가 조사 자료와 목차 생성
3. AI가 초안 생성
4. CMS에서 썸네일, 카테고리, 작성자, 본문 확인
5. 사람이 수정하고 Publish
6. Vercel 사이트에서 실제 URL과 OG 이미지 확인

### 자동화 발행으로 확장할 때

자동 발행은 마지막 단계에서 선택합니다. 초기에는 반드시 `review` 상태에서 멈추게 하여 잘못된 정보나 저작권 문제가 공개되지 않도록 합니다.

## 7. 검수 체크리스트

- [ ] Wisp Blog ID를 Vercel에 등록
- [ ] Wisp API Key를 Vercel에 등록(REST API가 활성화된 계정)
- [ ] Airtable Base ID, Table 이름, Token을 Vercel에 등록
- [ ] `AUTOMATION_API_TOKEN`을 Vercel에 등록
- [ ] 실제 CMS 글 1개 작성 및 사이트 노출 확인
- [ ] 작성자와 카테고리 필수값 규칙 확정
- [ ] 대표 이미지와 썸네일 노출 확인
- [ ] R2 이미지 업로드 API 구현
- [ ] Airtable 또는 Google Sheets 선택
- [ ] Cloudflare Worker 생성
- [ ] Queue와 실패 큐 생성
- [ ] 검색 API 연결
- [ ] AI 초안 생성 API 연결
- [ ] 사람 검토 상태와 발행 승인 흐름 구현
- [ ] RSS, sitemap, SEO 메타데이터 확인
- [ ] 모바일 화면 및 이미지 최적화 확인
- [ ] 운영 로그와 비용 제한 설정

## 8. 권장 진행 순서

다음 작업은 아래 순서로 진행합니다.

1. Wisp CMS 실제 연결 및 CMS 글 1개 발행
2. 이미지 업로드 요구사항 확정
3. Cloudflare R2 연결
4. 키워드 관리용 Airtable 또는 Google Sheets 선택
5. Worker/Queue로 키워드 조사 자동화
6. AI 목차 생성
7. AI 초안 생성 후 CMS 임시 글로 저장
8. 검수 화면과 발행 승인 흐름 보완
9. 모니터링, 비용 제한, 오류 재처리 추가

현재 바로 시작할 작업은 **Wisp CMS 실제 Blog ID 연결 후 CMS에서 작성한 글 1개를 운영 사이트에 표시하는 것**입니다.
