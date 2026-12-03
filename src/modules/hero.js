const createCrudRouter = require('../utils/crud');
const { bodySchemas } = require('../middlewares/validate');

module.exports = createCrudRouter({
  model: 'heroSlide',
  primaryKey: 'id_hero_slide',
  writableColumns: [
    'judul',
    'deskripsi_singkat',
    'gambar',
    'urutan',
    'aktif',
  ],
  searchColumn: 'judul',
  defaultOrder: { column: 'urutan', ascending: true },
  label: 'Slide Hero',
  inputSchema: bodySchemas.hero,
});
