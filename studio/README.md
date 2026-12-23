# AutoBlog Sanity Studio

## First connection

1. Sanity Manage에서 프로젝트를 만든다.
2. `studio/.env.example`을 `studio/.env`로 복사한다.
3. `SANITY_STUDIO_PROJECT_ID`에 Sanity Project ID를 넣고, Dataset은 `production`으로 둔다.
4. 이 폴더에서 의존성을 설치하고 Studio를 실행한다.

```powershell
cd studio
Copy-Item .env.example .env
npm install
npm run dev
```

브라우저에 표시되는 Studio에서 `Post` 문서를 만들거나, Python/n8n이 만든 `needs_review` 초안을 검토한다. 검토 전에는 Publish하지 않는다.

## API draft connection

Python/n8n은 루트 프로젝트의 `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_TOKEN`을 사용해 `scripts/create_sanity_draft.py`를 호출한다. Write 권한 토큰은 Studio의 `.env`나 Git에 넣지 말고 실행 환경의 비밀값으로만 관리한다.
