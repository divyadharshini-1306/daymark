/**
 * Consistent JSON response helpers for all Daymark REST endpoints.
 */
function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = null } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, message = 'Internal server error', details = null } = {}) {
  const payload = {
    success: false,
    message,
  };
  if (details) payload.details = details;
  return res.status(statusCode).json(payload);
}

module.exports = { sendSuccess, sendError };
