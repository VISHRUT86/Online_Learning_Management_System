const logger = (req, res, next) => {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  // Color codes for terminal output
  const colors = {
    GET: '\x1b[32m',    // green
    POST: '\x1b[33m',   // yellow
    PUT: '\x1b[34m',    // blue
    PATCH: '\x1b[36m',  // cyan
    DELETE: '\x1b[31m', // red
    reset: '\x1b[0m',
  };

  const statusColor = (code) => {
    if (code >= 500) return '\x1b[31m'; // red
    if (code >= 400) return '\x1b[33m'; // yellow
    if (code >= 300) return '\x1b[36m'; // cyan
    if (code >= 200) return '\x1b[32m'; // green
    return '\x1b[0m';
  };

  res.on('finish', () => {
    const duration = Date.now() - start;
    const methodColor = colors[req.method] || colors.reset;
    const sc = statusColor(res.statusCode);
    const userId = req.user?._id ? `[${req.user.role}:${req.user._id}]` : '[guest]';

    if (process.env.NODE_ENV !== 'test') {
      console.log(
        `${timestamp} ` +
        `${methodColor}${req.method}${colors.reset} ` +
        `${req.originalUrl} ` +
        `${sc}${res.statusCode}${colors.reset} ` +
        `${duration}ms ` +
        `${userId}`
      );
    }
  });

  next();
};

module.exports = logger;