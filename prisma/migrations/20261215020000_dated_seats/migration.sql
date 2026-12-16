-- AlterTable
ALTER TABLE "Teacher" ADD COLUMN "color" TEXT NOT NULL DEFAULT '#f954b3';
ALTER TABLE "Plan" ADD COLUMN "slots" INTEGER NOT NULL DEFAULT 1;
UPDATE "Plan" SET "slots" = 2 WHERE "classes" = 8;
ALTER TABLE "Reservation" ADD COLUMN "enrollment" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Seat" (
    "reservationId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "date" DATE NOT NULL,

    CONSTRAINT "Seat_pkey" PRIMARY KEY ("reservationId","classId","date")
);

-- Conserva las reservas previas: no tenian fecha de clase, se usa la de creacion.
INSERT INTO "Seat" ("reservationId", "classId", "date")
SELECT "id", "classId", "createdAt"::date FROM "Reservation";

-- DropForeignKey, DropIndex, DropColumn
ALTER TABLE "Reservation" DROP CONSTRAINT "Reservation_classId_fkey";
DROP INDEX "Reservation_classId_reservationStatus_idx";
ALTER TABLE "Reservation" DROP COLUMN "classId";

-- CreateIndex
CREATE INDEX "Seat_classId_date_idx" ON "Seat"("classId", "date");

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;