require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const DIVISI = [
  {
    nama_divisi: 'PSDM',
    slug: 'psdm',
    deskripsi:
      'Pengembangan Sumber Daya Manusia: mengelola rekrutmen anggota, pelatihan, dan pengembangan kapasitas internal.',
  },
  {
    nama_divisi: 'Media & Publikasi',
    slug: 'media-publikasi',
    deskripsi:
      'Mengelola kanal media sosial, liputan kegiatan, dan publikasi informasi HIMATIKA.',
  },
  {
    nama_divisi: 'Humas',
    slug: 'humas',
    deskripsi:
      'Hubungan masyarakat, menjalin kerja sama eksternal, kemitraan, serta sponsor.',
  },
  {
    nama_divisi: 'Ekonomi Kreatif',
    slug: 'ekonomi-kreatif',
    deskripsi:
      'Mengelola TOKRAF Store, merchandise, dan pengembangan ekonomi kreatif mahasiswa.',
  },
  {
    nama_divisi: 'Riset & Keilmuan',
    slug: 'riset-keilmuan',
    deskripsi:
      'Mendorong riset, kajian keilmuan, kompetisi, dan pengembangan akademik anggota.',
  },
];

const ANGGOTA = [
  { nama: 'Ahmad Fauzi', divisi: 'PSDM', jabatan: 'Ketua', nim: '22010001', urutan: 1 },
  { nama: 'Siti Rahma', divisi: 'Media & Publikasi', jabatan: 'Wakil Ketua', nim: '22010002', urutan: 2 },
  { nama: 'Budi Santoso', divisi: 'Humas', jabatan: 'Sekretaris', nim: '21010003', urutan: 3 },
  { nama: 'Dewi Lestari', divisi: 'Ekonomi Kreatif', jabatan: 'Bendahara', nim: '22010004', urutan: 4 },
  { nama: 'Rizky Pratama', divisi: 'Riset & Keilmuan', jabatan: 'Ketua Divisi', nim: '22010005', urutan: 5 },
  { nama: 'Maya Anggraini', divisi: 'PSDM', jabatan: 'Anggota', nim: '22010006', urutan: 6 },
  { nama: 'Fajar Nugroho', divisi: 'Media & Publikasi', jabatan: 'Anggota', nim: '22010007', urutan: 7 },
  { nama: 'Laila Fitriani', divisi: 'Humas', jabatan: 'Anggota', nim: '21010008', urutan: 8 },
];

const PROKER = [
  {
    nama_proker: 'Sertifikasi & Pelatihan Soft Skill',
    divisi: 'PSDM',
    status: 'berjalan',
    deskripsi:
      'Pelatihan kepemimpinan, komunikasi, dan manajemen waktu bagi pengurus dan anggota baru.',
  },
  {
    nama_proker: 'HIMATIKA Hackathon 2026',
    divisi: 'Riset & Keilmuan',
    status: 'rencana',
    deskripsi:
      'Kompetisi pengembangan aplikasi 24 jam untuk mahasiswa Informatika dengan tema solusi digital.',
  },
  {
    nama_proker: 'Seminar Nasional AI & Data',
    divisi: 'Riset & Keilmuan',
    status: 'berjalan',
    deskripsi:
      'Seminar bersama praktisi industri membahas tren kecerdasan buatan, data science, dan peluang karier.',
  },
  {
    nama_proker: 'Informatika Mengabdi',
    divisi: 'Humas',
    status: 'rencana',
    deskripsi:
      'Pelatihan literasi digital dasar untuk pelajar dan masyarakat sekitar kampus oleh relawan HIMATIKA.',
  },
  {
    nama_proker: 'Media Campaign & Branding Semester Ini',
    divisi: 'Media & Publikasi',
    status: 'berjalan',
    deskripsi:
      'Kampanye konten terpadu untuk meningkatkan engagement dan awareness HIMATIKA di media sosial.',
  },
  {
    nama_proker: 'Produksi Merchandise TOKRAF',
    divisi: 'Ekonomi Kreatif',
    status: 'selesai',
    deskripsi:
      'Produksi dan peluncuran merchandise resmi HIMATIKA mulai dari perancangan hingga distribusi.',
  },
];

const BERITA = [
  {
    judul: 'HIMATIKA Sukses Gelar Open House 2026',
    slug: 'open-house-2026',
    status: 'terbit',
    isi:
      'Open House HIMATIKA 2026 berlangsung meriah. Ratusan mahasiswa baru hadir mengenal divisi, program kerja, serta berkesempatan mendaftar menjadi anggota.',
  },
  {
    judul: 'Pengumuman Struktur Kepengurusan Periode Baru',
    slug: 'pengumuman-struktur-periode-baru',
    status: 'terbit',
    isi:
      'Bersamaan dengan selesainya masa kepengurusan, HIMATIKA mengumumkan struktur kepengurusan periode baru yang telah melalui proses seleksi.',
  },
];

const GALERI = [
  {
    judul: 'Pembukaan Kegiatan OKK 2026',
    deskripsi: 'Dokumentasi pembukaan Orientasi Keakraban Kampus 2026 oleh HIMATIKA.',
    gambar: '/images/galeri/okk-2026.jpg',
    teks_alt: 'Pembukaan OKK 2026',
  },
  {
    judul: 'Workshop Desain Grafis',
    deskripsi: 'Workshop desain grafis bersama komunitas kreatif mahasiswa.',
    gambar: '/images/galeri/workshop-desain.jpg',
    teks_alt: 'Workshop Desain Grafis',
  },
];

const PRESTASI = [
  {
    nama_prestasi: 'Juara 1 Line Following Robot Contest',
    tingkat: 'Nasional',
    penyelenggara: 'Kontes Robot Indonesia',
    status: 'terbit',
    deskripsi: 'Tim robotika HIMATIKA meraih juara pertama pada kategori line follower.',
  },
  {
    nama_prestasi: 'Juara 2 Competitive Programming',
    tingkat: 'Regional',
    penyelenggara: 'Programming Contest Regional',
    status: 'terbit',
    deskripsi: 'Perwakilan HIMATIKA meraih juara kedua pada kompetisi pemrograman tingkat regional.',
  },
];

async function main() {
  const profilCount = await prisma.profil.count();
  if (profilCount > 0 && !process.argv.includes('--force')) {
    console.log('Database sudah berisi data. Lewatkan seed (gunakan npm run db:seed -- --force untuk mengulang).');
    return;
  }

  await prisma.$transaction(async (tx) => {
    // Profil
    await tx.profil.upsert({
      where: { id_profil: 1 },
      update: {},
      create: {
        nama_organisasi: 'HIMATIKA',
        deskripsi:
          'Himpunan Mahasiswa Informatika adalah organisasi kemahasiswaan yang menjadi wadah bagi mahasiswa Informatika untuk berkarya, berkolaborasi, dan bertumbuh.',
        sejarah:
          'HIMATIKA berdiri sebagai wadah pengembangan diri mahasiswa Informatika, menyelenggarakan berbagai program kerja, pelatihan, serta kompetisi yang berdampak.',
        visi:
          'Menjadi himpunan yang unggul, inovatif, dan kolaboratif dalam membangun ekosistem teknologi informasi di lingkungan kampus dan masyarakat.',
        misi:
          'Mengembangkan kompetensi akademik dan non-akademik anggota. Menyelenggarakan program kerja yang berdampak dan berkelanjutan. Menjadi jembatan aspirasi mahasiswa kepada program studi dan fakultas.',
      },
    });

    // Divisi
    const divisiMap = new Map();
    for (const d of DIVISI) {
      const divisi = await tx.divisi.upsert({
        where: { slug: d.slug },
        update: {},
        create: d,
      });
      divisiMap.set(d.nama_divisi, divisi);
    }

    // Anggota
    for (const a of ANGGOTA) {
      const divisi = divisiMap.get(a.divisi);
      await tx.anggota.create({
        data: {
          nama: a.nama,
          jabatan: a.jabatan,
          nim: a.nim,
          urutan: a.urutan,
          id_divisi: divisi.id_divisi,
        },
      });
    }

    // Proker
    for (const p of PROKER) {
      const divisi = divisiMap.get(p.divisi);
      await tx.proker.create({
        data: {
          nama_proker: p.nama_proker,
          deskripsi: p.deskripsi,
          status: p.status,
          tanggal_mulai: new Date('2026-03-01'),
          tanggal_selesai: new Date('2026-11-30'),
          id_divisi: divisi.id_divisi,
        },
      });
    }

    // Berita
    for (const b of BERITA) {
      await tx.berita.upsert({
        where: { slug: b.slug },
        update: {},
        create: { ...b, tanggal: new Date('2026-09-12') },
      });
    }

    // Galeri
    await tx.galeri.createMany({
      data: GALERI.map((g, i) => ({
        ...g,
        tanggal_kegiatan: new Date(`2026-0${i + 1}-15`),
      })),
      skipDuplicates: true,
    });

    // Prestasi
    for (const p of PRESTASI) {
      await tx.prestasi.create({
        data: { ...p, tanggal: new Date('2026-08-20') },
      });
    }
  });

  console.log('Seed selesai.');
  console.log(`Profil: ${await prisma.profil.count()}`);
  console.log(`Divisi: ${await prisma.divisi.count()}`);
  console.log(`Anggota: ${await prisma.anggota.count()}`);
  console.log(`Proker: ${await prisma.proker.count()}`);
  console.log(`Berita: ${await prisma.berita.count()}`);
  console.log(`Galeri: ${await prisma.galeri.count()}`);
  console.log(`Prestasi: ${await prisma.prestasi.count()}`);
}

main()
  .catch((e) => {
    console.error('FATAL:', e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
