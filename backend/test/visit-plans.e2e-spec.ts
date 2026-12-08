import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('VisitPlans HTTP API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = moduleRef.get(PrismaService);
    await prisma.visitPlan.deleteMany();
  });

  afterAll(async () => {
    await prisma.visitPlan.deleteMany();
    await app.close();
  });

  const sample = {
    name: 'Jalan-jalan Banyumas',
    destinationId: 'baturraden',
    destinationName: 'Lokawisata Baturraden',
    visitDate: '2027-01-20',
    participantCount: 2,
    isCompleted: false,
  };

  it('GET, POST, GET/:id, PATCH, DELETE, stats, filter, dan error handling', async () => {
    await request(app.getHttpServer()).get('/visit-plans').expect(200, []);

    const created = await request(app.getHttpServer())
      .post('/visit-plans')
      .send(sample)
      .expect(201);
    const id: string = created.body.id;
    expect(id).toBeTruthy();

    await request(app.getHttpServer()).get(`/visit-plans/${id}`).expect(200);
    await request(app.getHttpServer())
      .patch(`/visit-plans/${id}`)
      .send({ participantCount: 4, isCompleted: true })
      .expect(200)
      .expect((res) => {
        expect(res.body.participantCount).toBe(4);
        expect(res.body.isCompleted).toBe(true);
      });

    await request(app.getHttpServer())
      .get('/visit-plans/stats')
      .expect(200)
      .expect((res) => {
        expect(res.body.totalPlans).toBe(1);
        expect(res.body.completedPlans).toBe(1);
        expect(res.body.totalParticipants).toBe(4);
      });

    await request(app.getHttpServer())
      .get('/visit-plans/filter?destinationId=baturraden&isCompleted=true')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveLength(1);
        expect(res.body[0].id).toBe(id);
      });

    await request(app.getHttpServer())
      .post('/visit-plans')
      .send({ ...sample, isCompleted: true })
      .expect(409);
    await request(app.getHttpServer())
      .post('/visit-plans')
      .send({ ...sample, participantCount: 0 })
      .expect(400);
    await request(app.getHttpServer()).delete(`/visit-plans/${id}`).expect(200);
    await request(app.getHttpServer()).get(`/visit-plans/${id}`).expect(404);
  });
});
