# Sanity + R2 first test

## What is ready

- `studio/`: Sanity Studio and the `post` schema.
- `scripts/create_sanity_draft.py`: creates a `drafts.*` document through the Sanity HTTP Mutation API.
- `src/lib/sanity.ts`: server-side Sanity client. The public site reads only `reviewStatus == "approved"` documents.
- `/api/sanity/status`: safe connection health check; it never returns the API token.
- `coverImageUrl`: stores a public Cloudflare R2 URL without copying the image into Sanity.
- `reviewStatus`: starts as `needs_review`.

## Test steps

1. Create a Sanity project and `production` dataset in Sanity Manage. The project ID is required before the connection can be live.
2. Create a Sanity API token with write access to the dataset.
3. Upload one test image to R2 and copy its public URL.
4. Copy `studio/.env.example` to `studio/.env` and fill in the project ID/dataset.
5. Install Studio dependencies: `cd studio; npm install`.
6. Run the Studio: `npm run dev` and sign in.
7. Set `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_TOKEN`, and `R2_TEST_IMAGE_URL` in the Python environment.
8. Install the script dependency: `py -m pip install -r scripts/requirements.txt`.
9. Run:

   ```powershell
   python scripts/create_sanity_draft.py "R2 이미지 Draft 테스트" "https://public-r2.example/test.webp"
   ```

10. Open Sanity Studio. The document should be a Draft with `Needs review` status.
11. Edit the title/body or image URL, use the Preview integration when it is connected, and publish only after review.

## Security

The Sanity write token is server-only. Keep it in n8n credentials, a local environment file, or a server secret. Never commit it or expose it as a `NEXT_PUBLIC_*` variable.
