require('dotenv').config();

const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { createClient } = require('@supabase/supabase-js');
const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/utils/admin-password');
const { assertAdminTokenSecret } = require('../src/utils/admin-token');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENV_FILE = path.resolve(__dirname, '../.env');

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} wajib diatur di backend/.env`);
  return value;
}

function ensureAdminTokenSecret() {
  const configuredSecret = process.env.ADMIN_JWT_SECRET;
  if (configuredSecret && !configuredSecret.startsWith('REPLACE_WITH_')) {
    assertAdminTokenSecret();
    return;
  }

  const secret = randomBytes(32).toString('hex');
  const contents = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '';
  const lines = contents.split(/\r?\n/);
  const secretLine = lines.findIndex((line) =>
    /^\s*(?:export\s+)?ADMIN_JWT_SECRET\s*=/.test(line),
  );
  const setting = `ADMIN_JWT_SECRET=${secret}`;

  if (secretLine >= 0) {
    lines[secretLine] = setting;
  } else {
    if (lines[lines.length - 1] === '') lines.pop();
    lines.push(setting);
  }

  const newline = contents.includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(ENV_FILE, lines.join(newline), { encoding: 'utf8', mode: 0o600 });
  process.env.ADMIN_JWT_SECRET = secret;
  assertAdminTokenSecret();
  console.log('ADMIN_JWT_SECRET dibuat dan disimpan di backend/.env.');
}

async function main() {
  const [himaEmail, tokrafEmail] = process.argv.slice(2);
  if (
    !EMAIL_PATTERN.test(himaEmail || '') ||
    !EMAIL_PATTERN.test(tokrafEmail || '') ||
    himaEmail.toLowerCase() === tokrafEmail.toLowerCase()
  ) {
    throw new Error('Gunakan: npm run admin:provision -- <EMAIL_HIMA> <EMAIL_TOKRAF>');
  }

  const admins = [
    {
      email: himaEmail.trim().toLowerCase(),
      username: requiredEnv('USERNAME_HIMA').trim().toLowerCase(),
      nama: 'Admin HIMATIKA',
      role: 'admin_hima',
      password: requiredEnv('ADMIN_HIMA_PASSWORD'),
    },
    {
      email: tokrafEmail.trim().toLowerCase(),
      username: requiredEnv('USERNAME_TOKRAF').trim().toLowerCase(),
      nama: 'Admin TOKRAF',
      role: 'admin_ekraf',
      password: requiredEnv('ADMIN_TOKRAF_PASSWORD'),
    },
  ];

  if (
    !admins[0].username ||
    !admins[1].username ||
    admins[0].username === admins[1].username ||
    admins[0].email === admins[1].email
  ) {
    throw new Error('Username dan email admin harus terisi serta berbeda');
  }

  requiredEnv('SUPABASE_URL');
  requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
  ensureAdminTokenSecret();

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const prisma = new PrismaClient();

  try {
    const linkedAdmins = await Promise.all(
      admins.map(async (admin) => {
        const user = await findOrCreateAuthUser(supabase, admin.email, admin.nama);

        return {
          ...admin,
          userId: user.id,
          email: user.email,
          password_hash: await hashPassword(admin.password),
        };
      }),
    );

    await prisma.$transaction(
      linkedAdmins.map((admin) =>
        prisma.admin.upsert({
          where: { user_id: admin.userId },
          create: {
            user_id: admin.userId,
            username: admin.username,
            nama: admin.nama,
            email: admin.email,
            role: admin.role,
            password_hash: admin.password_hash,
          },
          update: {
            username: admin.username,
            nama: admin.nama,
            email: admin.email,
            role: admin.role,
            password_hash: admin.password_hash,
          },
        }),
      ),
    );

    console.log('Dua admin berhasil ditautkan; kata sandi tersimpan sebagai hash.');
  } finally {
    await prisma.$disconnect();
  }
}

async function findOrCreateAuthUser(supabase, email, displayName) {
  const perPage = 1000;
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) {
      const reason = error.code || error.status || 'unknown';
      throw new Error(`Daftar user Supabase Auth gagal dibaca (${reason})`);
    }

    const existing = data.users.find((user) => user.email?.toLowerCase() === email);
    if (existing) return existing;
    if (data.users.length < perPage) break;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: randomBytes(32).toString('base64url'),
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (error || !data.user) {
    const reason = error?.code || error?.status || 'unknown';
    throw new Error(`Akun Auth ${displayName} gagal dibuat (${reason})`);
  }

  return data.user;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
