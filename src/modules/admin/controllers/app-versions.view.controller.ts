import { Body, Controller, Get, Post, Query, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';

import { AppPlatform } from '@/modules/app-version/entities/app-version-log.entity';
import { AppVersionService } from '@/modules/app-version/services/app-version.service';
import { SuperAdmin } from '@/modules/superadmin/entities/super-admin.entity';

import { AdminSettingsService } from '../services/admin-settings.service';
import { extractFlash, redirectWithFlash, errorMessage } from '../util/flash';

type AdminReq = Request & { user?: SuperAdmin };

const PATH = '/admin/app-versions';

/**
 * Mobile app versions.
 *   GET  /admin/app-versions  — current iOS/Android versions + change log
 *   POST /admin/app-versions  — set a platform's current version
 */
@Controller('admin/app-versions')
export class AppVersionsViewController {
  constructor(
    private readonly appVersions: AppVersionService,
    private readonly settings: AdminSettingsService,
  ) {}

  @Get()
  async index(
    @Req() req: AdminReq,
    @Res() res: Response,
    @Query('page') pageRaw?: string,
    @Query('platform') platformRaw?: string,
  ) {
    const n = Number(pageRaw);
    const page = Number.isInteger(n) && n > 0 ? n : 1;
    const platform = Object.values(AppPlatform).includes(platformRaw as AppPlatform)
      ? (platformRaw as AppPlatform)
      : null;

    const [current, logs] = await Promise.all([
      this.appVersions.getCurrent(),
      this.appVersions.listLogs({ page, limit: 20, platform }),
    ]);

    return res.render('admin/app-versions/index', {
      title: 'App Versions',
      active: 'app-versions',
      admin: req.user,
      current,
      logs: logs.rows,
      pagination: logs,
      platformFilter: platform,
      flash: extractFlash(req),
    });
  }

  @Post()
  async update(
    @Req() req: AdminReq,
    @Res() res: Response,
    @Body() body: { platform?: string; version?: string; note?: string },
  ) {
    try {
      // Read the live row so the log records the admin's real name and email.
      const me = await this.settings.getProfile(req.user!.id);
      const saved = await this.appVersions.setVersion(body, me);
      const label = saved.platform === AppPlatform.IOS ? 'iOS' : 'Android';
      return redirectWithFlash(res, PATH, 'success', `${label} version set to ${saved.version}.`);
    } catch (e) {
      return redirectWithFlash(res, PATH, 'error', errorMessage(e));
    }
  }
}
