const config = require('../config');
const { fail } = require('../utils/response');

function notFoundHandler(_req, res) {
  return fail(res, 'API endpoint not found.', 404);
}

function errorHandler(err, _req, res, _next) {
  console.error('[API Error]', err);
  if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return fail(res, 'A record with this unique value already exists.', 409);
  }
  const status = err.status || err.statusCode || 500;
  const message = config.isProd && status === 500
    ? 'An internal server error occurred.'
    : (err.message || 'Internal server error');
  return fail(res, message, status);
}

module.exports = { notFoundHandler, errorHandler };
