import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { _AUTH_COOKIE_NAME_ } from "@/constants";
import { successResponse } from "@/core/utils";
import { UserRequest } from "@/definitions";
import { AuthGuard } from "@/guards";
import { JoiValidationPipe } from "@/pipes/joi.validation.pipe";
import { SubmitVerificationDto } from "../dto/submit-verification.dto";
import { VerificationService } from "../services/verification.service";
import { SubmitVerificationValidation } from "../validations/verification.validation";

@ApiCookieAuth(_AUTH_COOKIE_NAME_)
@UseGuards(AuthGuard)
@ApiTags("Verification")
@Controller("verification")
export class VerificationController {
  constructor(private readonly service: VerificationService) {}

  @Get("status")
  async status(@Req() req: UserRequest, @Res() res: Response) {
    const data = await this.service.status(req.user.id);
    successResponse(res, { data });
  }

  @Post("submit")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async submit(
    @Req() req: UserRequest,
    @Res() res: Response,
    @Body(new JoiValidationPipe(SubmitVerificationValidation)) dto: SubmitVerificationDto
  ) {
    const { message, data } = await this.service.submit(req.user.id, dto);
    successResponse(res, { message, data });
  }
}
