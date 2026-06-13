// ─── STANDARDISED API RESPONSE HELPERS ───────────────────────────────────────
// Ensures consistent response shape across the entire API

/**
 * Send a successful response
 * @param {Object} res       - Express response object
 * @param {number} statusCode
 * @param {string} message
 * @param {*}      data      - Payload (object, array, or null)
 * @param {Object} [meta]    - Optional metadata (pagination, counts, etc.)
 */
exports.sendSuccess = (res, statusCode = 200, message = 'Success', data = null, meta = null) => {
  const response = { success: true, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return res.status(statusCode).json(response);
};

/**
 * Send a created (201) response
 */
exports.sendCreated = (res, message = 'Resource created successfully', data = null) => {
  return exports.sendSuccess(res, 201, message, data);
};

/**
 * Send an error response
 */
exports.sendError = (res, statusCode = 500, message = 'Internal server error', errors = null) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

/**
 * Send a 400 Bad Request
 */
exports.sendBadRequest = (res, message = 'Bad request', errors = null) => {
  return exports.sendError(res, 400, message, errors);
};

/**
 * Send a 401 Unauthorised
 */
exports.sendUnauthorized = (res, message = 'Not authenticated. Please log in.') => {
  return exports.sendError(res, 401, message);
};

/**
 * Send a 403 Forbidden
 */
exports.sendForbidden = (res, message = 'You are not authorised to perform this action.') => {
  return exports.sendError(res, 403, message);
};

/**
 * Send a 404 Not Found
 */
exports.sendNotFound = (res, resource = 'Resource') => {
  return exports.sendError(res, 404, `${resource} not found.`);
};

/**
 * Send a paginated list response
 * @param {Object} res
 * @param {Array}  data
 * @param {number} total       - Total matching documents
 * @param {number} page        - Current page
 * @param {number} limit       - Items per page
 * @param {string} [message]
 */
exports.sendPaginated = (res, data, total, page, limit, message = 'Data fetched successfully') => {
  return exports.sendSuccess(
    res,
    200,
    message,
    data,
    {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    }
  );
};