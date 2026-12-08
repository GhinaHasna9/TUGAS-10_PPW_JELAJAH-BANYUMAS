import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, VisitPlan as PrismaVisitPlan } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVisitPlanDto } from './dto/create-visit-plan.dto';
import { UpdateVisitPlanDto } from './dto/update-visit-plan.dto';
import { VisitPlan } from './entities/visit-plan.entity';

export interface VisitPlanFilterParams {
  destinationId?: string;
  isCompleted?: string;
  search?: string;
}

export interface VisitPlanStats {
  totalPlans: number;
  completedPlans: number;
  pendingPlans: number;
  totalParticipants: number;
  byDestination: Array<{
    destinationId: string;
    destinationName: string;
    planCount: number;
    participantCount: number;
  }>;
}

@Injectable()
export class VisitPlansService {
  constructor(private readonly prisma: PrismaService) {}

  private toEntity(record: PrismaVisitPlan): VisitPlan {
    return {
      id: record.id,
      name: record.name,
      destinationId: record.destinationId,
      destinationName: record.destinationName,
      visitDate: record.visitDate,
      participantCount: record.participantCount,
      isCompleted: record.isCompleted,
      createdAt: record.createdAt.toISOString(),
    };
  }

  private async ensureNoDuplicate(
    input: Pick<VisitPlan, 'name' | 'destinationId' | 'visitDate'>,
    exceptId?: string,
  ): Promise<void> {
    const duplicate = await this.prisma.visitPlan.findFirst({
      where: {
        name: {
          equals: input.name.trim(),
          mode: 'insensitive',
        },
        destinationId: input.destinationId,
        visitDate: input.visitDate,
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
    });
    if (duplicate) {
      throw new ConflictException(
        'Rencana dengan nama, destinasi, dan tanggal yang sama sudah ada.',
      );
    }
  }

  async create(dto: CreateVisitPlanDto): Promise<VisitPlan> {
    await this.ensureNoDuplicate(dto);
    const created = await this.prisma.visitPlan.create({
      data: {
        ...dto,
        name: dto.name.trim(),
      },
    });
    return this.toEntity(created);
  }

  async findAll(): Promise<VisitPlan[]> {
    const plans = await this.prisma.visitPlan.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return plans.map((plan) => this.toEntity(plan));
  }

  async findOne(id: string): Promise<VisitPlan> {
    const plan = await this.prisma.visitPlan.findUnique({
      where: { id },
    });
    if (!plan) {
      throw new NotFoundException(
        `Rencana kunjungan dengan ID ${id} tidak ditemukan.`,
      );
    }
    return this.toEntity(plan);
  }

  async update(id: string, dto: UpdateVisitPlanDto): Promise<VisitPlan> {
    const existing = await this.findOne(id);
    const nextName = dto.name !== undefined ? dto.name.trim() : existing.name;
    const nextDestinationId = dto.destinationId ?? existing.destinationId;
    const nextVisitDate = dto.visitDate ?? existing.visitDate;

    await this.ensureNoDuplicate(
      {
        name: nextName,
        destinationId: nextDestinationId,
        visitDate: nextVisitDate,
      },
      id,
    );

    const updated = await this.prisma.visitPlan.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.name !== undefined ? { name: nextName } : {}),
      },
    });
    return this.toEntity(updated);
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id);
    await this.prisma.visitPlan.delete({
      where: { id },
    });
    return { message: 'Rencana kunjungan berhasil dihapus.' };
  }

  async filter(params: VisitPlanFilterParams): Promise<VisitPlan[]> {
    const where: Prisma.VisitPlanWhereInput = {};

    if (params.destinationId?.trim()) {
      where.destinationId = params.destinationId.trim();
    }
    if (params.isCompleted === 'true' || params.isCompleted === 'false') {
      where.isCompleted = params.isCompleted === 'true';
    }
    if (params.search?.trim()) {
      where.name = {
        contains: params.search.trim(),
        mode: 'insensitive',
      };
    }

    const plans = await this.prisma.visitPlan.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });
    return plans.map((plan) => this.toEntity(plan));
  }

  async getStats(): Promise<VisitPlanStats> {
    const [totalPlans, completedPlans, participantAgg, byDestinationRaw] =
      await Promise.all([
        this.prisma.visitPlan.count(),
        this.prisma.visitPlan.count({ where: { isCompleted: true } }),
        this.prisma.visitPlan.aggregate({
          _sum: { participantCount: true },
        }),
        this.prisma.visitPlan.groupBy({
          by: ['destinationId', 'destinationName'],
          _count: { id: true },
          _sum: { participantCount: true },
          orderBy: { _count: { id: 'desc' } },
        }),
      ]);

    return {
      totalPlans,
      completedPlans,
      pendingPlans: totalPlans - completedPlans,
      totalParticipants: participantAgg._sum.participantCount ?? 0,
      byDestination: byDestinationRaw.map((row) => ({
        destinationId: row.destinationId,
        destinationName: row.destinationName,
        planCount: row._count.id,
        participantCount: row._sum.participantCount ?? 0,
      })),
    };
  }
}
