import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import path from 'node:path'
import posix from 'node:path/posix'
import { appendFile, mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'

const root = await mkdtemp(path.join(tmpdir(), 'data-lab-obsidian-test-'))
const home = path.join(root, 'home')
const vault = path.join(root, 'MyVault')
await mkdir(home)
await mkdir(vault)
process.env.DSH_HOME = home

const { apply } = await import('../lib/index.js')

let tool
let routeHandler
apply({
  effect(fn) { fn() },
  systemPrompt: { section() { return () => {} } },
  tools: { register(value) { tool = value; return () => {} } },
  webServer: { register(route) { routeHandler = route.handler; return () => {} } },
})

const server = http.createServer((req, res) => routeHandler(req, res))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}/data-coach-api`

async function getJson(url) {
  const response = await fetch(url)
  return { status: response.status, body: await response.json() }
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

const preview = (kind, id) => postJson(`${base}/obsidian/preview`, { kind, id })
const write = (kind, id) => postJson(`${base}/obsidian/write`, { kind, id })
const REVIEW = '## 这次真正想明白的\n\n你一开始把退款率上升直接归因于产品质量。我们先区分了比率变化来自分子、分母还是结构变化，再通过假设和验证把结论收窄。你现在能说出“先定义问题，再验证假设”，这就是本次最重要的进步。\n\n## 下一步\n\n下一次遇到指标异动，先写清口径、时间范围和对比基准，再决定收集什么证据。'

test.after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await rm(root, { recursive: true, force: true })
})

test('personalized reviews are saved on completion and previewable before a vault exists', async () => {
  assert.doesNotMatch(tool.parameters.action.enum.join(','), /add_note|delete_note/)
  const { status, body } = await getJson(`${base}/bootstrap`)
  assert.equal(status, 200)
  assert.equal(body.state.learner.obsidianVault, '')
  assert.deepEqual(body.state.notes, [])

  const missing = await preview('lesson', 's0-l1')
  assert.equal(missing.status, 400)
  assert.match(missing.body.error, /还没有生成/)

  const completed = await tool.execute({
    action: 'complete_lesson', lessonId: 's0-l1', mastery: 3,
    evidence: '能用四问拆解一个退款率上升的问题，并说明假设与验证方式。', review: REVIEW,
  })
  assert.match(completed.summary, /个性化复盘已保存在数据实验室/)

  const result = await preview('lesson', 's0-l1')
  assert.equal(result.status, 200)
  assert.equal(result.body.kind, 'lesson')
  assert.equal(result.body.id, 's0-l1')
  assert.equal(result.body.configured, false)
  assert.equal(result.body.exists, false)
  assert.equal(result.body.vaultError, '')
  assert.match(result.body.relativePath, /^Data Lab\/复盘\/lesson-reviews0-l1 .+\.md$/)
  assert.equal(result.body.absolutePath, '')
  assert.equal(result.body.reviewContent, REVIEW)
  assert.match(result.body.content, /^---\ntitle: /)
  assert.match(result.body.content, /^type: "data-lab-review"$/m)
  assert.match(result.body.content, /^kind: "lesson"$/m)
  assert.match(result.body.content, /^## 这次真正想明白的$/m)

  const blocked = await write('lesson', 's0-l1')
  assert.equal(blocked.status, 200)
  assert.equal(blocked.body.status, 'not_configured')
  assert.equal(blocked.body.created, false)
  assert.match(blocked.body.message, /还没有设置 Obsidian 仓库/)
  assert.equal(blocked.body.state.lessons['s0-l1'].review.export.status, 'not_configured')

  const legacy = await postJson(`${base}/action`, { type: 'addNote', text: '旧接口' })
  assert.equal(legacy.status, 400)
  assert.match(legacy.body.error, /未知操作/)
})

test('vault path must be an existing absolute directory before it is saved', async () => {
  let response = await postJson(`${base}/action`, { type: 'updateSettings', obsidianVault: 'relative/vault' })
  assert.equal(response.status, 400)
  assert.match(response.body.error, /完整绝对路径/)

  response = await postJson(`${base}/action`, { type: 'updateSettings', obsidianVault: path.join(root, 'missing-vault') })
  assert.equal(response.status, 400)
  assert.match(response.body.error, /找不到 Obsidian 仓库/)

  response = await postJson(`${base}/action`, { type: 'updateSettings', obsidianVault: vault })
  assert.equal(response.status, 200)
  assert.equal(response.body.state.learner.obsidianVault, vault)
})

test('a review exports as a standalone note and never overwrites edits in Obsidian', async () => {
  let response = await preview('lesson', 's0-l1')
  assert.equal(response.status, 200)
  assert.equal(response.body.configured, true)
  assert.equal(response.body.exists, false)
  const previewed = response.body
  assert.equal(previewed.vaultError, '')
  assert.ok(previewed.absolutePath.startsWith(`${vault}${path.sep}`))
  assert.equal(previewed.absolutePath, path.join(vault, ...previewed.relativePath.split('/')))
  assert.match(previewed.content, /^type: "data-lab-review"$/m)
  assert.match(previewed.content, /^# .+ · 个性化复盘$/m)
  assert.match(previewed.content, /^> \[!note\] 学习复盘$/m)
  assert.match(previewed.content, /^## 这次真正想明白的$/m)
  assert.doesNotMatch(previewed.content, /^## 练习$/m)

  response = await write('lesson', 's0-l1')
  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'written')
  assert.equal(response.body.created, true)
  assert.equal(response.body.existed, false)
  assert.equal(response.body.relativePath, previewed.relativePath)
  assert.equal(response.body.state.lessons['s0-l1'].review.export.status, 'written')
  const onDisk = await readFile(previewed.absolutePath, 'utf8')
  assert.equal(onDisk, previewed.content)

  const marker = '\n\n- 我自己补充的手写笔记，插件不能覆盖。\n'
  await appendFile(previewed.absolutePath, marker, 'utf8')
  response = await preview('lesson', 's0-l1')
  assert.equal(response.body.exists, true)

  response = await write('lesson', 's0-l1')
  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'exists')
  assert.equal(response.body.created, false)
  assert.equal(response.body.existed, true)
  assert.match(response.body.message, /未改动原文件/)
  assert.equal(await readFile(previewed.absolutePath, 'utf8'), previewed.content + marker)
})

test('project reviews export independently and reset keeps the vault setting and files', async () => {
  const projectReview = `${REVIEW}\n\n阶段项目：问题定义单、干系人地图与数据请求清单。`
  const completed = await tool.execute({
    action: 'complete_project', stageId: 's0', mastery: 3,
    evidence: '交付了问题定义单、干系人地图与数据请求清单。', review: projectReview,
  })
  assert.match(completed.summary, /项目通过 1\/11/)

  let response = await preview('project', 's0')
  assert.equal(response.status, 200)
  assert.equal(response.body.exists, true)
  assert.match(response.body.relativePath, /^Data Lab\/复盘\/project-reviews0 .+\.md$/)
  assert.equal(response.body.reviewContent, projectReview)
  assert.match(response.body.content, /^kind: "project"$/m)
  assert.match(response.body.content, /^## 这次真正想明白的$/m)
  const target = response.body.absolutePath
  assert.ok((await stat(target)).isFile())
  assert.equal(await readFile(target, 'utf8'), response.body.content)

  const rejectedTime = await postJson(`${base}/action`, { type: 'logStudy', minutes: 45 })
  assert.equal(rejectedTime.status, 400)
  assert.match(rejectedTime.body.error, /未知操作/)
  response = await postJson(`${base}/action`, { type: 'reset' })
  assert.equal(response.status, 200)
  assert.equal(response.body.stats.totalMinutes, undefined)
  assert.equal(response.body.state.studyLog, undefined)
  assert.equal(response.body.stats.doneLessons, 0)
  assert.equal(response.body.stats.doneProjects, 0)
  assert.equal(response.body.state.learner.obsidianVault, vault)
  assert.ok((await stat(target)).isFile())

  const bootstrap = await getJson(`${base}/bootstrap`)
  assert.equal(bootstrap.body.state.learner.obsidianVault, vault)
})

test('all 48 lesson and 11 project reviews auto-export with safe unique paths', async () => {
  const { body: bootstrap } = await getJson(`${base}/bootstrap`)
  const previews = []
  for (const stage of bootstrap.curriculum.stages) {
    for (const lesson of stage.lessons) {
      const review = `${REVIEW}\n\n本节记录：${lesson.title}（${lesson.id}）。`
      const completed = await tool.execute({
        action: 'complete_lesson', lessonId: lesson.id, mastery: 3,
        evidence: `在《${lesson.title}》中完成迁移练习并说明判断依据。`, review,
      })
      assert.match(completed.summary, /个性化复盘/)
      const result = await preview('lesson', lesson.id)
      assert.equal(result.status, 200)
      assert.equal(result.body.exists, true)
      assert.equal(result.body.reviewContent, review)
      previews.push(result.body)
    }
    const projectReview = `${REVIEW}\n\n项目记录：${stage.project.title}（${stage.id}）。`
    const completed = await tool.execute({
      action: 'complete_project', stageId: stage.id, mastery: 3,
      evidence: `交付《${stage.project.title}》并通过项目评审。`, review: projectReview,
    })
    assert.match(completed.summary, /个性化复盘/)
    const result = await preview('project', stage.id)
    assert.equal(result.status, 200)
    assert.equal(result.body.exists, true)
    assert.equal(result.body.reviewContent, projectReview)
    previews.push(result.body)
  }
  assert.equal(previews.length, 48 + 11)
  const files = new Set()
  for (const note of previews) {
    const baseName = posix.basename(note.relativePath)
    assert.doesNotMatch(baseName, /[\\/:*?"<>|#^[\]]/)
    assert.ok(baseName.endsWith('.md'))
    assert.ok(!note.relativePath.includes('..'))
    assert.ok(!files.has(note.relativePath), `duplicate path ${note.relativePath}`)
    files.add(note.relativePath)
  }
  for (const note of previews) {
    assert.match(note.relativePath, /^Data Lab\/复盘\//)
    assert.match(note.content, /^---\n/)
    assert.match(note.content, /^type: "data-lab-review"$/m)
    assert.match(note.content, new RegExp(`^kind: "${note.kind}"$`, 'm'))
    assert.match(note.content, /^# .+ · 个性化复盘$/m)
    assert.match(note.content, /^> \[!note\] 学习复盘$/m)
    assert.match(note.content, /^## 这次真正想明白的$/m)
    assert.equal(note.reviewContent.includes(note.kind === 'lesson' ? '本节记录：' : '项目记录：'), true)
  }
})
