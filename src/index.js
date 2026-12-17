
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
      "Content-Type": "application/json"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (url.pathname === "/health") {
      return json({
        success: true,
        status: "online",
        machine: "Studio Video AI"
      });
    }

    if (!env.GITHUB_TOKEN) {
      return json({
        success: false,
        message: "GITHUB_TOKEN belum dipasang"
      }, 500);
    }

    if (!env.APP_SECRET ||
        request.headers.get("Authorization") !==
        `Bearer ${env.APP_SECRET}`) {
      return json({
        success: false,
        message: "Akses ditolak"
      }, 401);
    }

    const headers = {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2026-03-10"
    };

    if (url.pathname === "/api/dispatch" &&
        request.method === "POST") {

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
        return json({
          success: false,
          message: "Gagal menjalankan GitHub Actions",
          details: await response.text()
        }, response.status);
      }

      return json({
        success: true,
        message: "Perintah render berhasil dikirim ke GitHub"
      });
    }

    if (url.pathname === "/api/status" &&
        request.method === "GET") {

      const response = await fetch(
        `https://api.github.com/repos/${OWNER}/${REPO}/actions/runs?per_page=5`,
        { headers }
      );

      const data = await response.json();

      if (!response.ok) {
        return json({
          success: false,
          message: "Gagal mengambil status workflow"
        }, response.status);
      }

      return json({
        success: true,
        runs: (data.workflow_runs || []).map(run => ({
          id: run.id,
          status: run.status,
          conclusion: run.conclusion,
          created_at: run.created_at,
          url: run.html_url
        }))
      });
    }

    return json({
      success: false,
      message: "Endpoint tidak ditemukan"
    }, 404);
  }
};
