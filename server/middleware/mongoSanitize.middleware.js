const sanitize = (value) => {
  if (value && typeof value === "object") {
    for (const key in value) {
      if (key.startsWith("$") || key.includes(".")) {
        delete value[key];
      } else {
        sanitize(value[key]);
      }
    }
  }
  return value;
};

const mongoSanitizeMiddleware = (req, res, next) => {
  if (req.body) sanitize(req.body);
  if (req.params) sanitize(req.params);
  if (req.query) sanitize(req.query);

  next();
};

module.exports = mongoSanitizeMiddleware;