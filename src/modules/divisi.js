const createCrudRouter = require('../utils/crud');
const { bodySchemas } = require('../middlewares/validate');

module.exports = createCrudRouter({
  model: 'divisi',
  primaryKey: 'id_divisi',
  writableColumns: ['nama_divisi', 'deskripsi', 'slug'],
  searchColumn: 'nama_divisi',
  defaultOrder: { column: 'id_divisi', ascending: false },
  label: 'Divisi',
  inputSchema: bodySchemas.divisi,
});