import express from "express";
import cors from "cors";
import helmet from "helmet";
import { resolve } from "node:path";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import geoip from "geoip-lite";

import { connectDB } from "./DB/connection.db.js";
import { ORIGINS, PORT } from "../config/config.service.js";
import { GlobalErrorException } from "./common/utils/response/error.response.js";
import { authRouter, otpRouter, userRouter } from "./modules/index.js";
import { connectRedis } from "./DB/redis.connection.js";
import { messageRouter } from "./modules/message/index.js";
import axios from "axios";
import { decr, exists, expire, incr } from "./common/services/redis.service.js";

async function bootstrap() {
  await connectDB();
  await connectRedis();

  const fromWhere = async (ip) => {
    try {
      const response = await axios.get(`https://ipapi.co/${ip}/json`);

      return response.data;
    } catch (error) {
      console.log(error);
    }
  };
  const app = express();
  const corsOptions = {
    origin: function (origin, callback) {
      if (!ORIGINS.includes(origin)) {
        callback(
          new Error("not authorized origin", { cause: { status: 403 } }),
          ORIGINS,
        );
      } else {
        callback(null, ORIGINS);
      }
    },
  };
  const limiter = rateLimit({
    windowMs: 2 * 60 * 1000,
    limit: async function (req) {
      // const response = await fromWhere(req.ip);
      // return response.country_code === "EG" ? 5 : 3;

      const response = geoip.lookup(req.ip);

      return response.country === "EG" ? 5 : 3;
    },
    // statusCode: 429,
    // message: "Too many requests",
    legacyHeaders: true,
    standardHeaders: "draft-8",
    // skipFailedRequests: true,
    // skipSuccessfulRequests: true,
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
          cb(null, count);
        } catch (error) {
          cb(error);
        }
      },
      async decr(key, cb) {
        if (exists({ key })) {
          await decr({ key });
        }
      },
    },
    handler: (req, res, next) => {
      res.status(429).json({ message: "Too many requests" });
    },
  });
  app.set("trust proxy", true);
  app.use(cors(corsOptions), helmet(), express.json());
  app.get("/", (req, res, next) => {
    console.log(req.rateLimit);
    res.json();
  });

  //load static files
  app.use("/uploads", express.static(resolve("./uploads")));

  //routers
  app.use("/auth", authRouter);
  app.use("/user", userRouter);
  app.use("/otp", otpRouter);
  app.use("/message", messageRouter);

  //global error handling
  app.use(GlobalErrorException);
  app.listen(PORT, () => {
    console.log(`Server Is Running On PORT ${PORT}`);
  });
}

export default bootstrap;
