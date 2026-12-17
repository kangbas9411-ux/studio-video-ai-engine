
const OWNER = "kangbas9411-ux";
const REPO = "studio-video-ai-engine";
const BRANCH = "main";
const WORKFLOW = "render.yml";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

function githubHeaders(env) {
  return {
    "Accept": "application/vnd.github+json",
    "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
    "X-GitHub-Api-Version": "2022-11-28"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        success: true,
        status: "online",
        machine: "Studio Video AI",
        service: "Cloudflare Worker"
      });
    }

    if (!["GET", "POST"].includes(request.method)) {
      return json({
        success: false,
        message: "Metode tidak didukung"
      }, 405);
    }

    if (!env.GITHUB_TOKEN || !env.APP_SECRET) {
      return json({
        success: false,
        message: "Secret Cloudflare belum lengkap"
      }, 500);
    }

    const authorization = request.headers.get("Authorization");

    if (authorization !== `Bearer ${env.APP_SECRET}`) {
      return json({
        success: false,
        message: "Akses ditolak"
      }, 401);
    }

    const headers = githubHeaders(env);

    try {
      if (url.pathname === "/api/dispatch" && request.method === "POST") {
        const response = await fetch(
          `https://api.github.com/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
          {
            method: "POST",
            headers: {
              ...headers,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              ref: BRANCH
            })
          }
        );

        if (!response.ok) {
          const details = await response.text();

          return json({
            success: false,
            message: "Gagal menjalankan GitHub Actions",
            details: details.slice(0, 1500)
          }, response.status);
        }

        return json({
          success: true,
          message: "Perintah berhasil dikirim ke GitHub Actions",
          workflow: WORKFLOW,
          branch: BRANCH
        });
      }

      if (url.pathname === "/api/status" && request.method === "GET") {
        const response = await fetch(
          `https://api.github.com/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=5`,
          { headers }
        );

        const data = await response.json();

        if (!response.ok) {
          return json({
            success: false,
            message: "Gagal mengambil status GitHub Actions",
            details: data.message || "Kesalahan GitHub API"
          }, response.status);
        }

        return json({
          success: true,
          workflow: WORKFLOW,
          runs: (data.workflow_runs || []).map(run => ({
            id: run.id,
            status: run.status,
            conclusion: run.conclusion,
            created_at: run.created_at,
            updated_at: run.updated_at,
            url: run.html_url
          }))
        });
      }

      return json({
        success: false,
        message: "Endpoint tidak ditemukan"
      }, 404);

    } catch (error) {
      return json({
        success: false,
        message: "Terjadi kesalahan saat menghubungi GitHub",
        details: error.message
      }, 500);
    }
  }
};
