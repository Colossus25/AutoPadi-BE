import { MigrationInterface, QueryRunner } from "typeorm";

export class IdentityVerificationBilling1777130000000 implements MigrationInterface {
    name = 'IdentityVerificationBilling1777130000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "identity_verifications" ADD "was_charged" boolean`);
        await queryRunner.query(`ALTER TABLE "identity_verifications" ADD "amount" numeric(12,2)`);
        await queryRunner.query(`ALTER TABLE "identity_verifications" ADD "currency" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "identity_verifications" DROP COLUMN "currency"`);
        await queryRunner.query(`ALTER TABLE "identity_verifications" DROP COLUMN "amount"`);
        await queryRunner.query(`ALTER TABLE "identity_verifications" DROP COLUMN "was_charged"`);
    }
}
