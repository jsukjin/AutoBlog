# Sanity Publish → Vercel 정적 빌드

## 운영 흐름

1. Python/n8n이 Sanity에 Draft를 등록한다.
2. Sanity Studio에서 글을 검토하고 수정한다.
3. `reviewStatus`를 `approved`로 바꾸고 Publish한다.
4. Sanity Webhook이 Vercel Deploy Hook을 호출한다.
5. Vercel이 빌드 중 Sanity의 승인 글을 조회한다.
6. 글·카테고리·홈 화면을 정적 HTML로 생성한다.
7. 방문자는 배포된 정적 결과를 받으며 Sanity API를 호출하지 않는다.

## Vercel 설정

Vercel Project → Settings → Git → Deploy Hooks에서 Hook을 만든다.

- Name: `sanity-publish`
- Branch: `main`

생성된 Deploy Hook URL을 복사한다.

## Sanity 설정

Sanity Manage → Project → API → Webhooks → Add webhook에서 등록한다.

- URL: Vercel Deploy Hook URL
- Dataset: `production`
- Trigger on: Create and Update
- Filter: `_type == "post"`
- Drafts: 비활성화

Sanity에서 Publish할 때만 Vercel 빌드가 시작되고, 사이트에는 빌드 시점에
`reviewStatus == "approved"`인 글만 포함된다. 따라서 승인 글을 rejected로
바꾸고 Publish해도 다음 빌드에서 사이트에서 제거된다.

## 주의

Sanity에서 Publish했지만 Webhook이 실패하면 Vercel은 새 빌드를 하지 않는다. Sanity Webhook delivery log와 Vercel Deployments에서 각각 확인한다.
