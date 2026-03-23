import { resolve } from "node:path";
import { config } from "dotenv";

export const NODE_ENV = process.env.NODE_ENV;

const envPath = {
  development: ".env.dev",
  production: ".env.prod",
};

config({ path: resolve(`./config/${envPath[NODE_ENV]}`) });

//server
export const PORT = process.env.PORT;

//DB
export const DB_URI = process.env.DB_URI;
export const REDIS_URI = process.env.REDIS_URI;

//security
export const SALT_ROUND = parseInt(process.env.SALT_ROUND);
export const OTP_SALT_ROUND = process.env.OTP_SALT_ROUND;
export const ENCRYPTION_SECRET_KEY = process.env.ENCRYPTION_SECRET_KEY;
export const IV_LENGTH = parseInt(process.env.IV_LENGTH);
export const ORIGINS = [...process.env.ORIGINS.split(","), undefined];

//token
export const SYSTEM_ACCESS_TOKEN_SECRET_KEY =
  process.env.SYSTEM_ACCESS_TOKEN_SECRET_KEY;
export const SYSTEM_REFRESH_TOKEN_SECRET_KEY =
  process.env.SYSTEM_REFRESH_TOKEN_SECRET_KEY;
export const USER_ACCESS_TOKEN_KEY = process.env.USER_ACCESS_TOKEN_SECRET_KEY;
export const USER_REFRESH_TOKEN_SECRET_KEY =
  process.env.USER_REFRESH_TOKEN_SECRET_KEY;
export const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN;
export const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN;

//Google
export const CLIENT_IDS = process.env.CLIENT_IDS;
export const EMAIL_USER = process.env.EMAIL_USER;
export const EMAIL_PASS = process.env.EMAIL_PASS;
export const APPLICATION_NAME = process.env.APPLICATION_NAME;

//links
export const facebookLink = process.env.facebookLink;
export const instegram = process.env.instegram;
export const twitterLink = process.env.twitterLink;
