"""Create a reviewable Sanity draft from a small Python-generated article.

Required environment variables:
  SANITY_PROJECT_ID, SANITY_DATASET, SANITY_API_TOKEN

The token must stay in the Python/n8n server environment. Never put it in the
browser, Git, or a public Vercel variable.
"""

from __future__ import annotations

import os
import re
import sys
from datetime import datetime, timezone

import requests


def required(name: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise SystemExit(f"Missing environment variable: {name}")
    return value


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9가-힣]+", "-", value)
    return value.strip("-") or "autoblog-draft"


def create_draft(title: str, image_url: str) -> dict:
    project_id = required("SANITY_PROJECT_ID")
    dataset = os.getenv("SANITY_DATASET", "production")
    api_version = os.getenv("SANITY_API_VERSION", "2025-02-19").lstrip("v")
    token = required("SANITY_API_TOKEN")

    slug = slugify(title)
    document_id = f"python-{slug}-{int(datetime.now(timezone.utc).timestamp())}"
    draft_id = f"drafts.{document_id}"
    document = {
        "_id": draft_id,
        "_type": "post",
        "title": title,
        "slug": {"_type": "slug", "current": slug},
        "excerpt": "Python에서 생성한 아주 간단한 테스트 글입니다.",
        "coverImageUrl": image_url,
        "bodyMarkdown": "# 테스트 글\n\nPython이 만든 첫 번째 초안입니다.\n\n이미지는 Cloudflare R2 URL을 사용합니다.",
        "reviewStatus": "needs_review",
        "generatedBy": "python-test",
        "generationId": document_id,
        "sourceUrls": [],
    }
    endpoint = f"https://{project_id}.api.sanity.io/v{api_version}/data/mutate/{dataset}"
    response = requests.post(
        endpoint,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        json={"mutations": [{"createIfNotExists": document}]},
        timeout=30,
    )
    response.raise_for_status()
    return {"documentId": document_id, "draftId": draft_id, "response": response.json()}


if __name__ == "__main__":
    title = sys.argv[1] if len(sys.argv) > 1 else "Python R2 이미지 Draft 테스트"
    image_url = sys.argv[2] if len(sys.argv) > 2 else os.getenv("R2_TEST_IMAGE_URL", "")
    if not image_url:
        raise SystemExit("Pass an R2 image URL as the second argument or set R2_TEST_IMAGE_URL.")
    print(create_draft(title, image_url))
