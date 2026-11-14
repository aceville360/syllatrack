import { Router } from 'express';
import healthCheck from './health-check.js';
import integratedAiRouter from './integrated-ai.js';
import legacyMigrationRouter from './legacy-migration.js';
import { phoneOtpRouter } from './phone-otp.js';
import accountRouter from './account.js';
import signupRouter from './signup.js';
import staffRouter from './staff.js';
import portalRouter from './portal.js';
import parentRouter from './parent.js';
import parentLinksRouter from './parent-links.js';
import analyticsRouter from './analytics.js';

const router = Router();

export default () => {
    router.get('/health', healthCheck);
    router.use('/integrated-ai', integratedAiRouter);
    router.use('/account', accountRouter);
    router.use('/signup', signupRouter);
    router.use('/staff/parent-links', parentLinksRouter);
    router.use('/staff', staffRouter);
    router.use('/portal', portalRouter);
    router.use('/parent', parentRouter);
    router.use('/analytics', analyticsRouter);
    phoneOtpRouter(router);
    router.use('/', legacyMigrationRouter);

    return router;
};