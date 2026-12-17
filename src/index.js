
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return Response.json({
        success: true,
        message: "Studio Video AI Worker aktif",
        machine: "ready"
      });
    }

    if (url.pathname === "/health") {
      return Response.json({
        success: true,
        status: "online"
      });
    }

    return Response.json({
      success: false,
      message: "Endpoint tidak ditemukan"
    }, { status: 404 });
  }
};
