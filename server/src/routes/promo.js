import { Router } from 'express';
import { promoCfg, promoState, wordsAdded, whatsappLink } from '../lib/promo.js';

const router = Router();

// Where the visitor stands in the New Year reward. The WhatsApp link is only given out once the words are added.
router.get('/', async (req, res) => {
  const cfg = promoCfg();
  const u = req.user;
  const words = u && !cfg.off ? await wordsAdded(u) : 0;
  const st = promoState({ cfg, now: Date.now(), createdAt: u ? +new Date(u.createdAt) : null, words });
  if (st.done && !u.promoDoneAt) { u.promoDoneAt = new Date(); await u.save(); }
  res.json({
    ...st, gb: cfg.gb, needed: cfg.needed, now: Date.now(), endsAt: cfg.end,
    whatsapp: st.done ? whatsappLink(cfg, u) : null,
  });
});

export default router;
