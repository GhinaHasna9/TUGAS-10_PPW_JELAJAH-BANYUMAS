import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { VisitPlansController } from './visit-plans.controller';
import { VisitPlansService } from './visit-plans.service';

@Module({
  imports: [PrismaModule],
  controllers: [VisitPlansController],
  providers: [VisitPlansService],
})
export class VisitPlansModule {}
