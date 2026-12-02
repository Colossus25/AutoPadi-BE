import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "@/modules/auth/entities/user.entity";

export const ID_TYPES = ["nin", "drivers_license", "voters_card", "passport"] as const;
export type IdType = (typeof ID_TYPES)[number];

export type VerificationStatus = "verified" | "failed" | "error";

/**
 * One row per verification attempt (audit trail + retry limiting). The raw ID
 * number is never stored: only a masked form for display and a keyed hash used
 * to stop one document from badging several accounts.
 */
@Entity("identity_verifications")
@Index(["user_id", "created_at"])
export class IdentityVerification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  user_id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user?: User;

  @Column({ type: "varchar" })
  id_type: IdType;

  @Column({ type: "varchar" })
  id_number_masked: string;

  @Column({ type: "varchar" })
  id_number_hash: string;

  // verified: Prembly confirmed the ID and the name matched.
  // failed:   ID not found / invalid, or the name on the ID didn't match.
  // error:    Prembly unreachable or our account problem (key, balance). Not
  //           the user's fault, so it doesn't count toward the retry limit.
  @Column({ type: "varchar" })
  status: VerificationStatus;

  @Column({ type: "boolean", nullable: true })
  name_matched?: boolean | null;

  @Column({ type: "varchar", nullable: true })
  matched_name?: string | null;

  @Column({ type: "varchar", nullable: true })
  failure_reason?: string | null;

  @Column({ type: "varchar", nullable: true })
  provider_reference?: string | null;

  // From Prembly's billing_info. Null when Prembly didn't report one (provider
  // errors, or attempts made before billing was recorded).
  @Column({ type: "boolean", nullable: true })
  was_charged?: boolean | null;

  @Column({ type: "numeric", precision: 12, scale: 2, nullable: true })
  amount?: string | null;

  @Column({ type: "varchar", nullable: true })
  currency?: string | null;

  @CreateDateColumn({ type: "timestamp" })
  created_at: Date;
}
