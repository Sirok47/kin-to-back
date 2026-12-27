import { MigrationInterface, QueryRunner } from 'typeorm';

export class Orders1790004304081 implements MigrationInterface {
  name = 'Orders1790004304081';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "OrderedDishes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" uuid NOT NULL, "dishId" uuid NOT NULL, "count" integer NOT NULL, CONSTRAINT "PK_85ea0b64b77ae1baf1c430fec34" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "Orders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "state" character varying NOT NULL, "externalId" uuid, "deliveryTimeLimit" TIMESTAMP WITH TIME ZONE NOT NULL, "address" character varying NOT NULL, "accurateAddress" character varying, "comment" character varying, "changeAmount" integer, CONSTRAINT "PK_ce8e3c4d56e47ff9c8189c26213" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "Payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" character varying NOT NULL, "isPaid" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_50c3077812277d7b8c68c54d61a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "OrderedDishes" ADD CONSTRAINT "FK_160dd96cc4d8f4600086ef4b803" FOREIGN KEY ("orderId") REFERENCES "Orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "OrderedDishes" ADD CONSTRAINT "FK_2ad1a628db265248318bdc81dda" FOREIGN KEY ("dishId") REFERENCES "Dishes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "Orders" ADD CONSTRAINT "FK_cc257418e0228f05a8d7dcc5553" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Orders" DROP CONSTRAINT "FK_cc257418e0228f05a8d7dcc5553"`,
    );
    await queryRunner.query(
      `ALTER TABLE "OrderedDishes" DROP CONSTRAINT "FK_2ad1a628db265248318bdc81dda"`,
    );
    await queryRunner.query(
      `ALTER TABLE "OrderedDishes" DROP CONSTRAINT "FK_160dd96cc4d8f4600086ef4b803"`,
    );
    await queryRunner.query(`DROP TABLE "Payments"`);
    await queryRunner.query(`DROP TABLE "Orders"`);
    await queryRunner.query(`DROP TABLE "OrderedDishes"`);
  }
}
