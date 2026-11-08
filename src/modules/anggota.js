const createCrudRouter = require('../utils/crud');
const { bodySchemas } = require('../middlewares/validate');

module.exports = createCrudRouter({
  model: 'anggota',
  primaryKey: 'id_anggota',
  writableColumns: ['id_divisi', 'nama', 'jabatan', 'nim', 'foto', 'urutan'],
  bigIntColumns: ['id_divisi'],
  searchColumn: 'nama',
  filters: { divisi: { query: 'divisi', column: 'id_divisi' } },
  orders: [
    { column: 'urutan', options: { ascending: true } },
    { column: 'id_anggota', options: { ascending: false } },
  ],
  label: 'Anggota',
  inputSchema: bodySchemas.anggota,
});