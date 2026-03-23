import { Router } from "express";
import {
  confirmEmail,
  forgotPassword,
  forgotPasswordOtp,
  login,
  loginWithGmail,
  resendConfirmEmail,
  signup,
  signupWithGmail,
} from "./auth.service.js";
import { successResponse } from "../../common/utils/response/success.response.js";
import { validate } from "../../middleware/index.js";
import {
  confirmEmailSchema,
  forgotPasswordOtpSchema,
  forgotPasswordSchema,
  loginSchema,
  resendConfirmEmailSchema,
  signupSchema,
} from "./auth.validation.js";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import {
  decr,
  del,
  exists,
  expire,
  incr,
} from "../../common/services/redis.service.js";
import geoip from "geoip-lite";
import axios from "axios";

const router = Router();

const fromWhere = async (ip) => {
  try {
    const response = await axios.get(`https://ipapi.co/${ip}/json`);

    return response.data;
  } catch (error) {
    console.log(error);
  }
};
const loginLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,
  limit: async function (req) {
    const response = await fromWhere(req.ip);
    return response.country_code === "EG" ? 5 : 3;

    // const response = geoip.lookup(req.ip);
    // return response?.country === "EG" ? 5 : 3;
  },
  // statusCode: 429,
  // message: "Too many requests",
  legacyHeaders: true,
  // standardHeaders: "draft-8",
  // skipFailedRequests: true,
  skipSuccessfulRequests: true,
  // skip: (req) => req.ip===(any ip b2a), //ip is ipv6
  // skip: (req) => req.path === "/auth/login",
  requestPropertyName: "rateLimit",
  keyGenerator: (req) => {
    const ip = ipKeyGenerator(req.ip, 56);

    return `${ip}-${req.path}`;
  },
  store: {
    async incr(key, cb) {
      try {
        const count = await incr({ key });
        if (count === 1) await expire({ key, time: 60 });
        cb(null, count, new Date(Date.now() + 60 * 1000));
      } catch (error) {
        cb(error);
      }
    },
    async decrement(key, cb) {
      if (await exists({ key })) {
        await decr({ key });
      }
    },
  },
  handler: (req, res, next) => {
    res.status(429).json({ message: "Too many requests" });
  },
});

//signup
router.post("/signup", validate(signupSchema), async (req, res, next) => {
  const { username, email, password, gender, phone } = req.body;
  const user = await signup({ username, email, password, gender, phone });

  return successResponse({ res, status: 201, data: user });
});

//login
router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  async (req, res, next) => {
    const { email, password } = req.body;
    const { accessToken, refreshToken } = await login({ email, password });
    await del({ keys: `${req.ip}-${req.path}` });

    return successResponse({ res, data: { accessToken, refreshToken } });
  },
);

//signup with gmail
router.post("/signup/gmail", async (req, res, next) => {
  const account = await signupWithGmail(req.body);

  return successResponse({
    res,
    status: 201,
    message: "sign",
    data: account,
  });
});

//login with gmail
router.post("/login/gmail", async (req, res, next) => {
  const { accessToken, refreshToken } = await loginWithGmail(req.body);

  return successResponse({
    res,
    status: 200,
    data: { accessToken, refreshToken },
  });
});

//confirm email
router.patch(
  "/confirm-email",
  validate(confirmEmailSchema),
  async (req, res, next) => {
    const { email, otp } = req.body;
    const confirmResult = await confirmEmail({ email, otp });

    return successResponse({ res, data: "confirmed" });
  },
);

//resend confirm email
router.get(
  "/resend-confirm-email",
  validate(resendConfirmEmailSchema),
  async (req, res, next) => {
    const { email } = req.body;
    const otp = await resendConfirmEmail({ email });

    return successResponse({ res, data: "otp sent check your gmail" });
  },
);

//forgot password otp
router.post(
  "/request-forgot-password-otp",
  validate(forgotPasswordOtpSchema),
  async (req, res, next) => {
    const { email } = req.body;
    await forgotPasswordOtp({ email });

    return successResponse({ res, data: "otp sent please check your email" });
  },
);

//forgot password
router.patch(
  "/forgot-password",
  validate(forgotPasswordSchema),
  async (req, res, next) => {
    const { email, otp, password } = req.body;
    await forgotPassword({ email, otp, password });

    return successResponse({ res, data: "password changed" });
  },
);

export default router;
