import { Router } from "express";
import { successResponse } from "../../common/utils/response/success.response.js";
import {
  getProfile,
  logout,
  rotateToken,
  shareProfile,
  updatePassword,
  uploadCoverPicture,
  uploadProfilePic,
} from "./user.service.js";
import {
  authentication,
  authorization,
} from "../../middleware/auth.middleware.js";
import { endpoint } from "./user.authorization.js";
import { validate } from "../../middleware/validation.middleware.js";
import {
  coverPicSchema,
  profilePicSchema,
  shareProfileSchema,
  updatePasswordSchema,
} from "./user.validation.js";
import { fieldValidation, upload } from "../../common/utils/security/multer.js";
import { TokenTypeEnum } from "../../common/enums/security.enum.js";

const router = Router();

//profile
router.get("/profile", authentication(), async (req, res, next) => {
  const profile = await getProfile(req.user);
  return successResponse({ res, data: profile });
});

//share profile
router.get(
  "/share-profile/:userId",
  validate(shareProfileSchema),
  async (req, res, next) => {
    const { userId } = req.params;
    const profile = await shareProfile(userId);

    return successResponse({ res, data: profile });
  },
);

//rotate token
router.post(
  "/rotate-token",
  authentication(TokenTypeEnum.Refresh),
  async (req, res, next) => {
    const { accessToken, refreshToken } = await rotateToken({
      user: req.user,
      decode: req.decode,
    });

    return successResponse({ res, data: { accessToken, refreshToken } });
  },
);

//upload profile picture
router.patch(
  "/profile-picture",
  authentication(),
  upload({
    customPath: "user/images",
    validation: fieldValidation.image,
    size: 20,
  }).single("image"),
  validate(profilePicSchema),
  async (req, res, next) => {
    const account = await uploadProfilePic({
      file: req.file,
      user: req.user,
    });

    return successResponse({ res, data: account });
  },
);

//upload cover pictures
router.patch(
  "/cover-picture",
  authentication(),
  upload({
    customPath: "user/images",
    validation: fieldValidation.image,
    size: 20,
  }).array("images", 2),
  validate(coverPicSchema),
  async (req, res, next) => {
    const account = await uploadCoverPicture({
      files: req.files,
      user: req.user,
    });

    return successResponse({ res, data: account });
  },
);

//logout
router.post("/logout", authentication(), async (req, res, next) => {
  const { flag } = req.body;
  const status = logout({
    flag,
    user: req.user,
    decode: req.decode,
  });

  return successResponse({ res, data: status });
});

//update password
router.patch(
  "/update-password",
  authentication(),
  validate(updatePasswordSchema),
  async (req, res, next) => {
    const { oldPassword, newPassword } = req.body;
    const updatePasswordResult = await updatePassword({
      user: req.user,
      oldPassword,
      newPassword,
    });

    return successResponse({ res, data: updatePasswordResult });
  },
);

export default router;
