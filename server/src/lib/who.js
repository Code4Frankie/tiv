import { visitorIdOf } from './access.js';

// Who is acting: a signed-in member or an anonymous visitor (identified by the random id in their browser).
export function whoIs(req) {
  if (req.user) {
    return { key: `user:${req.user._id}`, name: req.user.name.split(' ')[0].slice(0, 30), role: req.user.role === 'admin' ? 'admin' : 'member', userId: req.user._id };
  }
  const v = visitorIdOf(req);
  return v ? { key: `visitor:${v}`, name: 'Visitor', role: 'visitor', userId: null } : null;
}
