import { validationResult } from "express-validator";

/**
 * Runs after express-validator's checks (e.g. body('email').isEmail()).
 * If any validation failed, responds with a clean 400 instead of letting
 * the request through to the controller.
 */
export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
  }
  next();
};
