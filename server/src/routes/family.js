import { Router } from 'express';
import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import FamilyTree from '../models/FamilyTree.js';
import Person from '../models/Person.js';
import FamilyMember from '../models/FamilyMember.js';
import { requireAuth } from '../lib/auth.js';
import { checkName, checkNote, checkPersonInput, maskPerson, collectBranch, slugify, canEditPerson, canManageTree } from '../lib/familyRules.js';

const router = Router();
router.use(express.json({ limit: '20kb' }));
const writeLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: Number(process.env.FAMILY_ADDS_PER_DAY || 40), standardHeaders: true, legacyHeaders: false });
const MAX_TREES = Number(process.env.FAMILY_TREES_PER_MEMBER || 3);
const MAX_PEOPLE = Number(process.env.FAMILY_MAX_PEOPLE || 3000);
const validId = (id) => mongoose.isValidObjectId(id);
const first = (u) => String(u.name || 'Member').split(' ')[0].slice(0, 30);
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

// A member is the keeper (who started the tree), an admin, or someone the keeper approved.
async function accessOf(user, tree) {
  if (!user) return { member: false, manager: false, status: null };
  if (canManageTree(user, tree)) return { member: true, manager: true, status: 'member' };
  const m = await FamilyMember.findOne({ treeId: tree._id, userId: user._id }).select('status').lean();
  return { member: m?.status === 'member', manager: false, status: m?.status || null };
}
const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Finding a family: only the family name, place and founder are shown, never the other names.
router.get('/', async (req, res) => {
  const q = String(req.query.q ?? '').trim().slice(0, 60);
  const find = q.length >= 2 ? { $or: [{ name: new RegExp(escapeRe(q), 'i') }, { place: new RegExp(escapeRe(q), 'i') }] } : {};
  const trees = await FamilyTree.find(find).sort({ name: 1 }).limit(60).lean();
  const founders = await Person.find({ _id: { $in: trees.map((t) => t.rootId).filter(Boolean) } }).select('fullName').lean();
  const fname = new Map(founders.map((f) => [String(f._id), f.fullName]));
  const mine = req.user ? await FamilyMember.find({ userId: req.user._id }).select('treeId status').lean() : [];
  const st = new Map(mine.map((m) => [String(m.treeId), m.status]));
  const out = trees.map((t) => ({
    id: String(t._id), name: t.name, slug: t.slug, place: t.place, founder: fname.get(String(t.rootId)) || '',
    status: req.user ? (canManageTree(req.user, t) ? 'member' : st.get(String(t._id)) || null) : null,
  }));
  out.sort((x, y) => (y.status === 'member') - (x.status === 'member'));
  res.json({ trees: out, signedIn: !!req.user, canStart: !!req.user });
});

router.post('/', writeLimit, requireAuth, async (req, res) => {
  const name = checkName(req.body?.name, 'family name'); if (name.error) return bad(res, name.error);
  const founder = checkName(req.body?.founderName, "founder's name"); if (founder.error) return bad(res, founder.error);
  const place = String(req.body?.place ?? '').trim().slice(0, 120);
  const about = String(req.body?.about ?? '').trim().slice(0, 600);
  if (/https?:\/\/|www\./i.test(`${place} ${about}`)) return bad(res, 'Links are not allowed here.');
  if (req.user.role !== 'admin' && (await FamilyTree.countDocuments({ ownerId: req.user._id })) >= MAX_TREES) return bad(res, `You can start up to ${MAX_TREES} family trees.`);
  let slug = slugify(name.value); let i = 2;
  while (await FamilyTree.exists({ slug })) slug = `${slugify(name.value)}-${i++}`;
  const tree = await FamilyTree.create({ name: name.value, slug, place, about, ownerId: req.user._id, ownerName: first(req.user) });
  const root = await Person.create({ treeId: tree._id, fullName: founder.value, gender: 'male', deceased: req.body?.founderDeceased !== false, addedBy: req.user._id, addedByName: first(req.user) });
  tree.rootId = root._id; await tree.save();
  res.status(201).json({ slug });
});

router.get('/:slug', async (req, res) => {
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).lean();
  if (!tree) return bad(res, 'This family tree was not found.', 404);
  const me = req.user || null;
  const acc = await accessOf(me, tree);
  if (!acc.member) {
    const f = await Person.findById(tree.rootId).select('fullName').lean();
    return res.json({ locked: true, tree: { name: tree.name, slug: tree.slug, place: tree.place, founder: f?.fullName || '' }, status: acc.status, signedIn: !!me });
  }
  const people = await Person.find({ treeId: tree._id }).sort({ createdAt: 1 }).limit(MAX_PEOPLE + 1).lean();
  const out = {
    locked: false,
    tree: { id: String(tree._id), name: tree.name, slug: tree.slug, place: tree.place, about: tree.about, rootId: String(tree.rootId), ownerName: tree.ownerName },
    people: people.map((p) => ({ ...maskPerson(p, true), canEdit: canEditPerson(me, p, tree) })),
    canManage: acc.manager, signedIn: true, isAdmin: me.role === 'admin',
  };
  if (acc.manager) {
    const rows = await FamilyMember.find({ treeId: tree._id }).sort({ createdAt: 1 }).limit(500).lean();
    out.requests = rows.filter((r) => r.status === 'pending').map((r) => ({ userId: String(r.userId), name: r.userName, note: r.note }));
    out.members = rows.filter((r) => r.status === 'member').map((r) => ({ userId: String(r.userId), name: r.userName }));
  }
  res.json(out);
});

// Asking to join a family's tree. The keeper decides.
router.post('/:slug/join', writeLimit, requireAuth, async (req, res) => {
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).lean();
  if (!tree) return bad(res, 'This family tree was not found.', 404);
  if ((await accessOf(req.user, tree)).member) return res.json({ status: 'member' });
  const n = checkNote(req.body?.note); if (n.error) return bad(res, n.error);
  if ((await FamilyMember.countDocuments({ userId: req.user._id, status: 'pending' })) >= 10) return bad(res, 'You already have 10 requests waiting. Please wait for answers.');
  await FamilyMember.updateOne({ treeId: tree._id, userId: req.user._id }, { $setOnInsert: { userName: first(req.user), status: 'pending', note: n.value } }, { upsert: true });
  res.status(201).json({ status: 'pending' });
});

async function managed(req, res) {
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).lean();
  if (!tree || !validId(req.params.uid)) { bad(res, 'Not found.', 404); return null; }
  if (!canManageTree(req.user, tree)) { bad(res, 'Only the keeper of this tree can do that.', 403); return null; }
  return tree;
}
router.post('/:slug/requests/:uid/approve', requireAuth, async (req, res) => {
  const tree = await managed(req, res); if (!tree) return;
  const r = await FamilyMember.updateOne({ treeId: tree._id, userId: req.params.uid, status: 'pending' }, { status: 'member' });
  res.json({ ok: r.matchedCount === 1 });
});
router.post('/:slug/requests/:uid/decline', requireAuth, async (req, res) => {
  const tree = await managed(req, res); if (!tree) return;
  await FamilyMember.deleteOne({ treeId: tree._id, userId: req.params.uid, status: 'pending' });
  res.json({ ok: true });
});
router.delete('/:slug/members/:uid', requireAuth, async (req, res) => {
  const tree = await managed(req, res); if (!tree) return;
  await FamilyMember.deleteOne({ treeId: tree._id, userId: req.params.uid });
  res.json({ ok: true });
});

router.post('/:slug/people', writeLimit, requireAuth, async (req, res) => {
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).lean();
  if (!tree) return bad(res, 'This family tree was not found.', 404);
  if (!(await accessOf(req.user, tree)).member) return bad(res, 'Only members of this family can add people.', 403);
  if ((await Person.countDocuments({ treeId: tree._id })) >= MAX_PEOPLE) return bad(res, 'This tree is full.');
  const type = req.body?.type;
  const parentId = req.body?.parentId;
  if (!['child', 'wife'].includes(type) || !validId(parentId)) return bad(res, 'Choose who to add this person under.');
  const parent = await Person.findOne({ _id: parentId, treeId: tree._id }).lean();
  if (!parent) return bad(res, 'That person is not in this tree.', 404);
  const c = checkPersonInput({ ...req.body, gender: type === 'wife' ? 'female' : req.body?.gender });
  if (c.error) return bad(res, c.error);
  const doc = { treeId: tree._id, ...c.value, addedBy: req.user._id, addedByName: first(req.user) };
  if (type === 'wife') {
    if (parent.gender !== 'male' || parent.relation !== 'blood') return bad(res, 'A wife can only be added to a man of the family.');
    Object.assign(doc, { relation: 'spouse', spouseOf: parent._id });
  } else {
    if (parent.gender !== 'male' || parent.relation !== 'blood') return bad(res, 'Children are added under the father.');
    Object.assign(doc, { relation: 'blood', fatherId: parent._id });
    if (req.body?.motherId) {
      if (!validId(req.body.motherId)) return bad(res, 'Choose one of his wives as the mother.');
      const mum = await Person.findOne({ _id: req.body.motherId, treeId: tree._id, relation: 'spouse', spouseOf: parent._id }).select('_id').lean();
      if (!mum) return bad(res, 'The mother must be one of his wives.');
      doc.motherId = mum._id;
    }
  }
  const p = await Person.create(doc);
  res.status(201).json({ id: String(p._id) });
});

router.patch('/:slug/people/:id', writeLimit, requireAuth, async (req, res) => {
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).lean();
  if (!tree || !validId(req.params.id)) return bad(res, 'Not found.', 404);
  const p = await Person.findOne({ _id: req.params.id, treeId: tree._id }).lean();
  if (!p) return bad(res, 'Not found.', 404);
  if (!(await accessOf(req.user, tree)).member || !canEditPerson(req.user, p, tree)) return bad(res, 'You can only change people you added.', 403);
  const c = checkPersonInput({ ...req.body, gender: p.relation === 'spouse' ? 'female' : (p.gender) });
  if (c.error) return bad(res, c.error);
  await Person.updateOne({ _id: p._id }, c.value);
  res.json({ ok: true });
});

router.delete('/:slug/people/:id', requireAuth, async (req, res) => {
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).lean();
  if (!tree || !validId(req.params.id)) return bad(res, 'Not found.', 404);
  if (!canManageTree(req.user, tree)) return bad(res, 'Only the keeper of this tree or an admin can remove people.', 403);
  const p = await Person.findOne({ _id: req.params.id, treeId: tree._id }).lean();
  if (!p) return bad(res, 'Not found.', 404);
  if (String(tree.rootId) === String(p._id)) return bad(res, 'The founder cannot be removed.');
  if (p.relation === 'spouse') {
    await Person.updateMany({ treeId: tree._id, motherId: p._id }, { motherId: null }); // her children stay with their father
    await Person.deleteOne({ _id: p._id });
    return res.json({ removed: 1 });
  }
  const all = await Person.find({ treeId: tree._id }).select('fatherId spouseOf').lean();
  const ids = [...collectBranch(all, p._id)];
  await Person.deleteMany({ _id: { $in: ids } });
  res.json({ removed: ids.length });
});

router.delete('/:slug', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') return bad(res, 'Admins only.', 403);
  const tree = await FamilyTree.findOne({ slug: String(req.params.slug) }).select('_id').lean();
  if (!tree) return bad(res, 'Not found.', 404);
  await Person.deleteMany({ treeId: tree._id });
  await FamilyMember.deleteMany({ treeId: tree._id });
  await FamilyTree.deleteOne({ _id: tree._id });
  res.json({ ok: true });
});

export default router;
