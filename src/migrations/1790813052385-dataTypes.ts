import { MigrationInterface, QueryRunner } from 'typeorm';

export class DataTypes1790813052385 implements MigrationInterface {
  name = 'DataTypes1790813052385';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Banners" ADD "name" character varying(100) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxReadyTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxReadyTime" interval NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxDeliveryTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxDeliveryTime" interval NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxDeliveryTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxDeliveryTime" TIME NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" DROP COLUMN "approxReadyTime"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ServiceStatus" ADD "approxReadyTime" TIME NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "Banners" DROP COLUMN "name"`);
  }
}
