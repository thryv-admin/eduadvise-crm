const notFound = (req, res, next) => {
  res.status(404).json({
    error: `Route ${req.originalUrl} not found.`,
    method: req.method
  });
};

module.exports = { notFound };
