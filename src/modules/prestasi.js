const { z } = require('zod');
const optionalAuth = require('../middlewares/optionalAuth');
const createCrudRouter = require('../utils/crud');
const { bodySchemas } = require('../middlewares/validate');

const statusError = 'status harus salah satu dari: draf, terbit';

module.exports = createCrudRouter({
  model: 'prestasi',
  primaryKey: 'id_prestasi',
  writableColumns: [
    'nama_prestasi',
    'tingkat',
    'penyelenggara',
    'tanggal',
    'deskripsi',
    'foto',
    'status',
  ],
  dateColumns: ['tanggal'],
  searchColumn: 'nama_prestasi',
  defaultOrder: { column: 'id_prestasi', ascending: false },
  queryFields: { status: z.string().optional() },
  statusFilter: { values: ['draf', 'terbit'], error: statusError },
  getMiddleware: optionalAuth,
  readRoles: ['admin_hima'],
  applyListFilters(req) {
    if (!req.user) {
      return { status: 'terbit' };
    }
    return req.validatedQuery.status
      ? { status: req.validatedQuery.status }
      : undefined;
  },
  applyDetailFilters(req) {
    return req.user ? undefined : { status: 'terbit' };
  },
  label: 'Prestasi',
  inputSchema: bodySchemas.prestasi,
});