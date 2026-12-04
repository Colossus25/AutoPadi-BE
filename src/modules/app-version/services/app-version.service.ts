import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AppPlatform, AppVersionLog } from "../entities/app-version-log.entity";

// 1, 1.4, 1.4.2 or 1.4.2.17
const VERSION_PATTERN = /^\d{1,6}(\.\d{1,6}){0,3}$/;
const NOTE_MAX_LENGTH = 500;

@Injectable()
export class AppVersionService {
  constructor(
    @InjectRepository(AppVersionLog)
    private readonly logs: Repository<AppVersionLog>
  ) {}

  latest(platform: AppPlatform) {
    return this.logs.findOne({ where: { platform }, order: { id: "DESC" } });
  }

  /** Public shape for the mobile apps. A platform never set reads as null. */
  async getCurrent() {
    const [ios, android] = await Promise.all([
      this.latest(AppPlatform.IOS),
      this.latest(AppPlatform.ANDROID),
    ]);
    const present = (row: AppVersionLog | null) => ({
      version: row?.version ?? null,
      updated_at: row?.created_at ?? null,
    });
    return { ios: present(ios), android: present(android) };
  }

  async setVersion(
    input: { platform?: string; version?: string; note?: string },
    admin: { id: number; first_name?: string; last_name?: string; email: string }
  ) {
    const platform = input.platform as AppPlatform;
    if (!Object.values(AppPlatform).includes(platform)) {
      throw new BadRequestException("Unknown platform.");
    }
    const version = (input.version ?? "").trim();
    if (!VERSION_PATTERN.test(version)) {
      throw new BadRequestException("Version must be numbers separated by dots, e.g. 1.4.2.");
    }
    const note = (input.note ?? "").trim() || null;
    if (note && note.length > NOTE_MAX_LENGTH) {
      throw new BadRequestException(`Note must be ${NOTE_MAX_LENGTH} characters or fewer.`);
    }

    const current = await this.latest(platform);
    if (current?.version === version) {
      throw new BadRequestException(`${version} is already the current version.`);
    }

    const name = `${admin.first_name ?? ""} ${admin.last_name ?? ""}`.trim();
    return this.logs.save(
      this.logs.create({
        platform,
        version,
        previous_version: current?.version ?? null,
        note,
        admin_id: admin.id,
        admin_name: name || admin.email,
        admin_email: admin.email,
      })
    );
  }

  async listLogs(opts: { page: number; limit: number; platform?: AppPlatform | null }) {
    const { page, limit, platform } = opts;
    const [rows, total] = await this.logs.findAndCount({
      where: platform ? { platform } : {},
      order: { id: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      rows,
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
}
