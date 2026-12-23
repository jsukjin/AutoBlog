"""Create the initial editable categories if they do not exist yet."""

from __future__ import annotations

import requests

from create_sanity_draft import load_local_config, required, setting


CATEGORIES = [
    ("category-foundation-model", "Foundation Model", "foundation-model", "AI foundation models and research.", 1),
    ("category-engineering", "Engineering", "engineering", "Software engineering and implementation.", 2),
    ("category-jobs", "Jobs", "jobs", "AI jobs and career opportunities.", 3),
    ("category-startups", "Startups", "startup", "AI startups and products.", 4),
    ("category-ethics", "Ethics", "ethics", "Responsible AI and technology ethics.", 5),
]


def main() -> None:
    config = load_local_config()
    project_id = required("SANITY_PROJECT_ID", config, "projectId")
    dataset = setting("SANITY_DATASET", config, "dataset", "production")
    api_version = setting("SANITY_API_VERSION", config, "apiVersion", "2025-02-19").lstrip("v")
    token = required("SANITY_API_TOKEN", config, "token")
    endpoint = f"https://{project_id}.api.sanity.io/v{api_version}/data/mutate/{dataset}"
    mutations = []
    for document_id, title, slug, description, order in CATEGORIES:
        mutations.append({
            "createIfNotExists": {
                "_id": document_id,
                "_type": "category",
                "title": title,
                "slug": {"_type": "slug", "current": slug},
                "description": description,
                "order": order,
                "isActive": True,
            }
        })
    response = requests.post(
        endpoint,
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        json={"mutations": mutations},
        timeout=30,
    )
    if not response.ok:
        raise SystemExit(f"Sanity category seed failed ({response.status_code}): {response.text}")
    print("Created or kept 5 editable Sanity categories.")


if __name__ == "__main__":
    main()
