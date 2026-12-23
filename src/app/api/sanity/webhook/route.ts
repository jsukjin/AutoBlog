import {createHmac, timingSafeEqual} from "node:crypto";
import {NextRequest, NextResponse} from "next/server";

const githubApi = "https://api.github.com";

function verifySanitySignature(rawBody: string, header: string | null, secret: string) {
  if (!header) return false;
  const values = Object.fromEntries(header.split(",").map((part) => part.split("=", 2)));
  if (!values.t || !values.v1) return false;
  const age = Math.abs(Date.now() - Number(values.t));
  if (!Number.isFinite(age) || age > 5 * 60 * 1000) return false;
  const expected = createHmac("sha256", secret)
    .update(`${values.t}.${rawBody}`)
    .digest("base64url");
  const actual = Buffer.from(values.v1);
  const wanted = Buffer.from(expected);
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}

async function githubRequest(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(`${githubApi}${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  const githubToken = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY || "jsukjin/AutoBlog";
  const productionBranch = process.env.GITHUB_PRODUCTION_BRANCH || "main";

  if (!secret || !githubToken) {
    return NextResponse.json({error: "Webhook environment variables are not configured"}, {status: 500});
  }
  if (!verifySanitySignature(rawBody, request.headers.get("sanity-webhook-signature"), secret)) {
    return NextResponse.json({error: "Invalid Sanity webhook signature"}, {status: 401});
  }

  const payload = JSON.parse(rawBody) as {
    _id?: string;
    _rev?: string;
    _type?: string;
    title?: string;
    slug?: string | {current?: string};
    reviewStatus?: string;
  };
  if (payload._type !== "post" || payload.reviewStatus !== "approved") {
    return NextResponse.json({ignored: true, reason: "Only approved post documents create PRs"});
  }

  const [owner, repo] = repository.split("/");
  if (!owner || !repo || !payload._id || !payload._rev) {
    return NextResponse.json({error: "Invalid repository or Sanity payload"}, {status: 400});
  }
  const rawSlug = typeof payload.slug === "string" ? payload.slug : payload.slug?.current;
  const slug = (rawSlug || payload._id).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const shortRevision = payload._rev.replace(/[^a-zA-Z0-9]/g, "").slice(-10);
  const branch = `sanity/publish-${slug || "post"}-${shortRevision}`;
  const markerPath = `automation/sanity-publishes/${slug || payload._id}-${shortRevision}.json`;
  const apiRoot = `/repos/${owner}/${repo}`;

  try {
    const mainRef = await githubRequest(`${apiRoot}/git/ref/heads/${productionBranch}`, githubToken);
    try {
      await githubRequest(`${apiRoot}/git/ref/heads/${branch}`, githubToken);
    } catch {
      await githubRequest(`${apiRoot}/git/refs`, githubToken, {
        method: "POST",
        body: JSON.stringify({ref: `refs/heads/${branch}`, sha: mainRef.object.sha}),
      });
    }

    const marker = {
      source: "sanity",
      documentId: payload._id,
      revision: payload._rev,
      title: payload.title || slug,
      slug: rawSlug || slug,
      publishedAt: new Date().toISOString(),
    };
    await githubRequest(`${apiRoot}/contents/${markerPath}`, githubToken, {
      method: "PUT",
      body: JSON.stringify({
        message: `Publish Sanity post: ${payload.title || slug}`,
        branch,
        content: Buffer.from(`${JSON.stringify(marker, null, 2)}\n`).toString("base64"),
      }),
    });

    const prs = await githubRequest(`${apiRoot}/pulls?state=open&head=${owner}:${branch}&base=${productionBranch}`, githubToken);
    if (Array.isArray(prs) && prs[0]) {
      return NextResponse.json({created: false, branch, pullRequest: prs[0].html_url});
    }
    const pr = await githubRequest(`${apiRoot}/pulls`, githubToken, {
      method: "POST",
      body: JSON.stringify({
        title: `Publish: ${payload.title || slug}`,
        head: branch,
        base: productionBranch,
        body: `Sanity에서 Publish된 글입니다.\\n\\n- 제목: ${payload.title || slug}\\n- slug: ${rawSlug || slug}\\n- Sanity 문서: ${payload._id}\\n- Revision: ${payload._rev}\\n\\nVercel Preview에서 확인한 뒤 Merge하세요.`,
      }),
    });
    return NextResponse.json({created: true, branch, pullRequest: pr.html_url}, {status: 201});
  } catch (error) {
    console.error("Sanity webhook GitHub PR creation failed", error);
    return NextResponse.json({error: "GitHub PR creation failed"}, {status: 502});
  }
}
