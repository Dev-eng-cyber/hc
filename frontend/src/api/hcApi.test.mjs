import assert from 'node:assert/strict';
import test from 'node:test';
import { journalQuery } from './journalQuery.ts';

test('journal query keeps page zero and omits empty filters', () => {
  const query = journalQuery({ matricule: '', auteur: '123456A', page: 0, taille: 20 });

  assert.equal(query.get('page'), '0');
  assert.equal(query.get('taille'), '20');
  assert.equal(query.get('auteur'), '123456A');
  assert.equal(query.has('matricule'), false);
});
