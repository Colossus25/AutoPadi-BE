import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  ID_TYPES,
  IdentityVerification,
  IdType,
  VerificationStatus,
} from '@/modules/verification/entities/identity-verification.entity';

export const VERIFICATION_STATUSES = ['verified', 'failed', 'error'] as const;
export { ID_TYPES };

/**
 * Read-only log of ID verification attempts, for reconciling against
 * Prembly's billing. "Billable" counts verified + failed: those are calls that
 * reached Prembly and got an answer. "error" rows are outages / our own key or
 * wallet problems and are normally not charged.
 */
@Injectable()
export class AdminVerificationsService {
  constructor(
    @InjectRepository(IdentityVerification)
    private readonly rows: Repository<IdentityVerification>,
  ) {}

  async list(opts: { page: number; limit: number; status?: VerificationStatus | null; idType?: IdType | null }) {
    const { page, limit, status, idType } = opts;
    const qb = this.rows
      .createQueryBuilder('v')
      .leftJoinAndSelect('v.user', 'u')
      .orderBy('v.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    if (status) qb.andWhere('v.status = :status', { status });
    if (idType) qb.andWhere('v.id_type = :idType', { idType });

    const [list, total] = await qb.getManyAndCount();
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      rows: list,
      total,
      page,
      limit,
      totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
      prevPage: Math.max(1, page - 1),
      nextPage: Math.min(totalPages, page + 1),
    };
  }

  async stats() {
    const raw = await this.rows
      .createQueryBuilder('v')
      .select('COUNT(*)', 'total')
      .addSelect(`COUNT(*) FILTER (WHERE v.status = 'verified')`, 'verified')
      .addSelect(`COUNT(*) FILTER (WHERE v.status = 'failed')`, 'failed')
      .addSelect(`COUNT(*) FILTER (WHERE v.status = 'error')`, 'errors')
      .addSelect(`COUNT(*) FILTER (WHERE v.status != 'error')`, 'billable')
      .addSelect(
        `COUNT(*) FILTER (WHERE v.status != 'error' AND v.created_at >= date_trunc('month', now()))`,
        'billable_month',
      )
      .addSelect(`COALESCE(SUM(v.amount), 0)`, 'spend')
      .addSelect(
        `COALESCE(SUM(v.amount) FILTER (WHERE v.created_at >= date_trunc('month', now())), 0)`,
        'spend_month',
      )
      .getRawOne();

    const byType = await this.rows
      .createQueryBuilder('v')
      .select('v.id_type', 'id_type')
      .addSelect('COUNT(*)', 'n')
      .where(`v.status != 'error'`)
      .groupBy('v.id_type')
      .getRawMany<{ id_type: string; n: string }>();

    const num = (v: unknown) => Number(v ?? 0);
    return {
      total: num(raw.total),
      verified: num(raw.verified),
      failed: num(raw.failed),
      errors: num(raw.errors),
      billable: num(raw.billable),
      billableMonth: num(raw.billable_month),
      spend: num(raw.spend),
      spendMonth: num(raw.spend_month),
      byType: Object.fromEntries(byType.map((r) => [r.id_type, num(r.n)])),
    };
  }
}
