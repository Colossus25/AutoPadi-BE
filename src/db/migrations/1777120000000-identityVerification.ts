import { MigrationInterface, QueryRunner } from "typeorm";

export class IdentityVerification1777120000000 implements MigrationInterface {
    name = 'IdentityVerification1777120000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "identity_status" character varying NOT NULL DEFAULT 'unverified'`);
        await queryRunner.query(`ALTER TABLE "users" ADD "identity_verified_type" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "identity_verified_at" TIMESTAMP`);

        await queryRunner.query(`CREATE TABLE "identity_verifications" (
            "id" SERIAL NOT NULL,
            "user_id" integer NOT NULL,
            "id_type" character varying NOT NULL,
            "id_number_masked" character varying NOT NULL,
            "id_number_hash" character varying NOT NULL,
            "status" character varying NOT NULL,
            "name_matched" boolean,
            "matched_name" character varying,
            "failure_reason" character varying,
            "provider_reference" character varying,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_identity_verifications" PRIMARY KEY ("id")
        )`);
        await queryRunner.query(`CREATE INDEX "IDX_identity_verifications_user" ON "identity_verifications" ("user_id", "created_at")`);
        // One verified account per ID document.
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_identity_verifications_verified_hash" ON "identity_verifications" ("id_number_hash") WHERE "status" = 'verified'`);
        await queryRunner.query(`ALTER TABLE "identity_verifications" ADD CONSTRAINT "FK_identity_verifications_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "identity_verifications" DROP CONSTRAINT "FK_identity_verifications_user"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_identity_verifications_verified_hash"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_identity_verifications_user"`);
        await queryRunner.query(`DROP TABLE "identity_verifications"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "identity_verified_at"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "identity_verified_type"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "identity_status"`);
    }
}
