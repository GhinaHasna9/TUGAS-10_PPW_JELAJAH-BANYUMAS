import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { VisitPlansModule } from './visit-plans/visit-plans.module';

@Module({
  imports: [PrismaModule, VisitPlansModule],
})
export class AppModule {}
