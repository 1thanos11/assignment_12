import { TokenTypeEnum } from "../common/enums/security.enum.js";
import {
  BadRequestException,
  ForbiddenException,
} from "../common/utils/response/error.response.js";
import { decodeToken } from "../common/utils/security/token.security.js";

//authentication
export const authentication = (tokenType = TokenTypeEnum.Access) => {
  return async (req, res, next) => {
    if (!req.headers?.authorization) {
      return BadRequestException("no token passed");
    }
    const [flag, token] = req.headers?.authorization.split(" ");
    const { user, decode } = await decodeToken({
      token,
      tokenType,
    });
    req.user = user;
    req.decode = decode;

    next();
  };
};

//authorization
export const authorization = (accessRoles = []) => {
  return async (req, res, next) => {
    if (!accessRoles.includes(req.user.role)) {
      return ForbiddenException();
    }

    next();
  };
};

// export const authentication = ({
//   flag = AuthEnum.Mandatory,
//   tokenType = TokenTypeEnum.Access,
// } = {}) => {
//   return async (req, res, next) => {
//     const authHeader = req.headers.authorization;

//     if (!authHeader) {
//       if (flag === AuthEnum.Optional) return next();
//       throw BadRequestException({ message: "no token passed" });
//     }

//     try {
//       const [prefix, token] = authHeader.split(" ");

//       if (prefix !== "Bearer" || !token) {
//         throw BadRequestException({ message: "invalid authorization header" });
//       }

//       const { user, decoded } = await decodeToken({ token, tokenType });

//       req.user = user;
//       req.decoded = decoded;

//       return next();
//     } catch (err) {
//       if (flag === AuthEnum.Optional) return next();
//       throw err;
//     }
//   };
// };
