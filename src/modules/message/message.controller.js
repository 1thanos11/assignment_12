import { Router } from "express";
import { validate } from "../../middleware/validation.middleware.js";
import { fieldValidation, upload } from "../../common/utils/security/multer.js";
import { getMessageSchema, sendMessageSchema } from "./message.validation.js";
import {
  deleteMessage,
  getAllMessages,
  getMessage,
  sendMessage,
} from "./message.service.js";
import { successResponse } from "../../common/utils/response/success.response.js";
import { TokenTypeEnum } from "../../common/enums/security.enum.js";
import { decodeToken } from "../../common/utils/security/token.security.js";
import {
  authentication,
  authorization,
} from "../../middleware/auth.middleware.js";
import { endPoints } from "./message.authorization.js";

const router = Router({ caseSensitive: true, strict: true });

//send message
router.post(
  "/send/:receiverId",
  async (req, res, next) => {
    if (req.headers.authorization) {
      const { user, decode } = await decodeToken({
        token: req.headers.authorization.split(" ")[1],
        tokenType: TokenTypeEnum.Access,
      });
      req.user = user;
      req.decode = decode;
    }

    next();
  },
  upload({
    customPath: "message/images",
    validation: fieldValidation.image,
  }).array("attachments", 2),
  validate(sendMessageSchema),
  async (req, res, next) => {
    const { content } = req.body;
    const { receiverId } = req.params;
    const message = await sendMessage({
      user: req.user?._id,
      receiverId,
      content,
      files: req.files,
    });

    return successResponse({ res, data: message });
  },
);

//get all messages
router.get(
  "/list",
  authentication(),
  authorization(endPoints.GetAllMessages),
  async (req, res, next) => {
    const messages = await getAllMessages();

    return successResponse({ res, data: messages });
  },
);

//get message
router.get(
  "/:messageId",
  authentication(),
  validate(getMessageSchema),
  async (req, res, next) => {
    const { messageId } = req.params;
    const message = await getMessage({ messageId, user: req.user });

    return successResponse({ res, data: message });
  },
);

//delete message by id
router.delete(
  "/delete/:messageId",
  authentication(),
  async (req, res, next) => {
    const { messageId } = req.params;
    const deleteResult = await deleteMessage({ messageId, user: req.user });

    return successResponse({ res, data: deleteResult });
  },
);

export default router;
