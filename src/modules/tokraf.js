const express = require('express');
const prisma = require('../config/prisma');
const auth = require('../middlewares/auth');
const {
  optionalRoles,
  requireRoles,
} = require('../middlewares/authorization');
const { bodySchemas, validateBody } = require('../middlewares/validate');
const createCrudRouter = require('../utils/crud');
const { errorResponse, successResponse } = require('../utils/response');

const router = express.Router();
const TOKRAF_ADMINS = ['admin_hima', 'admin_ekraf'];
const estimateBody = validateBody(bodySchemas.tokrafEstimasi);

const categories = createCrudRouter({
  model: 'tokrafKategori',
  primaryKey: 'id_kategori',
  writableColumns: ['nama_kategori', 'slug', 'urutan'],
  searchColumn: 'nama_kategori',
  defaultOrder: { column: 'urutan', ascending: true },
  allowedRoles: TOKRAF_ADMINS,
  label: 'Kategori TOKRAF',
  inputSchema: bodySchemas.tokrafKategori,
});

const products = createCrudRouter({
  model: 'tokrafProduk',
  primaryKey: 'id_produk',
  writableColumns: [
    'id_kategori',
    'nama_produk',
    'slug',
    'deskripsi',
    'foto',
    'harga_dasar',
    'varian',
    'harga_berjenjang',
    'aktif',
  ],
  bigIntColumns: ['id_kategori'],
  searchColumn: 'nama_produk',
  filters: { kategori: { query: 'kategori', column: 'id_kategori' } },
  defaultOrder: { column: 'id_produk', ascending: false },
  getMiddleware: require('../middlewares/optionalAuth'),
  readRoles: TOKRAF_ADMINS,
  applyListFilters(req) {
    return req.user ? undefined : { aktif: true };
  },
  applyDetailFilters(req) {
    return req.user ? undefined : { aktif: true };
  },
  allowedRoles: TOKRAF_ADMINS,
  label: 'Produk TOKRAF',
  inputSchema: bodySchemas.tokrafProduk,
});

router.use('/categories', categories);
router.use('/products', products);

router.post(
  '/estimate',
  optionalRoles(TOKRAF_ADMINS),
  estimateBody,
  async (req, res, next) => {
    try {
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

      const selectedVariants = {};
      for (const variant of product.varian || []) {
        const selectedOption = pilihanVarian[variant.nama];
        if (!variant.opsi.includes(selectedOption)) {
          return errorResponse(res, 422, 'Validasi data gagal', {
            [`varian.${variant.nama}`]: [
              'Pilih salah satu opsi varian produk yang tersedia',
            ],
          });
        }
        selectedVariants[variant.nama] = selectedOption;
      }
      const unexpectedVariant = Object.keys(pilihanVarian).find(
        (name) => !(product.varian || []).some((variant) => variant.nama === name),
      );
      if (unexpectedVariant) {
        return errorResponse(res, 422, 'Validasi data gagal', {
          [`varian.${unexpectedVariant}`]: ['Varian produk tidak tersedia'],
        });
      }

      const priceTier = (product.harga_berjenjang || [])
        .filter((tier) => tier.minimum_jumlah <= jumlah)
        .sort((left, right) => right.minimum_jumlah - left.minimum_jumlah)[0];
      const unitPrice = Number(priceTier?.harga_satuan ?? product.harga_dasar);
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
    } catch (error) {
      return next(error);
    }
  },
);

router.get('/store-profile', async (req, res, next) => {
  try {
    const data = await prisma.tokrafProfilToko.findUnique({ where: { id: 1 } });
    if (!data) {
      return errorResponse(res, 404, 'Profil toko TOKRAF belum diatur');
    }

    return successResponse(res, 'Profil toko TOKRAF berhasil ditampilkan', data);
  } catch (error) {
    return next(error);
  }
});

router.put(
  '/store-profile',
  auth,
  requireRoles(TOKRAF_ADMINS),
  validateBody(bodySchemas.tokrafProfilToko),
  async (req, res, next) => {
    try {
      const data = await prisma.tokrafProfilToko.upsert({
        where: { id: 1 },
        create: { id: 1, ...req.validatedBody },
        update: req.validatedBody,
      });

      return successResponse(res, 'Profil toko TOKRAF berhasil diperbarui', data);
    } catch (error) {
      return next(error);
    }
  },
);

router.get('/dashboard/summary', auth, requireRoles(TOKRAF_ADMINS), async (req, res, next) => {
  try {
    const [productsCount, categoriesCount] = await Promise.all([
      prisma.tokrafProduk.count(),
      prisma.tokrafKategori.count(),
    ]);

    return successResponse(res, 'Ringkasan TOKRAF berhasil ditampilkan', {
      total_produk: productsCount,
      total_kategori: categoriesCount,
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
