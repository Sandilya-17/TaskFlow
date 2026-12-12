const validate = (schema) => (req, res, next) => {
  try {
    const result = schema.parse(req.body);
    req.body = result;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = validate;
module.exports.validate = validate;
