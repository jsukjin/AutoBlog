# 글 저장 구조

각 글은 카테고리 아래의 독립 폴더로 관리합니다.

```text
src/content/[category]/[order]-[slug]/
├─ post.ts         # 제목, 설명, 태그, 대표 이미지 URL, 발행일
├─ content.ts      # 글 본문 HTML
└─ pic/            # 글 전용 로컬 이미지 또는 이미지 메모
```

본문은 일반 HTML을 template literal로 작성할 수 있습니다. 이미지는 기본적으로 Cloudflare R2에 업로드하고 `post.ts`의 `image` 또는 `content.ts`의 `<img src="...">`에 R2 URL을 기록합니다. 저장소 안에 이미지를 보관해야 할 때만 `pic/`을 사용합니다.
