-- CreateTable
CREATE TABLE "visit_plans" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "destination_id" VARCHAR(100) NOT NULL,
    "destination_name" VARCHAR(150) NOT NULL,
    "visit_date" VARCHAR(10) NOT NULL,
    "participant_count" INTEGER NOT NULL,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visit_plans_pkey" PRIMARY KEY ("id")
);
