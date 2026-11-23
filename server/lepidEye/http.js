const {
  verifyLepidEyeCreatorToken
} = require("./access");
const {
  addLepidEyeRecord,
  mutateLepidEyeRecord
} = require("./repository");
async function handleRecordRequest(request, action) {
  try {
    const body = await request.json();
    if (!verifyLepidEyeCreatorToken(body.key ?? "")) return Response.json({
      error: "Unauthorized"
    }, {
      status: 401
    });
    const operation = action === "add" ? addLepidEyeRecord : mutateLepidEyeRecord;
    const result = operation({
      entity: body.entity,
      action: body.action,
      id: Number(body.id),
      payload: body.payload ?? {}
    });
    return Response.json({
      ok: true,
      result
    });
  } catch (error) {
    return Response.json({
      error: error instanceof Error ? error.message : "操作失败"
    }, {
      status: 400
    });
  }
}
module.exports = {
  handleRecordRequest
};
