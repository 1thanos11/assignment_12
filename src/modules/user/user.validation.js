import joi from "joi";

import { fieldValidation } from "../../common/utils/security/multer.js";
import { generalValidationFields } from "../../common/utils/validation.js";

export const shareProfileSchema = {
  params: joi
    .object()
    .keys({
      userId: generalValidationFields.id.required(),
    })
    .required(),
};

export const profilePicSchema = {
  file: generalValidationFields.file(fieldValidation.image).required(),
};

export const coverPicSchema = {
  files: joi
    .array()
    .items(generalValidationFields.file(fieldValidation.image).required())
    .min(1)
    .max(2)
    .required(),
};

export const updatePasswordSchema = {
  body: joi
    .object()
    .keys({
      oldPassword: generalValidationFields.password.required(),
      newPassword: generalValidationFields.password.required(),
      confirmPassword: generalValidationFields
        .confirmPassword("newPassword")
        .required(),
    })
    .required(),
};
