import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

export enum AppPlatform {
  IOS = "ios",
  ANDROID = "android",
}

/**
 * Append-only history of mobile app versions. The current version of a platform
 * is its newest row, so rows are never updated or deleted.
 */
@Entity({ name: "app_version_logs" })
@Index("IDX_app_version_logs_platform_id", ["platform", "id"])
export class AppVersionLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar" })
  platform: AppPlatform;

  @Column({ type: "varchar" })
  version: string;

  @Column({ type: "varchar", nullable: true })
  previous_version: string | null;

  @Column({ type: "text", nullable: true })
  note: string | null;

  // Copied from the admin rather than related, so the history survives the
  // admin being removed (and doesn't block removing them).
  @Column({ type: "int" })
  admin_id: number;

  @Column({ type: "varchar" })
  admin_name: string;

  @Column({ type: "varchar" })
  admin_email: string;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;
}
