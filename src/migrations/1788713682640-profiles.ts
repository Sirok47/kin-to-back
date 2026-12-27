import { MigrationInterface, QueryRunner } from 'typeorm';

export class Profiles1788713682640 implements MigrationInterface {
  name = 'Profiles1788713682640';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Dishes" ADD "prestoId" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "Dishes" DROP CONSTRAINT "PK_5073d41d0bd38689078f492ae69"`,
    );
    await queryRunner.query(`ALTER TABLE "Dishes" DROP COLUMN "id"`);
    await queryRunner.query(
      `ALTER TABLE "Dishes" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`,
    );
    await queryRunner.query(
      `ALTER TABLE "Dishes" ADD CONSTRAINT "PK_5073d41d0bd38689078f492ae69" PRIMARY KEY ("id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Dishes" DROP CONSTRAINT "PK_5073d41d0bd38689078f492ae69"`,
    );
    await queryRunner.query(`ALTER TABLE "Dishes" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "Dishes" ADD "id" SERIAL NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "Dishes" ADD CONSTRAINT "PK_5073d41d0bd38689078f492ae69" PRIMARY KEY ("id")`,
    );
    await queryRunner.query(`ALTER TABLE "Dishes" DROP COLUMN "prestoId"`);
  }
}
