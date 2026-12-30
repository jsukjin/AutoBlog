import {execFileSync} from "node:child_process";
import {existsSync} from "node:fs";
import {join} from "node:path";

const repository = process.env.CONTENT_GIT_REPOSITORY || "https://github.com/jsukjin/AutoBlogContent.git";
const ref = process.env.CONTENT_GIT_REF || "main";
const target = join(process.cwd(), ".content-repo");
const token = process.env.CONTENT_GIT_TOKEN;

if (!/^[A-Za-z0-9._/-]+$/.test(ref) || ref.startsWith("-")) throw new Error("Invalid CONTENT_GIT_REF");
if (existsSync(join(target, "posts")) && !process.env.CI) {
  console.log("Using existing local .content-repo/posts content");
  process.exit(0);
}
if (!token && process.env.CI) throw new Error("CONTENT_GIT_TOKEN is required to read the private content repository in CI");
const authenticatedUrl = new URL(repository);
if (token) {
  authenticatedUrl.username = "x-access-token";
  authenticatedUrl.password = token;
}
if (existsSync(target)) throw new Error(".content-repo already exists; remove the generated checkout before syncing");
try {
  execFileSync("git", ["clone", "--depth", "1", "--branch", ref, authenticatedUrl.toString(), target], {stdio: "pipe"});
} catch (error) {
  const details = error?.stderr?.toString?.() || "git clone failed";
  console.error(details.replaceAll(token || "\0", "[redacted]").replace(/https:\/\/[^\s]+@github\.com/g, "https://[redacted]@github.com"));
  process.exit(1);
}
if (!existsSync(join(target, "posts"))) throw new Error("Content repository must contain a posts/ directory");
