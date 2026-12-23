"""Create a reviewable Sanity draft from a small Python-generated article.

Required environment variables:
  SANITY_PROJECT_ID, SANITY_DATASET, SANITY_API_TOKEN

The token must stay in the Python/n8n server environment. Never put it in the
browser, Git, or a public Vercel variable.
"""

from __future__ import annotations

import os
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import requests


def load_local_config() -> dict:
    configured_path = os.getenv("SANITY_CONFIG_FILE", "").strip()
    path = Path(configured_path) if configured_path else Path(__file__).with_name("sanity.local.json")
    if not path.is_absolute():
        path = Path.cwd() / path
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise SystemExit(f"Invalid JSON config: {path} ({error})") from error


def setting(name: str, config: dict, config_name: str | None = None, default: str = "") -> str:
    value = os.getenv(name, "").strip()
    if value:
        return value
    return str(config.get(config_name or name, default)).strip()


def required(name: str, config: dict, config_name: str | None = None) -> str:
    value = setting(name, config, config_name)
    if not value:
        raise SystemExit(f"Missing setting: {name} (set an environment variable or scripts/sanity.local.json)")
    return value


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9가-힣]+", "-", value)
    return value.strip("-") or "autoblog-draft"


def create_draft(title: str, image_url: str, category_slug: str | None = None) -> dict:
    config = load_local_config()
    project_id = required("SANITY_PROJECT_ID", config, "projectId")
    dataset = setting("SANITY_DATASET", config, "dataset", "production")
    api_version = setting("SANITY_API_VERSION", config, "apiVersion", "2025-02-19").lstrip("v")
    token = required("SANITY_API_TOKEN", config, "token")

    query_endpoint = f"https://{project_id}.api.sanity.io/v{api_version}/data/query/{dataset}"
    if category_slug:
        category_query = '*[_type == "category" && slug.current == $slug && isActive != false][0]._id'
        category_params = {"query": category_query, "$slug": json.dumps(category_slug)}
    else:
        category_query = '*[_type == "category" && isActive != false] | order(order asc, title asc)[0]._id'
        category_params = {"query": category_query}
    category_response = requests.get(
        query_endpoint,
        params=category_params,
        headers={"Authorization": f"Bearer {token}"},
        timeout=30,
    )
    if not category_response.ok or not category_response.json().get("result"):
        raise SystemExit(f"Sanity category not found: {category_slug}. Create it in Studio first.")
    category_id = category_response.json()["result"]

    # Sanity document IDs must use ASCII-safe path elements. Keep the Korean
    # title/slug in the document fields, but use a stable ASCII ID for the draft.
    document_id = f"python-draft-{int(datetime.now(timezone.utc).timestamp())}"
    draft_id = f"drafts.{document_id}"
    # Use an ASCII slug so links remain reliable across browsers and URL
    # normalization. The Korean title remains the visible document title.
    slug = document_id
    document = {
        "_id": draft_id,
        "_type": "post",
        "title": title,
        "slug": {"_type": "slug", "current": slug},
        "excerpt": "Python에서 생성한 아주 간단한 테스트 글입니다.",
        "category": {"_type": "reference", "_ref": category_id},
        "coverImageUrl": image_url,
        "bodyMarkdown": (
            "# 테스트 글\n\n"
            "Python이 만든 첫 번째 초안입니다.\n\n"
            "아래 이미지는 본문에 삽입된 Cloudflare R2 이미지입니다.\n\n"
            f"![R2 테스트 이미지]({image_url})\n\n"
            "썸네일과 본문 이미지가 같은 R2 URL을 사용하도록 만든 테스트입니다."
        ),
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
    if not response.ok:
        raise SystemExit(f"Sanity mutation failed ({response.status_code}): {response.text}")
    return {"documentId": document_id, "draftId": draft_id, "response": response.json()}


if __name__ == "__main__":
    config = load_local_config()
    title = sys.argv[1].strip() if len(sys.argv) > 1 else ""
    if not title:
        title = "Python R2 이미지 Draft 테스트"
    image_url = sys.argv[2] if len(sys.argv) > 2 else setting("R2_TEST_IMAGE_URL", config, "r2TestImageUrl")
    category = sys.argv[3].strip() if len(sys.argv) > 3 else setting("SANITY_CATEGORY", config, "category", "")
    if not image_url:
        raise SystemExit("Pass an R2 image URL as the second argument or set R2_TEST_IMAGE_URL.")
    print(create_draft(title, image_url, category))
