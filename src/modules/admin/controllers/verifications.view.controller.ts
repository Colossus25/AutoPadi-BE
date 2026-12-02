import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';

import { IdType, VerificationStatus } from '@/modules/verification/entities/identity-verification.entity';

import {
  AdminVerificationsService,
  ID_TYPES,
  VERIFICATION_STATUSES,
} from '../services/admin-verifications.service';
import { extractFlash } from '../util/flash';

/** GET /admin/verifications — log + counts of ID verification attempts. */
@Controller('admin/verifications')
export class VerificationsViewController {
  constructor(private readonly verifications: AdminVerificationsService) {}

  @Get()
  async index(
    @Req() req: Request & { user?: unknown },
    @Res() res: Response,
    @Query('page') pageRaw?: string,
    @Query('status') statusRaw?: string,
    @Query('id_type') idTypeRaw?: string,
  ) {
    const n = Number(pageRaw);
    const page = Number.isInteger(n) && n > 0 ? n : 1;
    const status = (VERIFICATION_STATUSES as readonly string[]).includes(statusRaw ?? '')
      ? (statusRaw as VerificationStatus)
      : null;
    const idType = (ID_TYPES as readonly string[]).includes(idTypeRaw ?? '') ? (idTypeRaw as IdType) : null;

    const [result, stats] = await Promise.all([
      this.verifications.list({ page, limit: 20, status, idType }),
      this.verifications.stats(),
    ]);

    return res.render('admin/verifications/index', {
      title: 'ID Verifications',
      active: 'verifications',
      admin: req.user,
      rows: result.rows,
      pagination: result,
      stats,
      statuses: VERIFICATION_STATUSES,
      idTypes: ID_TYPES,
      statusFilter: status,
      idTypeFilter: idType,
      flash: extractFlash(req),
    });
  }
}
