import Contribution from '../models/Contribution.js';

export { promoCfg, promoState, whatsappLink } from './promoRules.js';

// Words a member typed in themselves (not agreed with) since they joined. Rejected suggestions do not count.
export const wordsAdded = (user) => Contribution.countDocuments({
  status: { $in: ['pending', 'accepted'] },
  contributors: { $elemMatch: { key: `user:${user._id}`, via: 'submit', at: { $gte: user.createdAt } } },
});
