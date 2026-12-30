# MDX 콘텐츠 저장소와 Vercel 빌드

Vercel 사이트는 빌드할 때 `jsukjin/AutoBlogContent`의 `posts/**/*.mdx`를 읽습니다. 콘텐츠 저장소는 비공개로 유지하고, Vercel 프로젝트의 Environment Variables에 `CONTENT_GIT_TOKEN`을 저장합니다. 토큰은 `AutoBlogContent` 읽기 권한만 부여하고 `NEXT_PUBLIC_` 접두사를 붙이지 않습니다.

필수 변수:

- `CONTENT_GIT_REPOSITORY=https://github.com/jsukjin/AutoBlogContent.git`
- `CONTENT_GIT_REF=main`
- `CONTENT_GIT_TOKEN=<비공개 저장소 읽기 권한 토큰>`

Vercel의 Production과 Preview 환경에 변수를 설정한 뒤 새 배포를 실행합니다. 글은 frontmatter의 `status: published`인 경우에만 사이트에 노출됩니다. 로컬 검토는 `.content-repo/posts/`에 콘텐츠 저장소 체크아웃을 두고 `npm run dev`를 실행합니다. `.content-repo`는 Git에 커밋되지 않습니다.

예시 frontmatter:

```yaml
---
title: "글 제목"
slug: "post-slug"
excerpt: "요약"
category: "automation"
categoryTitle: "자동화"
status: "draft"
publishedAt: "2026-12-23T09:00:00.000Z"
image: "https://public-r2-url/image.jpg"
---
```

초안은 Obsidian에서 편집하고 `status: published`로 바꿔 콘텐츠 저장소에 push하면 Vercel 배포 대상으로 표시됩니다.
