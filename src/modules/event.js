const { z } = require('zod');
const optionalAuth = require('../middlewares/optionalAuth');
const { bodySchemas } = require('../middlewares/validate');
const createCrudRouter = require('../utils/crud');

const statusError = 'status harus salah satu dari: draf, terbit';
const waktuError = 'waktu harus salah satu dari: mendatang, lalu';

function applyEventFilters(req) {
  const filters = [];
  if (!req.user) {
    filters.push({ status: 'terbit' });
  } else if (req.validatedQuery.status) {
    filters.push({ status: req.validatedQuery.status });
  }

  const { waktu } = req.validatedQuery;
  if (waktu) {
    const now = new Date();
    filters.push(
      waktu === 'mendatang'
        ? {
            OR: [
              { waktu_selesai: { gte: now } },
              { waktu_selesai: null, waktu_mulai: { gte: now } },
            ],
          }
        : {
            OR: [
              { waktu_selesai: { lt: now } },
              { waktu_selesai: null, waktu_mulai: { lt: now } },
            ],
          },
    );
  }

  return filters.length ? { AND: filters } : undefined;
}

module.exports = createCrudRouter({
  model: 'event',
  primaryKey: 'id_event',
  writableColumns: [
    'judul',
    'slug',
    'deskripsi',
    'gambar_sampul',
    'lokasi',
    'waktu_mulai',
    'waktu_selesai',
    'link_pendaftaran',
    'status',
  ],
  dateColumns: ['waktu_mulai', 'waktu_selesai'],
  searchColumn: 'judul',
  defaultOrder: { column: 'waktu_mulai', ascending: false },
  queryFields: {
    status: z.string().optional(),
    waktu: z
      .enum(['mendatang', 'lalu'], { error: waktuError })
      .optional(),
  },
  statusFilter: { values: ['draf', 'terbit'], error: statusError },
  getMiddleware: optionalAuth,
  readRoles: ['admin_hima'],
  applyListFilters: applyEventFilters,
  applyDetailFilters(req) {
    return req.user ? undefined : { status: 'terbit' };
  },
  createdBy: 'created_by',
  label: 'Event',
  inputSchema: bodySchemas.event,
});
