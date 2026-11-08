const createCrudRouter = require('../utils/crud');
const { bodySchemas } = require('../middlewares/validate');

module.exports = createCrudRouter({
  model: 'galeri',
  primaryKey: 'id_galeri',
  writableColumns: [
    'judul',
    'deskripsi',
    'gambar',
    'teks_alt',
    'tanggal_kegiatan',
  ],
  dateColumns: ['tanggal_kegiatan'],
  searchColumn: 'judul',
  defaultOrder: { column: 'id_galeri', ascending: false },
  createdBy: 'created_by',
  label: 'Galeri',
  inputSchema: bodySchemas.galeri,
});