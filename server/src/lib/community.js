import Contribution from '../models/Contribution.js';
import Entry from '../models/Entry.js';
import Media from '../models/Media.js';
import { norm } from './normalize.js';
import { importEntries } from './importer.js';
import { clearDictionaryCache } from './retrieve.js';
import { planSweep } from './sweepPlan.js';

const num = (k, d) => { const n = Number(process.env[k]); return Number.isFinite(n) && n > 0 ? n : d; };
export const communityCfg = () => ({
  acceptAt: num('COMMUNITY_ACCEPT_AT', 3),         // different contributors needed to add a word to the dictionary
  expireDays: num('COMMUNITY_EXPIRE_DAYS', 60),    // a suggestion with too few matches is dropped after this long
  maxPerWord: num('COMMUNITY_MAX_PER_WORD', 5),    // competing meanings kept for one Tiv word
  perDay: num('COMMUNITY_SUBMITS_PER_DAY', 15),    // new words one person can suggest per day
});

// "a river", "The River." and "river" count as the same meaning.
export const meaningKey = (s) => norm(s).replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').replace(/^(a|an|the) /, '').trim();

async function sweepWord(kTiv) {
  const cfg = communityCfg();
  const pending = await Contribution.find({ kTiv, status: 'pending' }).lean();
  const plan = planSweep(pending.map((c) => ({ id: String(c._id), count: c.count, createdAt: +new Date(c.createdAt) })), cfg);
  const byId = new Map(pending.map((c) => [String(c._id), c]));
  for (const id of plan.accept) await acceptContribution(byId.get(id));
  if (plan.reject.length) await Contribution.updateMany({ _id: { $in: plan.reject } }, { status: 'rejected', reason: 'Outvoted: fewer matches than another meaning' });
  if (plan.expire.length) await Contribution.updateMany({ _id: { $in: plan.expire } }, { status: 'expired', reason: 'Not enough matches in time' });
}

export async function acceptContribution(c) {
  await importEntries([{ tiv: c.tiv, english: c.english, source: `Community (${c.count} contributors)`, verified: false }]);
  await Contribution.updateOne({ _id: c._id }, { status: 'accepted', reason: '' });
  clearDictionaryCache();
}

export async function submitWord({ tiv, english }, who) {
  const cfg = communityCfg();
  const kTiv = norm(tiv).replace(/\s+/g, ' ');
  const kEn = meaningKey(english);
  if (!kTiv || !kEn) return { status: 'invalid' };

  const known = await Entry.find({ kTiv }).select('english').lean();
  if (known.some((e) => meaningKey(e.english) === kEn)) return { status: 'exists' };

  const mine = (c) => c.contributors.some((x) => x.key === who.key);
  for (let attempt = 0; attempt < 2; attempt++) {
    const existing = await Contribution.findOne({ kTiv, kEn, status: 'pending' });
    if (existing) {
      if (mine(existing)) return { status: 'already', contribution: existing };
      const upd = await Contribution.findOneAndUpdate(
        { _id: existing._id, 'contributors.key': { $ne: who.key } },
        { $push: { contributors: { key: who.key, name: who.name, via: 'submit' } }, $inc: { count: 1 } },
        { new: true }
      );
      await sweepWord(kTiv);
      return { status: 'matched', contribution: upd ?? existing };
    }

    const today = await Contribution.countDocuments({ 'contributors.0.key': who.key, createdAt: { $gt: new Date(Date.now() - 86400000) } });
    if (today >= cfg.perDay) return { status: 'limit' };

    const rivals = await Contribution.find({ kTiv, status: 'pending' }).sort({ count: 1, createdAt: 1 });
    if (rivals.length >= cfg.maxPerWord) {
      // Make room by dropping the suggestion with the fewest matches, but only if it has just one.
      if (rivals[0].count > 1) return { status: 'full' };
      await Contribution.updateOne({ _id: rivals[0]._id }, { status: 'expired', reason: 'Replaced: fewest matches' });
    }
    try {
      const created = await Contribution.create({ tiv, english, kTiv, kEn, contributors: [{ key: who.key, name: who.name, via: 'submit' }], count: 1 });
      await sweepWord(kTiv);
      return { status: 'added', contribution: created };
    } catch (err) {
      if (err.code !== 11000) throw err; // someone suggested the same thing at the same moment: try again as a match
    }
  }
  return { status: 'busy' };
}

export async function agreeWith(id, who) {
  const c = await Contribution.findOne({ _id: id, status: 'pending' });
  if (!c) return { status: 'gone' };
  if (c.contributors.some((x) => x.key === who.key)) return { status: 'already', contribution: c };
  const upd = await Contribution.findOneAndUpdate(
    { _id: id, status: 'pending', 'contributors.key': { $ne: who.key } },
    { $push: { contributors: { key: who.key, name: who.name, via: 'agree' } }, $inc: { count: 1 } },
    { new: true }
  );
  await sweepWord(c.kTiv);
  return { status: 'matched', contribution: upd ?? c };
}

// Runs every hour: drops suggestions that never got enough matches, and uploads that were never used.
export async function maintenance() {
  const cfg = communityCfg();
  const cutoff = new Date(Date.now() - cfg.expireDays * 86400000);
  await Contribution.updateMany(
    { status: 'pending', count: { $lt: cfg.acceptAt }, createdAt: { $lt: cutoff } },
    { status: 'expired', reason: 'Not enough matches in time' }
  );
  await Media.deleteMany({ attached: false, createdAt: { $lt: new Date(Date.now() - 86400000) } });
}
