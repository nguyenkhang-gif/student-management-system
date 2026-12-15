// Dữ liệu mẫu để thử ở máy local: 10 sinh viên, 10 giảng viên.
// Chạy: npx tsx prisma/seed-dev.ts
import 'dotenv/config';
import { hash } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const PASSWORD = 'password123';
const COUNT = 10;

const databaseUrl = process.env.DATABASE_URL;
// Mật khẩu ở trên ai đọc code cũng biết, nên không bao giờ chạy ngoài máy local
if (
  !databaseUrl ||
  !['localhost', '127.0.0.1'].includes(new URL(databaseUrl).hostname)
) {
  throw new Error('seed-dev chỉ chạy với database trên localhost');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main() {
  const passwordHash = await hash(PASSWORD);
  // Chạy lại thì đưa tài khoản mẫu về mật khẩu ban đầu
  const account = { passwordHash, mustChangePassword: false, disabled: false };

  await prisma.$transaction(
    Array.from({ length: COUNT }, (_, i) => {
      const no = String(i + 1).padStart(2, '0');
      const student = `student${no}@seed.test`;
      const lecturer = `lecturer${no}@seed.test`;

      return [
        prisma.user.upsert({
          where: { email: student },
          update: account,
          create: {
            ...account,
            email: student,
            role: 'STUDENT',
            student: {
              create: { studentCode: `SEED-SV${no}`, name: `Sinh viên ${no}` },
            },
          },
        }),
        prisma.user.upsert({
          where: { email: lecturer },
          update: account,
          create: {
            ...account,
            email: lecturer,
            role: 'LECTURER',
            lecturer: {
              create: {
                lecturerCode: `SEED-GV${no}`,
                name: `Giảng viên ${no}`,
              },
            },
          },
        }),
      ];
    }).flat(),
  );

  console.log(`Đã có ${COUNT} sinh viên và ${COUNT} giảng viên mẫu`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
