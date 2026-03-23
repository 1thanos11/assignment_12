import { redisClient } from "../../DB/redis.connection.js";
import { EmailEnum } from "../enums/email.enum.js";

//revoke token keys
export const baseRevokeTokenKey = ({ userId }) => {
  return `Revoke Token::${userId}`;
};

export const revokeTokenKey = ({ userId, jti }) => {
  return `${baseRevokeTokenKey({ userId })}::${jti}`;
};

//otp keys
export const otpKey = ({ email, subject = EmailEnum.ConfirmEmail }) => {
  return `OTP::User::${email}::${subject}`;
};

export const maxAttemptOtpKey = ({
  email,
  subject = EmailEnum.ConfirmEmail,
}) => {
  return `${otpKey({ email, subject })}::MaxTrial`;
};

export const blockOtpKey = ({ email, subject = EmailEnum.ConfirmEmail }) => {
  return `${otpKey({ email, subject })}::Block`;
};

//set
export const set = async ({ key, value, ttl } = {}) => {
  try {
    let data = typeof value === "string" ? value : JSON.stringify(value);

    return ttl
      ? await redisClient.set(key, data, { EX: ttl })
      : await redisClient.set(key, data);
  } catch (error) {
    // return SomeThingWentWrong(error);
    console.log(`Fail in redis set operation ${error}`);
  }
};

//update
export const update = async ({ key, value, ttl } = {}) => {
  try {
    if (!redisClient.exists(key)) return 0;
    await set({ key, value, ttl });
  } catch (error) {
    console.log(`Fail in redis update operation ${error}`);
  }
};

//get
export const get = async ({ key }) => {
  try {
    try {
      return JSON.parse(await redisClient.get(key));
    } catch (error) {
      return await redisClient.get(key);
    }
  } catch (error) {
    console.log(`Fail in redis get operation ${error}`);
  }
};

//ttl
export const ttl = async ({ key }) => {
  try {
    return await redisClient.ttl(key);
  } catch (error) {
    console.log(`Fail in redis ttl operation ${error}`);
  }
};

//expire
export const expire = async ({ key, time } = {}) => {
  try {
    return await redisClient.expire(key, time);
  } catch (error) {
    console.log(`Fail in redis expire operation ${error}`);
  }
};

//delete
export const del = async ({ keys = [] }) => {
  try {
    return await redisClient.del(keys);
  } catch (error) {
    console.log(`Fail in redis del operation ${error}`);
  }
};

//exists
export const exists = async ({ key }) => {
  try {
    return await redisClient.exists(key);
  } catch (error) {
    console.log(`Fail in redis exists operation ${error}`);
  }
};

//mget
export const mGet = async (keys = []) => {
  try {
    if (!keys.length) return 0;
    return await redisClient.mGet(keys);
  } catch (error) {
    console.log(`Fail in redis mGet operation ${error}`);
  }
};

//get keys
export const keys = async ({ pattern } = {}) => {
  try {
    return pattern
      ? await redisClient.keys(`${pattern}*`)
      : await redisClient.keys(`*`);
  } catch (error) {}
};

//incr
export const incr = async ({ key }) => {
  return await redisClient.incr(key);
};

//decr
export const decr = async ({ key }) => {
  return await redisClient.decr(key);
};
