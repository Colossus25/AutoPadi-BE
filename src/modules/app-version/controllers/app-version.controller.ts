import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { AppVersionService } from "../services/app-version.service";

@ApiTags("App Version")
@Controller("app-versions")
export class AppVersionController {
  constructor(private readonly appVersions: AppVersionService) {}

  // Public and unthrottled: the apps call this on launch, before sign-in.
  @SkipThrottle()
  @ApiOperation({ summary: "Current iOS and Android app versions" })
  @Get()
  current() {
    return this.appVersions.getCurrent();
  }
}
