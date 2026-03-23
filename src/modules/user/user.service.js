import {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
} from "../../../config/config.service.js";
import { LogoutEnum } from "../../common/enums/security.enum.js";
import {
  baseRevokeTokenKey,
  del,
  get,
  keys,
  otpKey,
  revokeTokenKey,
  set,
  ttl,
} from "../../common/services/redis.service.js";
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "../../common/utils/response/error.response.js";
import { decrypt } from "../../common/utils/security/encryption.security.js";
import { createLoginCredentials } from "../../common/utils/security/token.security.js";
import {
  create,
  deleteMany,
  findById,
  findOne,
  findOneAndUpdate,
  updateOne,
} from "../../DB/db.repository.js";
import { Token } from "../../DB/models/token.model.js";
import { User } from "../../DB/models/user.model.js";
import { existsSync, unlinkSync, utimesSync } from "node:fs";
import { confirmEmail, sendEmailOtp } from "../auth/auth.service.js";
import { sendEmail } from "../../common/utils/email/send.email.js";
import { EmailEnum } from "../../common/enums/email.enum.js";
import { ProviderEnum } from "../../common/enums/user.enum.js";
import {
  compare,
  generateHash,
} from "../../common/utils/security/hash.security.js";
import { resolve } from "node:path";

//profile
export const getProfile = async (user) => {
  return user;
};

//share profile
export const shareProfile = async (userId) => {
  const user = await findById({
    model: User,
    id: userId,
    select: "firstName lastName email phone gender",
  });
  if (!user) {
    return NotFoundException("user not found");
  }
  if (user.phone) {
    user.phone = await decrypt(user.phone);
  }

  return user;
};

//rotate token
export const rotateToken = async ({ user, decode }) => {
  if ((decode.iat + parseInt(ACCESS_TOKEN_EXPIRES_IN)) * 1000 >= Date.now()) {
    return ConflictException("current token is still valid");
  }
  //! when you revoke with mongoose
  // await create({
  //   model: Token,
  //   data: [
  //     {
  //       userId: user._id,
  //       jti: decode.jti,
  //       expiresIn: new Date(
  //         (decode.iat + parseInt(REFRESH_TOKEN_EXPIRES_IN)) * 1000,
  //       ),
  //     },
  //   ],
  // });

  //! when you revoke with redis
  await createRevokeToken({
    decode,
    ttl: decode.iat + parseInt(REFRESH_TOKEN_EXPIRES_IN),
  });

  return await createLoginCredentials(user);
};

//upload profile picture
export const uploadProfilePic = async ({ file, user }) => {
  if (existsSync(resolve(`../${user.profilePicture}`))) {
    unlinkSync(resolve(`../${user.profilePicture}`));
  }
  user.profilePicture = file.finalPath;
  await user.save();

  return user;
};

//upload cover picture
export const uploadCoverPicture = async (inputs) => {
  const { files, user } = inputs;
  if (existsSync(resolve(`../${user.coverPictures}`))) {
    unlinkSync(resolve(`../${user.coverPictures}`));
  }
  user.coverPictures = files.map((image) => image.finalPath);
  await user.save();

  return user;
};

//remove profile picture
export const removeProfilePic = async ({ file, user }) => {
  if (existsSync(resolve(`../${user.profilePicture}`))) {
    unlinkSync(resolve(`../${user.profilePicture}`));
  }
  await user.save();

  return user;
};

//logout
const createRevokeToken = async ({ decode, ttl }) => {
  return await set({
    key: revokeTokenKey({ userId: decode.sub, jti: decode.jti }),
    value: decode.jti,
    ttl,
  });
};
export const logout = async ({ flag, user, decode }) => {
  let status = 200;
  switch (flag) {
    case LogoutEnum.All:
      user.changeCredentialsTime = new Date();
      await user.save();
      //TODO : Revoke with mongoose
      // await deleteMany({ model: Token, filter: { userId: user._id } });

      //TODO : Revoke with redis
      await del({
        keys: await keys({
          pattern: `${baseRevokeTokenKey({ userId: decode.sub })}*`,
        }),
      });
      break;

    default:
      //TODO : Revoke with mongoose
      // await create({
      //   model: Token,
      //   data: [
      //     {
      //       userId: user._id,
      //       jti: decode.jti,
      //       expiresIn: new Date(
      //         (decode.iat + parseInt(REFRESH_TOKEN_EXPIRES_IN)) * 1000,
      //       ),
      //     },
      //   ],
      // });

      //TODO : Revoke with redis
      await createRevokeToken({
        decode,
        ttl: decode.iat + parseInt(REFRESH_TOKEN_EXPIRES_IN),
      });
      status = 201;
      break;
  }

  return status;
};

//update password
export const updatePassword = async (inputs) => {
  const { user, oldPassword, newPassword } = inputs;
  if (!(await compare({ plaintext: oldPassword, hash: user.password }))) {
    return BadRequestException("invalid old password");
  }
  for (const password of user.oldPasswords) {
    if (!(await compare({ plaintext: newPassword, hash: password }))) {
      return BadRequestException("you used this new password before");
    }
  }
  user.oldPasswords.push(newPassword);
  user.password = await generateHash({ text: newPassword });
  user.changeCredentialsTime = new Date() - 5000;
  await user.save();
  await del({
    keys: await keys({
      pattern: `${baseRevokeTokenKey({ userId: user._id })}*`,
    }),
  });

  return await createLoginCredentials(user);
};
