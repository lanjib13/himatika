const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function getPagination(query = {}) {
  const errors = {};
  const page = query.page === undefined ? DEFAULT_PAGE : Number(query.page);
  const limit = query.limit === undefined ? DEFAULT_LIMIT : Number(query.limit);

  if (!Number.isInteger(page) || page < 1) {
    errors.page = 'page harus berupa bilangan bulat minimal 1';
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    errors.limit = `limit harus berupa bilangan bulat antara 1 dan ${MAX_LIMIT}`;
  }

  if (Object.keys(errors).length > 0) {
    const error = new Error('Parameter paginasi tidak valid');
    error.statusCode = 422;
    error.errors = errors;
    throw error;
  }

  const from = (page - 1) * limit;

  return {
    page,
    limit,
    from,
    to: from + limit - 1,
  };
}

function getPaginationMetadata(page, limit, totalData) {
  return {
    page,
    limit,
    total_data: totalData,
    total_pages: Math.ceil(totalData / limit),
  };
}

module.exports = {
  getPagination,
  getPaginationMetadata,
};