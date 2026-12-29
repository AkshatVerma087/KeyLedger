export const validate = (schema, source = "body") => (req, res, next) => {
    req.valid = schema.parse(req[source] ?? {});
    next();
};