import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { User } from "@/modules/auth/entities/user.entity";
import { VerificationController } from "./controllers/verification.controller";
import { IdentityVerification } from "./entities/identity-verification.entity";
import { PremblyService } from "./services/prembly.service";
import { VerificationService } from "./services/verification.service";

@Module({
  imports: [TypeOrmModule.forFeature([User, IdentityVerification])],
  controllers: [VerificationController],
  providers: [VerificationService, PremblyService],
  exports: [VerificationService],
})
export class VerificationModule {}
