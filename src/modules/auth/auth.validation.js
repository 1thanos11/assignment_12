import joi from "joi";
import { generalValidationFields } from "../../common/utils/validation.js";

//login
export const loginSchema = {
  body: joi
    .object()
    .keys({
      email: generalValidationFields.email.required(),
      password: generalValidationFields.password.required(),
    })
    .required(),
};

//signup
export const signupSchema = {
  body: loginSchema.body
    .append({
      username: generalValidationFields.username.required(),
      confirmPassword: generalValidationFields
        .confirmPassword("password")
        .required(),
      gender: generalValidationFields.gender,
      phone: generalValidationFields.phone,
      countryCode: generalValidationFields.countryCode,
    })
    .required(),
};

//resend confirm email
export const resendConfirmEmailSchema = {
  body: joi.object().keys({
    email: generalValidationFields.email.required(),
  }),
};

//confirm email
export const confirmEmailSchema = {
  body: resendConfirmEmailSchema.body.append({
    otp: generalValidationFields.otp.required(),
  }),
};

export const forgotPasswordOtpSchema = {
  body: joi
    .object()
    .keys({
      email: generalValidationFields.email.required(),
    })
    .required(),
};

export const forgotPasswordSchema = {
  body: forgotPasswordOtpSchema.body
    .append({
      otp: generalValidationFields.otp.required(),
      password: generalValidationFields.password.required(),
      confirmPassword: generalValidationFields
        .confirmPassword("password")
        .required(),
    })
    .required(),
};
