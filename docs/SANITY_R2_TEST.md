# Sanity + R2 first test

## What is ready

- `studio/`: Sanity Studio and the `post` schema.
- `scripts/create_sanity_draft.py`: creates a `drafts.*` document through the Sanity HTTP Mutation API.
- `coverImageUrl`: stores a public Cloudflare R2 URL without copying the image into Sanity.
- `reviewStatus`: starts as `needs_review`.

## Test steps

1. Create a Sanity project and dataset.
2. Create a Sanity API token with write access to the dataset.
3. Upload one test image to R2 and copy its public URL.
4. Set `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_TOKEN`, and `R2_TEST_IMAGE_URL` in the Python environment.
5. Install the script dependency: `python -m pip install requests`.
6. Run:

   ```powershell
   python scripts/create_sanity_draft.py "R2 이미지 Draft 테스트" "https://public-r2.example/test.webp"
   ```

7. Open Sanity Studio. The document should be a Draft with `Needs review` status.
8. Edit the title/body or image URL, use the Preview integration when it is connected, and publish only after review.

## Security

The Sanity write token is server-only. Keep it in n8n credentials, a local environment file, or a server secret. Never commit it or expose it as a `NEXT_PUBLIC_*` variable.
