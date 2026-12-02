import * as Joi from "joi";
import { ID_TYPES } from "../entities/identity-verification.entity";

const NIN = /^\d{11}$/;
const place = /^[A-Za-z][A-Za-z0-9 '\-/.]{1,79}$/;

export const SubmitVerificationValidation = Joi.object({
  id_type: Joi.string().valid(...ID_TYPES).required().label("ID type"),
  first_name: Joi.string().trim().pattern(/^[A-Za-z][A-Za-z\s'\-]{0,59}$/).allow("").optional().messages({ "string.pattern.base": "First name can only contain letters" }).label("First name"),
  last_name: Joi.string().trim().pattern(/^[A-Za-z][A-Za-z\s'\-]{0,59}$/).allow("").optional().messages({ "string.pattern.base": "Last name can only contain letters" }).label("Last name"),
  number: Joi.when("id_type", {
    switch: [
      { is: "nin", then: Joi.string().trim().pattern(NIN).required().messages({ "string.pattern.base": "NIN must be 11 digits" }) },
      { is: "drivers_license", then: Joi.string().trim().pattern(/^[A-Za-z0-9]{7,}$/).required().messages({ "string.pattern.base": "Invalid driver's licence number" }) },
      { is: "voters_card", then: Joi.string().trim().pattern(/^[A-Za-z0-9]{5,30}$/).required().messages({ "string.pattern.base": "Invalid voter's card number" }) },
      { is: "passport", then: Joi.string().trim().pattern(/^[A-Za-z][0-9]{8}$/).required().messages({ "string.pattern.base": "Passport number must look like A12345678" }) },
    ],
  }).label("ID number"),
  state: Joi.when("id_type", { is: "voters_card", then: Joi.string().trim().pattern(place).required(), otherwise: Joi.any().strip() }).label("State"),
  lga: Joi.when("id_type", { is: "voters_card", then: Joi.string().trim().pattern(place).required(), otherwise: Joi.any().strip() }).label("LGA"),
  nin: Joi.when("id_type", { is: "passport", then: Joi.string().trim().pattern(NIN).required().messages({ "string.pattern.base": "NIN must be 11 digits" }), otherwise: Joi.any().strip() }).label("NIN"),
  dob: Joi.when("id_type", { is: "passport", then: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({ "string.pattern.base": "Date of birth must be YYYY-MM-DD" }), otherwise: Joi.any().strip() }).label("Date of birth"),
});
