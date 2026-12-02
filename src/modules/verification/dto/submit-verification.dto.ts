import { ApiProperty } from "@nestjs/swagger";
import { IdType } from "../entities/identity-verification.entity";

export class SubmitVerificationDto {
  @ApiProperty({ enum: ["nin", "drivers_license", "voters_card", "passport"] })
  id_type: IdType;

  @ApiProperty({ example: "12345678901", description: "NIN (11 digits), licence no., VIN, or passport no. (A12345678)" })
  number: string;

  @ApiProperty({ required: false, example: "John", description: "Name as on the ID. Defaults to the profile first name." })
  first_name?: string;

  @ApiProperty({ required: false, example: "Doe", description: "Name as on the ID. Defaults to the profile last name." })
  last_name?: string;

  @ApiProperty({ required: false, example: "Lagos", description: "voters_card only" })
  state?: string;

  @ApiProperty({ required: false, example: "Ikeja", description: "voters_card only" })
  lga?: string;

  @ApiProperty({ required: false, example: "12345678901", description: "passport only: holder's NIN" })
  nin?: string;

  @ApiProperty({ required: false, example: "1990-01-31", description: "passport only: date of birth (YYYY-MM-DD)" })
  dob?: string;
}
