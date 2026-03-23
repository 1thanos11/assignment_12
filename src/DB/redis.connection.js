import { createClient } from "redis";

import { REDIS_URI } from "../../config/config.service.js";

export const redisClient = createClient({
  url: REDIS_URI,
});
// export const redisClient = createClient({
//   socket: {
//     host: "127.0.0.1",
//     port: 6379,
//   },
// });

export const connectRedis = async () => {
  try {
    await redisClient.connect();
    console.log("REDIS_DB Connected Successfully");
  } catch (error) {
    console.log(`REDIS_DB Connection Failed 
        ${error}
        `);
  }
};
