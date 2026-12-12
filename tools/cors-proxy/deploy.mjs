#!/usr/bin/env node
/**
 * 把 worker.js 部署到 Cloudflare Pages（advanced mode `_worker.js`）。
 *
 * 凭证只从环境变量读取，不写进仓库：
 *   CLOUDFLARE_ACCOUNT_ID   账户 ID
 *   CLOUDFLARE_API_TOKEN    API Token（需要 Cloudflare Pages: Edit）
 *   PROJECT_NAME            可选，默认 sca-cors-proxy
 *   PRODUCTION_BRANCH       可选，默认 main
 *
 * 用法：node tools/cors-proxy/deploy.mjs
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://api.cloudflare.com/client/v4";
const PROJECT = process.env.PROJECT_NAME || "sca-cors-proxy";
const BRANCH = process.env.PRODUCTION_BRANCH || "main";
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;

if (!ACCOUNT || !TOKEN) {
    console.error("缺少 CLOUDFLARE_ACCOUNT_ID 或 CLOUDFLARE_API_TOKEN 环境变量");
    process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, "worker.mjs"));

async function api(path, init = {}) {
    const response = await fetch(API + path, {
        ...init,
        headers: { Authorization: `Bearer ${TOKEN}`, ...(init.headers || {}) },
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || body?.success === false) {
        const error = new Error(`${init.method || "GET"} ${path} -> ${response.status}`);
        error.status = response.status;
        error.errors = body?.errors;
        throw error;
    }
    return body.result;
}

async function ensureProject() {
    try {
        await api(`/accounts/${ACCOUNT}/pages/projects/${PROJECT}`);
        return;
    } catch (error) {
        const missing = error.status === 404;
        const exists = JSON.stringify(error.errors || "").toLowerCase().includes("already exists");
        if (!missing && !exists) throw error;
        if (exists) return;
    }

    await api(`/accounts/${ACCOUNT}/pages/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: PROJECT, production_branch: BRANCH }),
    });
    console.log(`created project: ${PROJECT}`);
}

async function deploy() {
    const hash = createHash("md5").update(source).digest("hex");
    const form = new FormData();
    form.append("manifest", JSON.stringify({ "_worker.js": hash }));
    form.append("branch", BRANCH);
    form.append("_worker.js", new Blob([source], { type: "application/javascript+module" }), "_worker.js");

    const deployment = await api(`/accounts/${ACCOUNT}/pages/projects/${PROJECT}/deployments`, {
        method: "POST",
        body: form,
    });
    console.log(`deployed: ${deployment.id} (${deployment.environment})`);
    console.log(`preview:  ${deployment.url}`);
    console.log(`use:      https://${PROJECT}.pages.dev/?url={url}`);
}

await ensureProject();
await deploy();
