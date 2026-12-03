import { MigrationInterface, QueryRunner } from "typeorm";

export class ProductAttributeLogo1777140000000 implements MigrationInterface {
    name = 'ProductAttributeLogo1777140000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_attributes" ADD "logo" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "product_attributes" DROP COLUMN "logo"`);
    }
}
