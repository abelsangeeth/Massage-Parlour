import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware } from '../middleware/auth.middleware';
import { 
  RegisterSchema, 
  VerifyRegistrationSchema, 
  LoginSchema, 
  VerifyLoginSchema 
} from '../utils/schemas';

const router = Router();

router.post('/register', validate({ body: RegisterSchema }), authController.register);
router.post('/verify-registration', validate({ body: VerifyRegistrationSchema }), authController.verifyRegistration);

router.post('/login', validate({ body: LoginSchema }), authController.login);
router.post('/verify-otp', validate({ body: VerifyLoginSchema }), authController.verifyLogin);

router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

router.get('/me', authMiddleware, authController.me);

export default router;
