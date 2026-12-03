const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const {
  optionalRoles,
  requireRoles,
} = require('../middlewares/authorization');
const {
  bodySchemas,
  validateBody,
  validateParams,
  validateQuery,
  coercedPositiveInteger,
} = require('../middlewares/validate');
const {
  errorResponse,
  successResponse,
  paginatedResponse,
} = require('../utils/response');

const router = express.Router();
const TOKRAF_ADMINS = ['admin_hima', 'admin_ekraf'];

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

/* ------------------------------------------------------------------ *
 *  Mapping bentuk kaya (kontrak frontend) <-> kolom database
 * ------------------------------------------------------------------ */

function serializeCategory(row) {
  return {
    id_kategori: Number(row.id_kategori),
    nama: row.nama_kategori,
    slug: row.slug,
    urutan: row.urutan,
  };
}

function serializeProduct(row) {
  return {
    id_produk: Number(row.id_produk),
    nama: row.nama_produk,
    slug: row.slug,
    deskripsi: row.deskripsi,
    foto: row.foto,
    id_kategori: row.id_kategori != null ? Number(row.id_kategori) : null,
    kategori: row.kategori ? serializeCategory(row.kategori) : null,
    price_tiers: row.harga_berjenjang || [],
    variants: row.varian || [],
    status: row.aktif ? 'terbit' : 'draf',
    created_at: row.created_at ? row.created_at.toISOString() : undefined,
    updated_at: row.updated_at ? row.updated_at.toISOString() : undefined,
  };
}

function productToDb(body) {
  const tiers = Array.isArray(body.price_tiers) ? body.price_tiers : [];
  const basePrice = tiers.length
    ? Math.min(...tiers.map((tier) => tier.unit_price))
    : 0;
  return {
    id_kategori: body.id_kategori != null ? BigInt(body.id_kategori) : null,
    nama_produk: body.nama.trim(),
    slug: body.slug.trim(),
    deskripsi: body.deskripsi?.trim() || null,
    foto: body.foto?.trim() || null,
    harga_dasar: basePrice,
    varian: Array.isArray(body.variants) ? body.variants : [],
    harga_berjenjang: tiers,
    aktif: body.status === 'terbit',
  };
}

const productQuerySchema = z.object({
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
    .default(100),
  search: z.string().optional(),
  kategori: coercedPositiveInteger.optional(),
});

const categoryQuerySchema = z.object({
  page: z.coerce.number().int().safe().min(1).default(1),
  limit: z.coerce.number().int().safe().min(1).max(100).default(100),
  search: z.string().optional(),
});

const paramsSchema = z.object({ id: coercedPositiveInteger });

function buildProductWhere(req) {
  const where = {};
  const { search, kategori } = req.validatedQuery;
  if (search) {
    where.nama_produk = { contains: search, mode: 'insensitive' };
  }
  if (kategori !== undefined) {
    where.id_kategori = BigInt(kategori);
  }
  if (!req.user) {
    where.aktif = true;
  }
  return where;
}

const productInclude = { kategori: true };

/* ------------------------------------------------------------------ *
 *  Produk
 * ------------------------------------------------------------------ */

router.get(
  '/products',
  optionalRoles(TOKRAF_ADMINS),
  validateQuery(productQuerySchema),
  asyncRoute(async (req, res) => {
    const { page, limit, search } = req.validatedQuery;
    const where = buildProductWhere(req);
    const skip = (page - 1) * limit;
    const [rows, totalData] = await Promise.all([
      prisma.tokrafProduk.findMany({
        where,
        include: productInclude,
        orderBy: { id_produk: 'desc' },
        skip,
        take: limit,
      }),
      prisma.tokrafProduk.count({ where }),
    ]);
    return paginatedResponse(
      res,
      'Daftar Produk TOKRAF berhasil ditampilkan',
      rows.map(serializeProduct),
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
  '/products',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateBody(bodySchemas.tokrafProduk),
  asyncRoute(async (req, res) => {
    const created = await prisma.tokrafProduk.create({
      data: productToDb(req.validatedBody),
      include: productInclude,
    });
    return successResponse(
      res,
      'Produk TOKRAF berhasil ditambahkan',
      serializeProduct(created),
      201,
    );
  }),
);

router.get(
  '/products/:id',
  optionalRoles(TOKRAF_ADMINS),
  validateParams(paramsSchema),
  asyncRoute(async (req, res) => {
    const where = { id_produk: BigInt(req.validatedParams.id) };
    if (!req.user) where.aktif = true;
    const row = await prisma.tokrafProduk.findFirst({
      where,
      include: productInclude,
    });
    if (!row) {
      return errorResponse(res, 404, 'Produk TOKRAF tidak ditemukan');
    }
    return successResponse(
      res,
      'Detail Produk TOKRAF berhasil ditampilkan',
      serializeProduct(row),
    );
  }),
);

router.put(
  '/products/:id',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateParams(paramsSchema),
  validateBody(bodySchemas.tokrafProduk),
  asyncRoute(async (req, res) => {
    const updated = await prisma.tokrafProduk.update({
      where: { id_produk: BigInt(req.validatedParams.id) },
      data: productToDb(req.validatedBody),
      include: productInclude,
    });
    return successResponse(
      res,
      'Produk TOKRAF berhasil diperbarui',
      serializeProduct(updated),
    );
  }),
);

router.delete(
  '/products/:id',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateParams(paramsSchema),
  asyncRoute(async (req, res) => {
    await prisma.tokrafProduk.delete({
      where: { id_produk: BigInt(req.validatedParams.id) },
    });
    return res.status(200).json({
      success: true,
      message: 'Produk TOKRAF berhasil dihapus',
    });
  }),
);

/* ------------------------------------------------------------------ *
 *  Kategori
 * ------------------------------------------------------------------ */

router.get(
  '/categories',
  optionalRoles(TOKRAF_ADMINS),
  validateQuery(categoryQuerySchema),
  asyncRoute(async (req, res) => {
    const { page, limit, search } = req.validatedQuery;
    const where = {};
    if (search) {
      where.nama_kategori = { contains: search, mode: 'insensitive' };
    }
    const skip = (page - 1) * limit;
    const [rows, totalData] = await Promise.all([
      prisma.tokrafKategori.findMany({
        where,
        orderBy: { urutan: 'asc' },
        skip,
        take: limit,
      }),
      prisma.tokrafKategori.count({ where }),
    ]);
    return paginatedResponse(
      res,
      'Daftar Kategori TOKRAF berhasil ditampilkan',
      rows.map(serializeCategory),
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
  '/categories',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateBody(bodySchemas.tokrafKategori),
  asyncRoute(async (req, res) => {
    const body = req.validatedBody;
    const created = await prisma.tokrafKategori.create({
      data: {
        nama_kategori: body.nama.trim(),
        slug: body.slug.trim(),
        urutan: body.urutan,
      },
    });
    return successResponse(
      res,
      'Kategori TOKRAF berhasil ditambahkan',
      serializeCategory(created),
      201,
    );
  }),
);

router.put(
  '/categories/:id',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateParams(paramsSchema),
  validateBody(bodySchemas.tokrafKategori),
  asyncRoute(async (req, res) => {
    const body = req.validatedBody;
    const updated = await prisma.tokrafKategori.update({
      where: { id_kategori: BigInt(req.validatedParams.id) },
      data: {
        nama_kategori: body.nama.trim(),
        slug: body.slug.trim(),
        urutan: body.urutan,
      },
    });
    return successResponse(
      res,
      'Kategori TOKRAF berhasil diperbarui',
      serializeCategory(updated),
    );
  }),
);

router.delete(
  '/categories/:id',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateParams(paramsSchema),
  asyncRoute(async (req, res) => {
    await prisma.tokrafKategori.delete({
      where: { id_kategori: BigInt(req.validatedParams.id) },
    });
    return res.status(200).json({
      success: true,
      message: 'Kategori TOKRAF berhasil dihapus',
    });
  }),
);

/* ------------------------------------------------------------------ *
 *  Estimasi harga
 * ------------------------------------------------------------------ */

router.post(
  '/estimate',
  optionalRoles(TOKRAF_ADMINS),
  validateBody(bodySchemas.tokrafEstimasi),
  asyncRoute(async (req, res) => {
    const { id_produk, jumlah, varian: pilihanVarian } = req.validatedBody;
    const product = await prisma.tokrafProduk.findUnique({
      where: { id_produk: BigInt(id_produk) },
      select: {
        id_produk: true,
        nama_produk: true,
        aktif: true,
        harga_dasar: true,
        varian: true,
        harga_berjenjang: true,
      },
    });
    if (!product || (!product.aktif && !req.user)) {
      return errorResponse(res, 404, 'Produk TOKRAF tidak ditemukan');
    }

    const variants = Array.isArray(product.varian) ? product.varian : [];
    const selectedVariants = {};
    for (const variant of variants) {
      const selectedOption = pilihanVarian[variant.name];
      if (variant.required) {
        const valid = variant.options?.some((option) => option.value === selectedOption);
        if (!valid) {
          return errorResponse(res, 422, 'Validasi data gagal', {
            [`varian.${variant.name}`]: [
              'Pilih salah satu opsi varian produk yang tersedia',
            ],
          });
        }
      }
      if (selectedOption !== undefined) {
        selectedVariants[variant.name] = selectedOption;
      }
    }
    const unexpectedVariant = Object.keys(pilihanVarian).find(
      (name) => !variants.some((variant) => variant.name === name),
    );
    if (unexpectedVariant) {
      return errorResponse(res, 422, 'Validasi data gagal', {
        [`varian.${unexpectedVariant}`]: ['Varian produk tidak tersedia'],
      });
    }

    const tiers = Array.isArray(product.harga_berjenjang)
      ? product.harga_berjenjang
      : [];
    const priceTier = tiers
      .filter((tier) => tier.min_quantity <= jumlah)
      .sort((left, right) => right.min_quantity - left.min_quantity)[0];
    const baseUnitPrice = Number(priceTier?.unit_price ?? product.harga_dasar);
    let adjustments = 0;
    for (const variant of variants) {
      const option = variant.options?.find(
        (candidate) => candidate.value === pilihanVarian[variant.name],
      );
      adjustments += option?.price_adjustment ?? 0;
    }
    const unitPrice = baseUnitPrice + adjustments;
    const totalCents = Math.round(unitPrice * 100) * jumlah;

    if (!Number.isSafeInteger(totalCents)) {
      return errorResponse(res, 422, 'Estimasi harga di luar batas yang didukung');
    }

    return successResponse(res, 'Estimasi harga TOKRAF berhasil dihitung', {
      id_produk: product.id_produk,
      nama_produk: product.nama_produk,
      jumlah,
      varian: selectedVariants,
      harga_satuan: unitPrice,
      total_estimasi: totalCents / 100,
      catatan: 'Harga bersifat estimasi. Harga final dikonfirmasi admin TOKRAF.',
    });
  }),
);

/* ------------------------------------------------------------------ *
 *  Profil toko (kontrak frontend: /profile)
 * ------------------------------------------------------------------ */

function profileToDb(body) {
  return {
    nama_toko: body.nama_toko.trim(),
    nomor_whatsapp: body.whatsapp_number.replace(/^\+/, ''),
    deskripsi: body.deskripsi?.trim() || null,
    kontak: body.kontak?.trim() || null,
  };
}

function serializeProfile(row) {
  return {
    nama_toko: row.nama_toko,
    deskripsi: row.deskripsi || '',
    whatsapp_number: row.nomor_whatsapp,
    kontak: row.kontak,
    updated_at: row.updated_at ? row.updated_at.toISOString() : undefined,
  };
}

router.get('/profile', asyncRoute(async (req, res) => {
  const data = await prisma.tokrafProfilToko.findUnique({ where: { id: 1 } });
  if (!data) {
    return errorResponse(res, 404, 'Profil toko TOKRAF belum diatur');
  }
  return successResponse(res, 'Profil toko TOKRAF berhasil ditampilkan', serializeProfile(data));
}));

router.put(
  '/profile',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateBody(bodySchemas.tokrafProfilToko),
  asyncRoute(async (req, res) => {
    const data = await prisma.tokrafProfilToko.upsert({
      where: { id: 1 },
      create: { id: 1, ...profileToDb(req.validatedBody) },
      update: profileToDb(req.validatedBody),
    });
    return successResponse(res, 'Profil toko TOKRAF berhasil diperbarui', serializeProfile(data));
  }),
);

router.put(
  '/store-profile',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateBody(bodySchemas.tokrafProfilToko),
  asyncRoute(async (req, res) => {
    const data = await prisma.tokrafProfilToko.upsert({
      where: { id: 1 },
      create: { id: 1, ...profileToDb(req.validatedBody) },
      update: profileToDb(req.validatedBody),
    });
    return successResponse(res, 'Profil toko TOKRAF berhasil diperbarui', serializeProfile(data));
  }),
);

router.get(
  '/dashboard/summary',
  auth,
  requireRoles(TOKRAF_ADMINS),
  asyncRoute(async (req, res) => {
    const [productsCount, categoriesCount] = await Promise.all([
      prisma.tokrafProduk.count(),
      prisma.tokrafKategori.count(),
    ]);
    return successResponse(res, 'Ringkasan TOKRAF berhasil ditampilkan', {
      total_produk: productsCount,
      total_kategori: categoriesCount,
    });
  }),
);

module.exports = router;
