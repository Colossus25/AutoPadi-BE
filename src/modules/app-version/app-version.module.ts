import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AppVersionController } from "./controllers/app-version.controller";
import { AppVersionLog } from "./entities/app-version-log.entity";
import { AppVersionService } from "./services/app-version.service";

@Module({
  imports: [TypeOrmModule.forFeature([AppVersionLog])],
  controllers: [AppVersionController],
  providers: [AppVersionService],
  exports: [AppVersionService],
})
export class AppVersionModule {}
