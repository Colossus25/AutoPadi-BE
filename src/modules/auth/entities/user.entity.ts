import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  OneToMany,
  JoinColumn
} from "typeorm";
import { Notification } from "@/modules/notifications/entities/notification.entity";
import { UserRole } from "./user-role.entity";

@Entity({ name: "users" })
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  first_name?: string;

  @Column({ nullable: true })
  last_name?: string;

  @Column({ unique: true })
  email: string;

  @Column({ type: "varchar", nullable: true, select: false })
  password?: string | null;

  @Column({ nullable: true })
  user_type?: string;

  // Auth provider for this identity: "local" (email+password) or "google".
  @Column({ nullable: true })
  provider?: string;

  @Column({ type: "varchar", nullable: true, unique: true })
  google_id?: string | null;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  id_type?: string;

  @Column({ nullable: true })
  id_number?: string;

  @Column({ type: "text", nullable: true })
  id_image?: string | null;

  // Trust badge. "verified" once a Prembly check passed and the name on the ID
  // matched this account; "unverified" otherwise. Never required to use the app.
  @Column({ type: "varchar", default: "unverified" })
  identity_status: string;

  @Column({ type: "varchar", nullable: true })
  identity_verified_type?: string | null;

  @Column({ type: "timestamp", nullable: true })
  identity_verified_at?: Date | null;

  @Column({ nullable: true })
  address?: string;

  @Column({ nullable: true })
  landmark?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  state?: string;

  @Column({ type: "text", nullable: true })
  proof_of_address_image?: string | null;

  @Column({ nullable: true, type: "text" })
  profile_picture: string | null;

  @Column({ nullable: true, type: "text", select: false })
  remember_token?: string | null;

  @Column({ type: "timestamp", nullable: true })
  email_verified_at?: Date | null;

  @DeleteDateColumn({ type: "timestamp", nullable: true, select: false })
  deleted_at?: Date | null;

  @CreateDateColumn({ type: "timestamp" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamp" })
  updated_at!: Date;

  @OneToMany(() => Notification, (r) => r.user)
  @JoinColumn({ name: "user_id" })
  notifications: Notification[];

  @OneToMany(() => UserRole, (r) => r.user)
  roles?: UserRole[];
}
