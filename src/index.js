export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    try {
      if (url.pathname === "/api/test") {
        const result = await env.DB.prepare(
          "SELECT name FROM sqlite_master WHERE type='table'"
        ).all();

        return Response.json({
          success: true,
          database: "connected",
          tables: result.results
        }, { headers });
      }

      return env.ASSETS.fetch(request);
    } catch (error) {
      return Response.json({
        success: false,
        error: error.message
      }, { status: 500, headers });
    }
  }
};
