import express from 'express';
import { getPublishedPartners } from '../controllers/partnerController.js';

const router = express.Router();

router.get('/', getPublishedPartners);

export default router;