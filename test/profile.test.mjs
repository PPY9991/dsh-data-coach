import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');
const host = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8');

test('profile starts as a saved summary and only opens the form on request', () => {
  assert.match(source, /const \[profileEditing, setProfileEditing\] = useState\(false\)/);
  assert.match(source, /editing \? profileForm : profileSummary/);
  assert.match(source, /h\('button', \{ type: 'button', className: 'dc-btn dc-btn-primary dc-btn-sm', disabled: Boolean\(busy\), onClick: onEdit \}, '编辑档案'\)/);
  assert.match(source, /h\('form', \{ className: 'dc-profile-form', onSubmit: submitSettings \}/);
  assert.match(source, /type: 'submit'[\s\S]*?savePending \? '保存中…' : '保存档案'/);
});

test('saving acknowledges the learner, closes the editor, and persists the draft through the host action', () => {
  assert.match(source, /type: 'updateSettings', name: settings\.name, goal: settings\.goal, dailyMinutes: settings\.dailyMinutes, obsidianVault: settings\.obsidianVault \|\| ''/);
  assert.match(source, /const saveSettings = async \(\) => \{[\s\S]*?if \(result\) \{[\s\S]*?setSettings\(learnerDraft\(result\.state\.learner\)\);[\s\S]*?setProfileEditing\(false\);[\s\S]*?\}[\s\S]*?return result;[\s\S]*?\};/);
  assert.match(source, /onCancelEdit: cancelEditProfile/);
  assert.match(source, /const cancelEditProfile = \(\) => \{[\s\S]*?setSettings\(learnerDraft\(state\.learner\)\);[\s\S]*?setProfileEditing\(false\);/);
  assert.match(host, /return \{ message: '学习档案已保存。' \}/);
  assert.doesNotMatch(source + host, /学习设置/);
});
