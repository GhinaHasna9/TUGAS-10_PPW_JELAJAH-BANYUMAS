import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VisitPlansService } from './visit-plans.service';

const example = {
  name: 'Liburan Akhir Pekan',
  destinationId: 'baturraden',
  destinationName: 'Lokawisata Baturraden',
  visitDate: '2027-01-20',
  participantCount: 2,
  isCompleted: false,
};

function createMockPrisma() {
  const rows: Array<{
    id: string;
    name: string;
    destinationId: string;
    destinationName: string;
    visitDate: string;
    participantCount: number;
    isCompleted: boolean;
    createdAt: Date;
  }> = [];

  return {
    visitPlan: {
      findFirst: jest.fn(async ({ where }) => {
        return (
          rows.find((row) => {
            const nameMatch =
              row.name.trim().toLowerCase() ===
              String(where.name.equals).trim().toLowerCase();
            const destMatch = row.destinationId === where.destinationId;
            const dateMatch = row.visitDate === where.visitDate;
            const notMatch = where.NOT?.id ? row.id !== where.NOT.id : true;
            return nameMatch && destMatch && dateMatch && notMatch;
          }) ?? null
        );
      }),
      create: jest.fn(async ({ data }) => {
        const record = {
          id: `plan-${rows.length + 1}`,
          name: data.name,
          destinationId: data.destinationId,
          destinationName: data.destinationName,
          visitDate: data.visitDate,
          participantCount: data.participantCount,
          isCompleted: data.isCompleted,
          createdAt: new Date('2026-12-08T00:00:00.000Z'),
        };
        rows.push(record);
        return record;
      }),
      findMany: jest.fn(async ({ where } = {}) => {
        return rows.filter((row) => {
          if (!where) return true;
          if (where.destinationId && row.destinationId !== where.destinationId) {
            return false;
          }
          if (
            typeof where.isCompleted === 'boolean' &&
            row.isCompleted !== where.isCompleted
          ) {
            return false;
          }
          if (
            where.name?.contains &&
            !row.name.toLowerCase().includes(where.name.contains.toLowerCase())
          ) {
            return false;
          }
          return true;
        });
      }),
      findUnique: jest.fn(async ({ where }) => {
        return rows.find((row) => row.id === where.id) ?? null;
      }),
      update: jest.fn(async ({ where, data }) => {
        const row = rows.find((item) => item.id === where.id);
        if (!row) return null;
        Object.assign(row, data);
        return row;
      }),
      delete: jest.fn(async ({ where }) => {
        const index = rows.findIndex((item) => item.id === where.id);
        const [removed] = rows.splice(index, 1);
        return removed;
      }),
      count: jest.fn(async ({ where } = {}) => {
        if (!where) return rows.length;
        return rows.filter((row) => row.isCompleted === where.isCompleted).length;
      }),
      aggregate: jest.fn(async () => ({
        _sum: {
          participantCount: rows.reduce(
            (sum, row) => sum + row.participantCount,
            0,
          ),
        },
      })),
      groupBy: jest.fn(async () => {
        const grouped = new Map<
          string,
          {
            destinationId: string;
            destinationName: string;
            planCount: number;
            participantCount: number;
          }
        >();
        for (const row of rows) {
          const existing = grouped.get(row.destinationId);
          if (existing) {
            existing.planCount += 1;
            existing.participantCount += row.participantCount;
          } else {
            grouped.set(row.destinationId, {
              destinationId: row.destinationId,
              destinationName: row.destinationName,
              planCount: 1,
              participantCount: row.participantCount,
            });
          }
        }
        return Array.from(grouped.values()).map((item) => ({
          destinationId: item.destinationId,
          destinationName: item.destinationName,
          _count: { id: item.planCount },
          _sum: { participantCount: item.participantCount },
        }));
      }),
    },
  } as unknown as PrismaService;
}

describe('VisitPlansService', () => {
  let service: VisitPlansService;

  beforeEach(() => {
    service = new VisitPlansService(createMockPrisma());
  });

  it('membuat dan mengambil daftar rencana', async () => {
    const saved = await service.create(example);
    expect(saved.id).toBeTruthy();
    await expect(service.findAll()).resolves.toHaveLength(1);
    await expect(service.findOne(saved.id)).resolves.toMatchObject({
      name: example.name,
    });
  });

  it('mengubah dan menghapus rencana', async () => {
    const saved = await service.create(example);
    await expect(
      service.update(saved.id, { participantCount: 5 }),
    ).resolves.toMatchObject({ participantCount: 5 });
    await expect(service.remove(saved.id)).resolves.toMatchObject({
      message: expect.stringContaining('berhasil'),
    });
    await expect(service.findAll()).resolves.toHaveLength(0);
  });

  it('menolak data duplikat dengan ConflictException', async () => {
    await service.create(example);
    await expect(service.create(example)).rejects.toThrow(ConflictException);
  });

  it('mengembalikan NotFoundException untuk ID tidak dikenal', async () => {
    await expect(service.findOne('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.remove('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('memfilter data dan menghitung statistik kunjungan', async () => {
    await service.create(example);
    await service.create({
      ...example,
      name: 'Wisata Curug',
      destinationId: 'curug-cipendok',
      destinationName: 'Curug Cipendok',
      participantCount: 4,
      isCompleted: true,
    });

    await expect(
      service.filter({ destinationId: 'curug-cipendok', isCompleted: 'true' }),
    ).resolves.toHaveLength(1);
    await expect(service.getStats()).resolves.toMatchObject({
      totalPlans: 2,
      completedPlans: 1,
      pendingPlans: 1,
      totalParticipants: 6,
    });
  });
});
