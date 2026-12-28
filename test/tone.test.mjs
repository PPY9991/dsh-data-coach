import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const files = [
  '../lib/client.js',
  '../lib/curriculum.js',
  '../lib/index.js',
  '../locale/zh.json',
  '../README.md',
  '../docs/DETAIL.md',
]
const classroomRoles = /老师|同学|学员|学习者|教练|导师|助教/

test('product copy and AI protocol stay in a direct, equal product voice', async () => {
  for (const file of files) {
    const content = await readFile(new URL(file, import.meta.url), 'utf8')
    assert.doesNotMatch(content, classroomRoles, `${file} should not use classroom role labels`)
  }
  const host = await readFile(new URL('../lib/index.js', import.meta.url), 'utf8')
  assert.match(host, /直接以“你”称呼对方/)
  assert.match(host, /学习复盘/)
})

test('learner-facing action labels avoid classroom-style acceptance wording', async () => {
  const client = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8')
  for (const label of ['检验掌握度', '评审项目', '本次学习复盘', '掌握度依据']) {
    assert.ok(client.includes(label), `missing label: ${label}`)
  }
  for (const legacy of ['提交验收', '复习答辩', '老师写给你的复盘', '你好，新同学']) {
    assert.ok(!client.includes(legacy), `legacy label still present: ${legacy}`)
  }
})

test('beginner teaching demonstrates first and keeps one continuous case', async () => {
  const host = await readFile(new URL('../lib/index.js', import.meta.url), 'utf8')
  const client = await readFile(new URL('../lib/client.js', import.meta.url), 'utf8')
  assert.match(host, /先教后问/)
  assert.match(host, /讲解示范/)
  assert.match(host, /固定案例/)
  assert.match(host, /不要用连续追问代替教学/)
  assert.doesNotMatch(host, /先问一个能暴露理解程度的问题/)
  assert.doesNotMatch(host, /若不确定水平，先用一道诊断题判断/)
  assert.doesNotMatch(client, /请先诊断/)
  assert.match(client, /不要开场让我回答诊断题/)
  assert.match(client, /本阶段固定案例/)
  assert.match(client, /讲解示范/)
})
