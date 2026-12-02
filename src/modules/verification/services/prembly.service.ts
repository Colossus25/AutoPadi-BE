import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import axios, { AxiosInstance } from "axios";
import { appConfig } from "@/config";
import { IdType } from "../entities/identity-verification.entity";

export interface PremblyInput {
  number: string;
  first_name?: string; // drivers_license
  last_name?: string; // drivers_license, voters_card
  state?: string; // voters_card
  lga?: string; // voters_card
  nin?: string; // passport
  dob?: string; // passport (YYYY-MM-DD)
}

export interface PremblyResult {
  /** Prembly found the record (response_code 00 and not flagged NOT-VERIFIED). */
  found: boolean;
  reference: string | null;
  /** Name parts on the record, for matching against the account holder. */
  names: string[];
  /** What Prembly says this call cost (billing_info). Null fields if absent. */
  billing: { charged: boolean | null; amount: number | null; currency: string | null };
  /** Prembly's message, for server logs / failure reasons. Never contains the ID. */
  message: string;
}

const PATHS: Record<IdType, string> = {
  nin: "/api/v1/verification/api/nin/",
  drivers_license: "/api/v1/verification/api/drivers_license_ng/",
  voters_card: "/api/v1/verification/api/voters_card/",
  passport: "/api/v1/verification/api/passport/",
};

// Keys (lower-cased) that hold a person's name in the four responses.
const NAME_KEYS = new Set([
  "firstname", "first_name", "middlename", "middle_name", "surname", "lastname", "last_name", "fullname", "full_name",
  "currentfirstname", "currentmiddlename", "currentlastname",
]);

@Injectable()
export class PremblyService {
  private readonly logger = new Logger(PremblyService.name);
  private readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: appConfig.PREMBLY_BASE_URL,
      timeout: 30000,
      headers: { "Content-Type": "application/json", "X-API-Key": appConfig.PREMBLY_API_KEY ?? "" },
    });
  }

  get configured() {
    return !!appConfig.PREMBLY_API_KEY;
  }

  /** Sandbox keys return a fixed sample record whatever you send. */
  get isSandbox() {
    return (appConfig.PREMBLY_API_KEY ?? "").startsWith("test_sk_");
  }

  private body(type: IdType, i: PremblyInput) {
    switch (type) {
      case "nin":
        return { number_nin: i.number };
      case "drivers_license":
        return { number: i.number, first_name: i.first_name, last_name: i.last_name };
      case "voters_card":
        return { number: i.number, last_name: i.last_name, state: i.state, lga: i.lga };
      case "passport":
        return { number: i.number, nin: i.nin, dob: i.dob };
    }
  }

  async verify(type: IdType, input: PremblyInput): Promise<PremblyResult> {
    if (!this.configured) {
      throw new ServiceUnavailableException("ID verification is not available right now.");
    }

    let res;
    try {
      res = await this.client.post(PATHS[type], this.body(type, input), { validateStatus: () => true });
    } catch (err: any) {
      this.logger.error(`Prembly ${type} request failed: ${err?.code ?? err?.message}`);
      throw new ServiceUnavailableException("ID verification is temporarily unavailable. Please try again later.");
    }

    const payload = res.data ?? {};
    const code = String(payload.response_code ?? "");
    const message = String(payload.detail ?? payload.message ?? "");

    // Our side of the integration is broken (bad/unauthorised key, unfunded
    // wallet, org not yet approved for live) or Prembly is down: not the user's fault.
    if (res.status === 401 || res.status === 403 || res.status >= 500 || code === "04") {
      this.logger.error(`Prembly ${type} provider error: http=${res.status} code=${code} msg=${message}`);
      throw new ServiceUnavailableException("ID verification is temporarily unavailable. Please try again later.");
    }

    // A record that doesn't exist still comes back as HTTP 200, so rely on the envelope.
    const found = code === "00" && payload.status !== false && payload.verification?.status !== "NOT-VERIFIED";
    if (!found) this.logger.warn(`Prembly ${type} not verified: http=${res.status} code=${code} msg=${message}`);

    const bi = payload.billing_info ?? {};
    const amt = Number(bi.amount);
    return {
      found,
      reference: payload.verification?.reference ?? null,
      billing: {
        charged: typeof bi.was_charged === "boolean" ? bi.was_charged : null,
        amount: bi.amount != null && Number.isFinite(amt) ? amt : null,
        currency: bi.currency ? String(bi.currency) : null,
      },
      names: found ? this.extractNames(payload.data) : [],
      message: message || (found ? "ok" : "ID could not be verified"),
    };
  }

  private extractNames(data: unknown): string[] {
    const out: string[] = [];
    const walk = (node: unknown, depth: number) => {
      if (!node || typeof node !== "object" || depth > 3) return;
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (typeof v === "string" && NAME_KEYS.has(k.toLowerCase()) && v.trim()) out.push(v.trim());
        else if (v && typeof v === "object") walk(v, depth + 1);
      }
    };
    walk(data, 0);
    return out;
  }
}
