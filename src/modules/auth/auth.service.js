import { CLIENT_IDS } from "../../../config/config.service.js";
import { ProviderEnum } from "../../common/enums/user.enum.js";
import {
  BadRequestException,
  ConflictException,
  InvalidCredentialsException,
  NotFoundException,
} from "../../common/utils/response/index.js";
import { encrypt } from "../../common/utils/security/encryption.security.js";
import {
  compare,
  generateHash,
} from "../../common/utils/security/hash.security.js";
import { createLoginCredentials } from "../../common/utils/security/token.security.js";
import { create, findOne, findOneAndUpdate } from "../../DB/index.js";
import { User } from "../../DB/models/user.model.js";
import { OAuth2Client } from "google-auth-library";
import { sendEmail } from "../../common/utils/email/send.email.js";
import { generateOtp } from "../../common/utils/security/otp.security.js";
import { OTP } from "../../DB/models/otp.model.js";
import { resolve } from "node:path";
import { emailTemplate } from "../../common/utils/email/template.email.js";
import { createNumberOtp } from "../../common/utils/otp.js";
import {
  baseRevokeTokenKey,
  blockOtpKey,
  del,
  get,
  incr,
  keys,
  maxAttemptOtpKey,
  otpKey,
  set,
  ttl,
} from "../../common/services/redis.service.js";
import { EmailEnum } from "../../common/enums/email.enum.js";
import { emailEvent } from "../../common/utils/email/event.email.js";

export const sendEmailOtp = async ({ email, subject, title } = {}) => {
  const isBlockedTTL = await ttl({ key: blockOtpKey({ email, subject }) });
  if (isBlockedTTL > 0) {
    return BadRequestException(
      "sorry you can not get new otp while you are blocked because you request 3 OTPs before",
    );
  }
  const remainingOtpTTL = await ttl({ key: otpKey({ email, subject }) });
  if (remainingOtpTTL > 0) {
    return BadRequestException(
      `your previous OTP is still valid please try again after ${remainingOtpTTL} seconds`,
    );
  }
  const attempts = await get({ key: maxAttemptOtpKey({ email, subject }) });
  if (attempts >= 3) {
    await set({
      key: blockOtpKey({ email, subject }),
      value: 1,
      ttl: 7 * 60,
    });
    return BadRequestException(
      "you have reached the max trial please try again after 7 minutes",
    );
  }
  const otp = await createNumberOtp();
  const hashedOtp = await generateHash({ text: `${otp}` });
  await set({
    key: otpKey({ email, subject }),
    value: hashedOtp,
    ttl: 120,
  });
  emailEvent.emit("sendEmail", async () => {
    await sendEmail({
      to: email,
      subject,
      html: emailTemplate({
        title,
        code: otp,
      }),
    });
    await incr({ key: maxAttemptOtpKey({ email, subject }) });
  });

  return;
};

//signup
export const signup = async (inputs) => {
  const { username, email, password, gender, phone } = inputs;
  const isEmailExist = await findOne({
    model: User,
    filter: { email },
  });
  if (isEmailExist) {
    return ConflictException("email already exist");
  }
  const hashPassword = await generateHash({ text: password });
  const encryptPhone = await encrypt(phone);
  const user = await create({
    model: User,
    data: [
      { username, email, password: hashPassword, gender, phone: encryptPhone },
    ],
  });
  await sendEmailOtp({
    email,
    subject: EmailEnum.ConfirmEmail,
    title: "verify email",
  });

  return user;
};

//login
export const login = async (inputs) => {
  const { email, password } = inputs;
  const user = await findOne({
    model: User,
    filter: {
      email,
      confirmEmail: { $exists: true },
      provider: ProviderEnum.System,
    },
  });
  if (!user) {
    return InvalidCredentialsException();
  }
  const isValidPassword = await compare({
    plaintext: password,
    hash: user.password,
  });
  if (!isValidPassword) {
    return InvalidCredentialsException();
  }
  const { accessToken, refreshToken } = await createLoginCredentials(user);

  return { accessToken, refreshToken };
};

//verify google account
export const verifyGoogleAccount = async (idToken) => {
  const client = new OAuth2Client();

  const ticket = await client.verifyIdToken({
    idToken,
    audience: CLIENT_IDS,
  });
  const payload = ticket.getPayload();
  if (!payload?.email_verified) {
    return BadRequestException("Fail to authenticate this account with google");
  }

  return payload;
};

//signup with gmail
export const signupWithGmail = async ({ idToken }) => {
  const payload = await verifyGoogleAccount(idToken);
  const user = await findOne({
    model: User,
    filter: { email: payload.email },
  });
  if (user) {
    if (user.provider == ProviderEnum.System) {
      return ConflictException("email already signup");
    }
    return await loginWithGmail({ idToken });
  }
  const newUser = await create({
    model: User,
    data: [
      {
        firstName: payload.given_name,
        lastName: payload.family_name,
        email: payload.email,
        provider: ProviderEnum.Google,
        profilePicture: payload.picture,
      },
    ],
  });

  //! when you store otp in mongoDB
  // const otp = generateOtp();
  // const otpHash = await generateHash({ text: otp });
  // await create({
  //   model: OTP,
  //   data: [
  //     {
  //       email: payload.email,
  //       otpHash,
  //       // expiresAt: Date.now() + 10 * 60 * 1000,
  //     },
  //   ],
  // });
  // const otp = await createNumberOtp();
  // await set({
  //   key: otpKey({ email: payload.email }),
  //   value: await generateHash({ text: `${otp}` }),
  //   ttl: 120,
  // });
  // await sendEmail({
  //   to: payload.email,
  //   subject: "verify your account",
  //   html: emailTemplate({ title: "Confirm Email", code: otp }),
  // });

  await sendEmailOtp({
    email: payload.email,
    subject: EmailEnum.ConfirmEmail,
    title: "verify email",
  });

  return await createLoginCredentials(newUser);
};

//login with gmail
export const loginWithGmail = async ({ idToken }) => {
  const payload = await verifyGoogleAccount(idToken);
  const user = await findOne({
    model: User,
    filter: {
      email: payload.email,
      confirmEmail: { $exists: true },
      provider: ProviderEnum.Google,
    },
  });
  if (!user) {
    return InvalidCredentialsException(
      "invalid login credentials or you aren't confirm your email",
    );
  }

  return await createLoginCredentials(user);
};

//confirm email
export const confirmEmail = async (inputs) => {
  const { email, otp } = inputs;
  const user = await findOne({
    model: User,
    filter: {
      email,
      confirmEmail: { $exists: false },
    },
  });
  if (!user) {
    return NotFoundException("user not found");
  }
  const storedOtp = await get({ key: otpKey({ email }) });
  if (!storedOtp) {
    return NotFoundException("expired otp");
  }
  const isValidOtp = await compare({ plaintext: otp, hash: storedOtp });
  if (!isValidOtp) {
    return BadRequestException("expired or wrong otp ");
  }
  user.confirmEmail = new Date();
  await user.save();
  await del({
    keys: [
      otpKey({ email }),
      maxAttemptOtpKey({ email }),
      blockOtpKey({ email }),
    ],
  });

  return;
};

//resend confirm email
export const resendConfirmEmail = async (inputs) => {
  const { email } = inputs;
  const user = await findOne({
    model: User,
    filter: {
      email,
      confirmEmail: { $exists: false },
    },
  });
  if (!user) {
    return NotFoundException("user not found");
  }
  await sendEmailOtp({
    email,
    subject: EmailEnum.ConfirmEmail,
    title: "verify Email",
  });

  return;
};

//forgot password otp
export const forgotPasswordOtp = async (inputs) => {
  const { email } = inputs;
  const account = await findOne({
    model: User,
    filter: {
      email,
      confirmEmail: { $exists: true },
      provider: ProviderEnum.System,
    },
  });
  if (!account) {
    return NotFoundException("wrong email please enter a valid email");
  }
  await sendEmailOtp({
    email,
    subject: EmailEnum.ForgotPassword,
    title: "Reset Code",
  });

  return;
};

//forgot password
export const forgotPassword = async (inputs) => {
  const { email, otp, password } = inputs;
  const storedOtp = await get({
    key: otpKey({ email, subject: EmailEnum.ForgotPassword }),
  });
  if (!storedOtp) {
    return BadRequestException("otp is expired");
  }
  const isValidOtp = await compare({ plaintext: otp, hash: storedOtp });
  if (!isValidOtp) {
    return BadRequestException("expired or wrong otp");
  }
  const user = await findOneAndUpdate({
    model: User,
    filter: {
      email,
      confirmEmail: { $exists: true },
      provider: ProviderEnum.System,
    },
    update: {
      password: await generateHash({ text: password }),
      changeCredentialsTime: new Date(),
    },
  });
  if (!user) {
    return NotFoundException("no users found");
  }
  await del({
    keys: await keys({
      pattern: `${otpKey({ email, subject: EmailEnum.ForgotPassword })}*`,
    }),
  });
  await del({
    keys: await keys({
      pattern: `${baseRevokeTokenKey({ userId: user._id })}*`,
    }),
  });

  return;
};
