const DATE_ONLY_FIELDS = new Set([
  'tanggal',
  'tanggal_mulai',
  'tanggal_selesai',
  'tanggal_kegiatan',
]);

function serialize(value, field) {
  if (typeof value === 'bigint') {
    return Number(value);
  }
  if (Array.isArray(value)) {
    return value.map(serialize);
  }
  if (value instanceof Date) {
    return DATE_ONLY_FIELDS.has(field)
      ? value.toISOString().slice(0, 10)
      : value.toISOString();
  }
  if (value && typeof value === 'object') {
    if (typeof value.toNumber === 'function' && typeof value.toFixed === 'function') {
      return Number(value);
    }

    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, serialize(item, key)]),
    );
  }

  return value;
}

function successResponse(res, message, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: serialize(data),
  });
}

function paginatedResponse(res, message, data, pagination) {
  return res.status(200).json({
    success: true,
    message,
    data: serialize(data),
    pagination,
  });
}

function errorResponse(res, statusCode, message, errors = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}

module.exports = {
  successResponse,
  paginatedResponse,
  errorResponse,
  serialize,
};