import { MigrationInterface, QueryRunner } from 'typeorm';

export class DataTypesFix1790813669022 implements MigrationInterface {
  name = 'DataTypesFix1790813669022';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxReadyTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxReadyTime" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxDeliveryTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxDeliveryTime" integer NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxDeliveryTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxDeliveryTime" interval NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxReadyTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxReadyTime" interval NOT NULL`,
    );
  }
}
