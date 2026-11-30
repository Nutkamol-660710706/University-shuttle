import app from "../Backend/app.js";

export default function handleApi(request, response) {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);
  const apiPath = requestUrl.searchParams.get("__route");

  if (!apiPath) {
    return response.status(400).json({ error: "API route is required" });
  }

  requestUrl.searchParams.delete("__route");
  request.url = `/api/${apiPath}${requestUrl.search}`;
  return app(request, response);
}
