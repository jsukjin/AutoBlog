const author = { id: "kurt-author", name: "Kurt", image: "/logo.png" };

const makePost = (input: {
  slug: string; title: string; description: string; image: string;
  content: string; tags: string[]; publishedAt: string;
}) => {
  const date = new Date(input.publishedAt);
  return {
    ...input,
    id: `local-${input.slug}`,
    distance: 0,
    teamId: "local",
    authorId: author.id,
    author,
    tags: input.tags.map((name) => ({ id: `tag-${name}`, name })),
    createdAt: date,
    updatedAt: date,
    publishedAt: date,
  };
};

export const testPosts = [
  makePost({
    slug: "wisp-blog-template-test",
    title: "Wisp Corporate Blog 템플릿 테스트",
    description: "Wisp 기반 corporate blog 템플릿의 첫 화면과 콘텐츠 흐름을 확인하는 테스트 글입니다.",
    image: "/wisp-test-thumbnail-1.svg",
    tags: ["wisp", "template"],
    publishedAt: "2026-12-22T12:00:00.000Z",
    content: "<h2>Wisp 템플릿을 적용했습니다</h2><p>기업형 레이아웃과 카드형 포스트 목록을 확인하기 위한 테스트 글입니다.</p><h3>다음 단계</h3><p>Wisp CMS 연결 후 이 로컬 테스트 글을 실제 CMS 콘텐츠로 교체할 수 있습니다.</p>",
  }),
  makePost({
    slug: "blog-automation-workflow-test",
    title: "블로그 자동화 워크플로 테스트",
    description: "키워드 수집부터 초안 검토와 발행까지의 자동화 흐름을 간단히 정리합니다.",
    image: "/wisp-test-thumbnail-2.svg",
    tags: ["automation", "ai"],
    publishedAt: "2026-12-21T12:00:00.000Z",
    content: "<h2>자동화의 기본 단계</h2><p>키워드를 정하고 참고 자료를 모은 다음 목차와 초안을 생성합니다.</p><ol><li>키워드 승인</li><li>자료 조사</li><li>AI 초안 생성</li><li>사람 검토 후 발행</li></ol>",
  }),
  makePost({
    slug: "cloudflare-r2-image-test",
    title: "Cloudflare R2 이미지 관리 테스트",
    description: "대표 이미지와 썸네일을 분리해 관리하기 위한 다음 단계의 테스트 글입니다.",
    image: "/placeholder.jpg",
    tags: ["cloudflare", "images"],
    publishedAt: "2026-12-20T12:00:00.000Z",
    content: "<h2>이미지는 별도 저장소로</h2><p>운영 단계에서는 Cloudflare R2에 이미지를 저장하고 CDN URL을 CMS에 기록할 수 있습니다.</p>",
  }),
];
