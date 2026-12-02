import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, Logger } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { InjectRepository } from "@nestjs/typeorm";
import { createHmac } from "crypto";
import { MoreThan, Repository } from "typeorm";
import { appConfig } from "@/config";
import { User } from "@/modules/auth/entities/user.entity";
import { NotificationEvent } from "@/modules/notifications/notification-events";
import { IdentityVerification, IdType } from "../entities/identity-verification.entity";
import { SubmitVerificationDto } from "../dto/submit-verification.dto";
import { PremblyService } from "./prembly.service";

// Each Prembly call is billed, so cap real attempts (errors don't count).
const MAX_ATTEMPTS_PER_DAY = 5;

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(IdentityVerification) private readonly attempts: Repository<IdentityVerification>,
    private readonly prembly: PremblyService,
    private readonly events: EventEmitter2
  ) {}

  private normalize(s: string) {
    return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z\s'-]/g, " ").split(/[\s'-]+/).filter(Boolean);
  }

  /** First and last name must both appear among the given names. */
  private nameMatches(firstName: string, lastName: string, names: string[]) {
    const tokens = new Set(names.flatMap((n) => this.normalize(n)));
    const first = this.normalize(firstName);
    const last = this.normalize(lastName);
    return first.some((t) => tokens.has(t)) && last.some((t) => tokens.has(t));
  }

  private mask(n: string) {
    const v = n.toUpperCase();
    return v.length <= 4 ? "****" : `${"*".repeat(v.length - 4)}${v.slice(-4)}`;
  }

  private hash(type: IdType, n: string) {
    return createHmac("sha256", appConfig.JWT_SECRET ?? "").update(`${type}:${n.toUpperCase()}`).digest("hex");
  }

  private cleanName(s?: string | null) {
    return (s ?? "").replace(/[^A-Za-z\s'-]/g, "").trim();
  }

  async status(userId: number) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException("User not found.");
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const used = await this.countAttempts(userId, since);
    return {
      identity_status: user.identity_status,
      verified_type: user.identity_verified_type ?? null,
      verified_at: user.identity_verified_at ?? null,
      attempts_remaining: Math.max(0, MAX_ATTEMPTS_PER_DAY - used),
      sandbox: this.prembly.isSandbox,
    };
  }

  private countAttempts(userId: number, since: Date) {
    return this.attempts
      .createQueryBuilder("v")
      .where("v.user_id = :userId", { userId })
      .andWhere("v.created_at > :since", { since })
      .andWhere("v.status != 'error'")
      .getCount();
  }

  async submit(userId: number, dto: SubmitVerificationDto) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException("User not found.");
    if (user.identity_status === "verified") throw new ConflictException("Your identity is already verified.");

    // Names as on the ID: from the request, else the profile. New sign-ups
    // may not have a profile name yet, which is why they can be sent here.
    const firstName = this.cleanName(dto.first_name) || this.cleanName(user.first_name);
    const lastName = this.cleanName(dto.last_name) || this.cleanName(user.last_name);
    if (!firstName || !lastName) {
      throw new BadRequestException("First name and last name are required to verify your ID.");
    }

    // Where the account already has a name, the ID must be for that person.
    const profileFirst = this.cleanName(user.first_name);
    const profileLast = this.cleanName(user.last_name);
    const hasProfileName = !!profileFirst && !!profileLast;
    if (hasProfileName && !this.nameMatches(firstName, lastName, [profileFirst, profileLast])) {
      throw new BadRequestException("The name you entered doesn't match the name on your account.");
    }

    const used = await this.countAttempts(userId, new Date(Date.now() - 24 * 3600 * 1000));
    if (used >= MAX_ATTEMPTS_PER_DAY) {
      throw new HttpException("Too many verification attempts. Please try again tomorrow.", HttpStatus.TOO_MANY_REQUESTS);
    }

    const idType = dto.id_type;
    const number = dto.number.trim();
    const id_number_hash = this.hash(idType, number);
    const id_number_masked = this.mask(number);

    // Stop one document badging several accounts, before spending a paid call.
    const taken = await this.attempts.findOne({ where: { id_number_hash, status: "verified" } });
    if (taken && taken.user_id !== userId) {
      throw new ConflictException("This ID is already linked to another account.");
    }

    const base = { user_id: userId, id_type: idType, id_number_masked, id_number_hash };

    let result;
    try {
      result = await this.prembly.verify(idType, {
        number,
        first_name: firstName,
        last_name: lastName,
        state: dto.state,
        lga: dto.lga,
        nin: dto.nin,
        dob: dto.dob,
      });
    } catch (err) {
      await this.attempts.save(this.attempts.create({ ...base, status: "error", failure_reason: "provider_error" }));
      throw err;
    }

    const billing = {
      was_charged: result.billing.charged,
      amount: result.billing.amount != null ? result.billing.amount.toFixed(2) : null,
      currency: result.billing.currency,
    };

    // Sandbox returns one fixed sample person for every input, so a name match
    // is meaningless there; live always enforces it.
    const matched = result.found && (this.prembly.isSandbox || this.nameMatches(firstName, lastName, result.names));

    if (!result.found || !matched) {
      const reason = !result.found ? "not_found" : "name_mismatch";
      await this.attempts.save(
        this.attempts.create({ ...base, status: "failed", name_matched: result.found ? false : null, failure_reason: reason, provider_reference: result.reference, ...billing })
      );
      this.events.emit(NotificationEvent.IDENTITY_FAILED, { userId });
      throw new BadRequestException(
        !result.found
          ? "We couldn't verify that ID. Check the details and try again."
          : "The name on this ID doesn't match the name on your profile. Update your profile name to match your ID, then try again."
      );
    }

    try {
      await this.attempts.manager.transaction(async (m) => {
        await m.save(
          m.create(IdentityVerification, {
            ...base,
            status: "verified",
            name_matched: true,
            matched_name: result.names.join(" ").slice(0, 200) || null,
            provider_reference: result.reference,
            ...billing,
          })
        );
        await m.update(User, { id: userId }, {
          // Brand-new account with no name yet: adopt the verified one.
          ...(hasProfileName ? {} : { first_name: firstName, last_name: lastName }),
          identity_status: "verified",
          identity_verified_type: idType,
          identity_verified_at: new Date(),
          id_type: idType,
          id_number: id_number_masked,
        });
      });
    } catch (err: any) {
      // Unique index on verified hashes: lost a race with another account.
      if (err?.code === "23505") throw new ConflictException("This ID is already linked to another account.");
      throw err;
    }

    this.events.emit(NotificationEvent.IDENTITY_VERIFIED, { userId });
    return { message: "Your identity has been verified.", data: await this.status(userId) };
  }
}
