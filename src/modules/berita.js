const { z } = require('zod');
const optionalAuth = require('../middlewares/optionalAuth');
const { bodySchemas } = require('../middlewares/validate');
const createCrudRouter = require('../utils/crud');

const statusError = 'status harus salah satu dari: draf, terbit';

function filterPublishedForPublic(req) {
  if (!req.user) {
    return { status: 'terbit' };
  }
  if (req.validatedQuery.status) {
    return { status: req.validatedQuery.status };
  }
  return undefined;
}

module.exports = createCrudRouter({
  model: 'berita',
  primaryKey: 'id_berita',
  writableColumns: [
    'judul',
    'slug',
    'isi',
    'gambar_sampul',
    'tanggal',
    'status',
  ],
  dateColumns: ['tanggal'],
  searchColumn: 'judul',
  orders: [
    {
      column: 'tanggal',
      options: { ascending: false, nullsFirst: false },
    },
    { column: 'created_at', options: { ascending: false } },
  ],
  queryFields: { status: z.string().optional() },
  statusFilter: { values: ['draf', 'terbit'], error: statusError },
  getMiddleware: optionalAuth,
  readRoles: ['admin_hima'],
  applyListFilters: filterPublishedForPublic,
  applyDetailFilters(req) {
    return req.user ? undefined : { status: 'terbit' };
  },
  createdBy: 'created_by',
  label: 'Berita',
  inputSchema: bodySchemas.berita,
});