import * as Joi from "joi";

export const ConfigModuleSchema = Joi.object({
  APP_NAME: Joi.string().required(),
  APP_FRONTEND: Joi.string().required(),
  WEB_FRONTEND: Joi.string().required(),
  APP_URL: Joi.string().required(),
  PORT: Joi.number().default(8000),
  DEBUG: Joi.boolean().default(true),
  DB_HOST: Joi.string().default("localhost"),
  DB_PORT: Joi.string().default("5432"),
  DB_USERNAME: Joi.string(),
  DB_PASSWORD: Joi.string(),
  DB_NAME: Joi.string(),
  DB_SSL: Joi.boolean().default(false),
  ENV: Joi.string()
    .valid("dev", "production", "test", "staging")
    .default("dev"),
  BCRYPT_SALT: Joi.number().required(),
  JWT_SECRET: Joi.string().required(),
  COOKIE_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().required(),
  FILE_UPLOAD_PATH: Joi.string().required(),
  // MAIL_HOST: Joi.required(),
  MAIL_PORT: Joi.number().required(),
  MAIL_USER: Joi.string().required(),
  MAIL_PASS: Joi.string().required(),
  MAIL_EMAIL: Joi.string().email().required(),
  CLOUDINARYNAME: Joi.string().required(),
  CLOUDINARYAPIKEY: Joi.string().required(),
  CLOUDINARYAPISECRET: Joi.string().required(),
  SWAGGER_PASSWORD: Joi.string().required(),
  // Optional so the app still boots in environments without push configured
  FIREBASE_SERVICE_ACCOUNT: Joi.string().allow(null, "").optional(),
  // Optional so the app still boots before Google sign-in is configured
  GOOGLE_CLIENT_ID: Joi.string().allow(null, "").optional(),
  GOOGLE_CLIENT_SECRET: Joi.string().allow(null, "").optional(),
  GOOGLE_CALLBACK_URL: Joi.string().allow(null, "").optional(),
  GOOGLE_MOBILE_REDIRECT: Joi.string().allow(null, "").optional(),
  // Optional so the app boots without ID verification configured
  PREMBLY_API_KEY: Joi.string().allow(null, "").optional(),
  PREMBLY_BASE_URL: Joi.string().allow(null, "").optional(),
  // REDIS_HOST: Joi.string().required(),
  // REDIS_PORT: Joi.string().allow(null, ""),
  // REDIS_PASSWORD: Joi.string().allow(null, ""),
});
