import FamilyTree from '../models/FamilyTree.js';
import Person from '../models/Person.js';

// Makes sure the founding "Muemue family" tree exists, so the Family trees page is never empty.
export async function ensureMuemueTree() {
  if (await FamilyTree.exists({ slug: 'muemue' })) return;
  const tree = await FamilyTree.create({
    name: 'Muemue family', slug: 'muemue', place: 'Mbawuar, Mbadede, Ihugh, Vandeikya, Benue State',
    about: 'The Muemue family of Mbawuar. Family members can sign in and add their branch.',
  });
  const root = await Person.create({
    treeId: tree._id, fullName: 'Muemue', gender: 'male', deceased: true,
    bio: 'Founding ancestor of the Muemue family of Mbawuar, Mbadede, Ihugh, Vandeikya LGA, Benue State.', addedByName: 'Tiv People',
  });
  tree.rootId = root._id; await tree.save();
  console.log('Created the Muemue family tree.');
}
