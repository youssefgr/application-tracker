import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateApplicationDto,
  UpdateApplicationDto,
} from '@tracker/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { ListApplicationsQuery } from './applications.schema';

const DEMO_USER_EMAIL = 'demo@tracker.local';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getDemoUser() {
    const user = await this.prisma.user.findUnique({
      where: { email: DEMO_USER_EMAIL },
    });

    if (!user) {
      throw new NotFoundException(
        `User ${DEMO_USER_EMAIL} not found. Run prisma/seed.ts first.`,
      );
    }

    return user;
  }

  async findAll(query: ListApplicationsQuery) {
    const user = await this.getDemoUser();

    return this.prisma.application.findMany({
      where: {
        userId: user.id,
        ...(query.status ? { status: query.status } : {}),
        ...(query.type ? { type: query.type } : {}),
        ...(query.q
          ? {
              OR: [
                { company: { contains: query.q, mode: 'insensitive' } },
                { roleTitle: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { appliedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const user = await this.getDemoUser();

    const application = await this.prisma.application.findFirst({
      where: { id, userId: user.id },
    });

    if (!application) {
      throw new NotFoundException(`Application ${id} not found.`);
    }

    return application;
  }

  async create(dto: CreateApplicationDto) {
    const user = await this.getDemoUser();

    return this.prisma.application.create({
      data: {
        ...dto,
        userId: user.id,
      },
    });
  }

  async update(id: string, dto: UpdateApplicationDto) {
    await this.findOne(id);

    return this.prisma.application.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.application.delete({
      where: { id },
    });
  }
}
