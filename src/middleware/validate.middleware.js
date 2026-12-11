const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (parsed.body !== undefined) {
      req.body = parsed.body;
    }
    if (parsed.params !== undefined) {
      req.params = parsed.params;
    }
    if (parsed.query !== undefined) {
      req.query = parsed.query;
    }

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = validate;

