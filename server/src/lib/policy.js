// Decides what a person may do with WASEM right now. Pure function, easy to test.
// tier: 'visitor' | 'member' | 'subscriber' | 'admin'
export function decide({ tier, messagesLeft, aiLeft, inScope, subsOn, budgetOk }) {
  if (tier === 'subscriber' || tier === 'admin') return { ai: true };
  const upgrade = subsOn ? 'subscribe' : 'limit'; // a member who hits a limit is offered a pass only when passes are on
  if (messagesLeft <= 0) return { block: true, prompt: tier === 'visitor' ? 'signup' : upgrade, why: 'messages' };
  if (tier === 'visitor') {
    if (!inScope) return { ai: false, prompt: 'signup', why: 'scope' };
    if (aiLeft <= 0) return { ai: false, prompt: 'signup', why: 'ai' };
  } else if (aiLeft <= 0) {
    return { ai: false, prompt: upgrade, why: 'ai' };
  }
  if (!budgetOk) return { ai: false, notice: 'busy', why: 'budget' };
  return { ai: true };
}
