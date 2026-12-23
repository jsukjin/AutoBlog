# Sanity Publish → GitHub PR → Vercel Preview

## 흐름

1. Sanity에서 `reviewStatus=approved`인 글을 Publish한다.
2. Sanity Webhook이 `POST /api/sanity/webhook`을 호출한다.
3. AutoBlog이 서명을 검증하고 `sanity/publish-...` 브랜치와 GitHub PR을 만든다.
4. Vercel이 PR 브랜치의 Preview URL을 만든다.
5. Preview 확인 후 GitHub PR을 Merge한다.
6. `main` Merge가 Vercel Production 배포를 시작한다.

## Vercel 환경변수

- `SANITY_WEBHOOK_SECRET`: Sanity Webhook Secret과 같은 값
- `GITHUB_TOKEN`: `jsukjin/AutoBlog`에 Contents와 Pull requests 권한이 있는 GitHub 토큰
- `GITHUB_REPOSITORY`: `jsukjin/AutoBlog`
- `GITHUB_PRODUCTION_BRANCH`: `main`

## Sanity Webhook 설정

Sanity Manage → Project → API → Webhooks → Add webhook에서 다음을 설정한다.

- URL: `https://auto-blog-steel.vercel.app/api/sanity/webhook`
- Dataset: `production`
- Trigger on: Update
- Filter: `_type == "post" && reviewStatus == "approved"`
- API version: `v2025-02-19`
- Secret: `SANITY_WEBHOOK_SECRET`에 저장한 동일한 값
- Drafts: 비활성화

Sanity가 보내는 `sanity-webhook-signature`를 서버에서 검증하므로, Secret을 코드나 GitHub에 저장하지 않는다.
