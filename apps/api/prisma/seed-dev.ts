// Dữ liệu mẫu để thử ở máy local: 10 sinh viên, 10 giảng viên, môn học và tiên quyết.
// Chạy: npx tsx prisma/seed-dev.ts
import 'dotenv/config';
import { hash } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const PASSWORD = 'password123';
const COUNT = 10;

// [mã, tên, tín chỉ, đang dùng]. CS199 ngừng dùng để thử lọc active.
const COURSES: [string, string, number, boolean][] = [
  ['CS101', 'Nhập môn lập trình', 3, true],
  ['CS102', 'Kỹ thuật lập trình', 3, true],
  ['CS201', 'Cấu trúc dữ liệu và giải thuật', 4, true],
  ['CS202', 'Cơ sở dữ liệu', 3, true],
  ['CS301', 'Phát triển ứng dụng web', 3, true],
  ['MA101', 'Giải tích 1', 4, true],
  ['MA102', 'Đại số tuyến tính', 3, true],
  ['CS199', 'Lập trình Pascal', 2, false],
];

// [môn, môn phải học trước]. Không được tạo vòng.
const PREREQUISITES: [string, string][] = [
  ['CS102', 'CS101'],
  ['CS201', 'CS102'],
  ['CS201', 'MA102'],
  ['CS202', 'CS101'],
  ['CS301', 'CS201'],
  ['CS301', 'CS202'],
  ['CS102', 'CS199'], // tiên quyết là môn ngừng dùng
];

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

  // Chạy lại thì đưa môn mẫu về đúng tên, tín chỉ, trạng thái ban đầu
  const courses = await prisma.$transaction(
    COURSES.map(([code, name, credits, active]) =>
      prisma.course.upsert({
        where: { code },
        update: { name, credits, active },
        create: { code, name, credits, active },
      }),
    ),
  );
  const idOf = new Map(courses.map((c) => [c.code, c.id]));

  await prisma.$transaction(
    PREREQUISITES.map(([course, prerequisite]) => {
      const key = {
        courseId: idOf.get(course)!,
        prerequisiteId: idOf.get(prerequisite)!,
      };
      return prisma.coursePrerequisite.upsert({
        where: { courseId_prerequisiteId: key },
        update: {},
        create: key,
      });
    }),
  );

  console.log(
    `Đã có ${COURSES.length} môn và ${PREREQUISITES.length} cặp tiên quyết mẫu`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
