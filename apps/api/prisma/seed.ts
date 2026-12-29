import {
  ApplicationStatus,
  ApplicationType,
  PrismaClient,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@tracker.local' },
    update: {},
    create: {
      email: 'demo@tracker.local',
      passwordHash: 'DEV_PLACEHOLDER_NOT_A_REAL_HASH',
      name: 'Demo User',
    },
  });

  const existingCount = await prisma.application.count({
    where: { userId: demoUser.id },
  });

  if (existingCount === 0) {
    await prisma.application.createMany({
      data: [
        {
          company: 'NovaTech',
          roleTitle: 'Junior Full-Stack Developer',
          type: ApplicationType.JOB,
          status: ApplicationStatus.INTERVIEW,
          url: 'https://example.com/jobs/novatech',
          salary: 38000,
          userId: demoUser.id,
        },
        {
          company: 'PixelForge',
          roleTitle: 'Unity / Mobile Developer',
          type: ApplicationType.JOB,
          status: ApplicationStatus.APPLIED,
          url: 'https://example.com/jobs/pixelforge',
          userId: demoUser.id,
        },
        {
          company: 'EPITA',
          roleTitle: 'MSc Software Engineering',
          type: ApplicationType.MASTER,
          status: ApplicationStatus.TO_APPLY,
          url: 'https://example.com/masters/epita',
          userId: demoUser.id,
        },
      ],
    });
  }

  const totalApps = await prisma.application.count({
    where: { userId: demoUser.id },
  });
  console.log(`Seed OK - User: ${demoUser.email}, Applications: ${totalApps}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
