const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const { optionalRoles, requireRoles } = require('../middlewares/authorization');
const {
  coercedPositiveInteger,
  validateBody,
  validateParams,
  validateQuery,
} = require('../middlewares/validate');
const {
  errorResponse,
  paginatedResponse,
  successResponse,
} = require('./response');

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function makeWhere(config, req, search) {
  const where = {};

  if (search && config.searchColumn) {
    where[config.searchColumn] = { contains: search, mode: 'insensitive' };
  }
  for (const filter of Object.values(config.filters || {})) {
    const value = req.validatedQuery[filter.query];
    if (value !== undefined) {
      where[filter.column] = BigInt(value);
    }
  }

  const customWhere = config.applyListFilters?.(req);
  if (customWhere) {
    where.AND = [...(where.AND || []), customWhere];
  }

  return where;
}

function getOrderBy(config) {
  return (config.orders || [config.defaultOrder]).map((order) => {
    if (order.options && order.options.nullsFirst !== undefined) {
      return {
        [order.column]: {
          sort: order.options.ascending === false ? 'desc' : 'asc',
          nulls: order.options.nullsFirst ? 'first' : 'last',
        },
      };
    }

    const ascending = order.options
      ? order.options.ascending !== false
      : order.ascending !== false;
    return { [order.column]: ascending ? 'asc' : 'desc' };
  });
}

function toDatabaseValues(body, config) {
  const values = {};
  for (const column of config.writableColumns) {
    if (!Object.prototype.hasOwnProperty.call(body, column)) {
      continue;
    }
    const value = body[column];
    if (value !== null && (config.bigIntColumns || []).includes(column)) {
      values[column] = BigInt(value);
    } else if (value !== null && (config.dateColumns || []).includes(column)) {
      values[column] = new Date(value);
    } else {
      values[column] = value;
    }
  }
  return values;
}

function createCrudRouter(config) {
  const router = express.Router();
  const queryShape = {
    page: z.coerce
      .number({ error: 'page harus berupa bilangan bulat' })
      .int({ error: 'page harus berupa bilangan bulat' })
      .safe({ error: 'page di luar batas yang didukung' })
      .min(1, { error: 'page minimal 1' })
      .default(1),
    limit: z.coerce
      .number({ error: 'limit harus berupa bilangan bulat' })
      .int({ error: 'limit harus berupa bilangan bulat' })
      .safe({ error: 'limit di luar batas yang didukung' })
      .min(1, { error: 'limit minimal 1' })
      .max(100, { error: 'limit maksimal 100' })
      .default(10),
    ...(config.queryFields || {}),
  };

  if (config.searchColumn) {
    queryShape.search = z
      .string({ error: 'search harus berupa teks' })
      .optional();
  }
  for (const filter of Object.values(config.filters || {})) {
    queryShape[filter.query] = coercedPositiveInteger.optional();
  }

  const querySchema = z.object(queryShape);
  const paramsSchema = z.object({ id: coercedPositiveInteger });

  router.get(
    '/',
    ...(config.getMiddleware
      ? [config.readRoles
          ? optionalRoles(config.readRoles)
          : config.getMiddleware]
      : []),
    validateQuery(querySchema),
    asyncRoute(async (req, res) => {
      const { page, limit, search } = req.validatedQuery;
      if (
        config.statusFilter &&
        req.user &&
        req.validatedQuery.status !== undefined &&
        !config.statusFilter.values.includes(req.validatedQuery.status)
      ) {
        return errorResponse(res, 422, 'Validasi data gagal', {
          status: [config.statusFilter.error],
        });
      }

      const skip = (page - 1) * limit;
      if (!Number.isSafeInteger(skip)) {
        return errorResponse(res, 422, 'Validasi data gagal', {
          page: ['Nomor halaman di luar batas yang didukung'],
        });
      }

      const where = makeWhere(config, req, search);
      const [data, totalData] = await Promise.all([
        prisma[config.model].findMany({
          where,
          orderBy: getOrderBy(config),
          skip,
          take: limit,
        }),
        prisma[config.model].count({ where }),
      ]);

      return paginatedResponse(
        res,
        `Daftar ${config.label} berhasil ditampilkan`,
        data,
        {
          page,
          limit,
          total_data: totalData,
          total_pages: Math.ceil(totalData / limit),
        },
      );
    }),
  );

  router.post(
    '/',
    auth,
    requireRoles(config.allowedRoles || ['admin_hima']),
    validateBody(config.inputSchema),
    asyncRoute(async (req, res) => {
      const data = toDatabaseValues(req.validatedBody, config);
      if (config.createdBy) {
        data[config.createdBy] = req.user.user_id;
      }

      const created = await prisma[config.model].create({ data });
      return successResponse(
        res,
        `${config.label} berhasil ditambahkan`,
        created,
        201,
      );
    }),
  );

  router.get(
    '/:id',
    ...(config.getMiddleware
      ? [config.readRoles
          ? optionalRoles(config.readRoles)
          : config.getMiddleware]
      : []),
    validateParams(paramsSchema),
    asyncRoute(async (req, res) => {
      const where = { [config.primaryKey]: BigInt(req.validatedParams.id) };
      const detailWhere = config.applyDetailFilters?.(req);
      if (detailWhere) {
        Object.assign(where, detailWhere);
      }

      const data = await prisma[config.model].findFirst({ where });
      if (!data) {
        return errorResponse(res, 404, `${config.label} tidak ditemukan`);
      }

      return successResponse(
        res,
        `Detail ${config.label} berhasil ditampilkan`,
        data,
      );
    }),
  );

  router.put(
    '/:id',
    auth,
    requireRoles(config.allowedRoles || ['admin_hima']),
    validateParams(paramsSchema),
    validateBody(config.inputSchema),
    asyncRoute(async (req, res) => {
      const data = await prisma[config.model].update({
        where: { [config.primaryKey]: BigInt(req.validatedParams.id) },
        data: toDatabaseValues(req.validatedBody, config),
      });

      return successResponse(res, `${config.label} berhasil diperbarui`, data);
    }),
  );

  router.delete(
    '/:id',
    auth,
    requireRoles(config.allowedRoles || ['admin_hima']),
    validateParams(paramsSchema),
    asyncRoute(async (req, res) => {
      await prisma[config.model].delete({
        where: { [config.primaryKey]: BigInt(req.validatedParams.id) },
      });

      return res.status(200).json({
        success: true,
        message: `${config.label} berhasil dihapus`,
      });
    }),
  );

  return router;
}

module.exports = createCrudRouter;
