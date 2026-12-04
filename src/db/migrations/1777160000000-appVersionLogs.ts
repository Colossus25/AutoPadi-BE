import { MigrationInterface, QueryRunner } from "typeorm";

export class AppVersionLogs1777160000000 implements MigrationInterface {
    name = 'AppVersionLogs1777160000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "app_version_logs" ("id" SERIAL NOT NULL, "platform" character varying NOT NULL, "version" character varying NOT NULL, "previous_version" character varying, "note" text, "admin_id" integer NOT NULL, "admin_name" character varying NOT NULL, "admin_email" character varying NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_app_version_logs_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_app_version_logs_platform_id" ON "app_version_logs" ("platform", "id")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_app_version_logs_platform_id"`);
        await queryRunner.query(`DROP TABLE "app_version_logs"`);
    }
}
