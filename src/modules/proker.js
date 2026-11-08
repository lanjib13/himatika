const createCrudRouter = require('../utils/crud');
const { bodySchemas } = require('../middlewares/validate');

module.exports = createCrudRouter({
  model: 'proker',
  primaryKey: 'id_proker',
  writableColumns: [
    'id_divisi',
    'nama_proker',
    'deskripsi',
    'tanggal_mulai',
    'tanggal_selesai',
    'status',
  ],
  bigIntColumns: ['id_divisi'],
  dateColumns: ['tanggal_mulai', 'tanggal_selesai'],
  filters: { divisi: { query: 'divisi', column: 'id_divisi' } },
  defaultOrder: { column: 'id_proker', ascending: false },
  label: 'Program kerja',
  inputSchema: bodySchemas.proker,
});