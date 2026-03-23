import joi from "joi";
import { generalValidationFields } from "../../common/utils/validation.js";
import { fieldValidation } from "../../common/utils/security/multer.js";

export const sendMessageSchema = {
  body: joi
    .object()
    .keys({
      content: generalValidationFields.content,
    })
    .required(),
  params: joi
    .object()
    .keys({
      receiverId: generalValidationFields.id.required(),
    })
    .required(),

  files: joi
    .array()
    .items(generalValidationFields.file(fieldValidation.image))
    .min(0)
    .max(2),
};

export const getMessageSchema = {
  params: joi
    .object()
    .keys({
      messageId: generalValidationFields.id.required(),
    })
    .required(),
};
