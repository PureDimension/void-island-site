class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function respond(operation) {
  try {
    return Response.json(await operation());
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    }
    console.error("Content API failed", error);
    return Response.json({ error: { code: "INTERNAL_ERROR", message: "内容加载失败，请稍后重试。" } }, { status: 500 });
  }
}
module.exports = { ApiError, respond };
