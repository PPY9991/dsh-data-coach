import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const home = await mkdtemp(path.join(tmpdir(), 'data-coach-test-'))
process.env.DSH_HOME = home
// Seed an older archive with legacy manual study-time data to verify it is dropped on read.
await mkdir(path.join(home, 'data-coach'), { recursive: true })
await writeFile(path.join(home, 'data-coach', 'state.json'), JSON.stringify({
  version: 1,
  studyLog: { '2026-12-28': { minutes: 15, sessions: 1 } },
  history: [
    { at: '2026-12-28T00:00:00.000Z', type: 'ui:log_study', detail: '15 分钟' },
    { at: '2026-12-28T00:00:00.000Z', type: 'coach:log_study', detail: '30 分钟' },
    { at: '2026-12-28T00:00:00.000Z', type: 'ui:update_settings', detail: '每日 45 分钟' },
  ],
}))

const { apply } = await import('../lib/index.js')

let tool
let routeHandler
const sections = []
apply({
  effect(fn) { fn() },
  systemPrompt: { section(section) { sections.push(section); return () => {} } },
  tools: { register(value) { tool = value; return () => {} } },
  webServer: { register(route) { routeHandler = route.handler; return () => {} } },
})

const server = http.createServer((req, res) => routeHandler(req, res))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}/data-coach-api`
const REVIEW = '## 这次真正想明白的\n\n你一开始把退款率上升直接归因于产品质量。我们先区分了比率变化来自分子、分母还是结构变化，再通过假设和验证把结论收窄。你现在能说出“先定义问题，再验证假设”，这就是本次最重要的进步。\n\n## 下一步\n\n下一次遇到指标异动，先写清口径、时间范围和对比基准，再决定收集什么证据。'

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

test.after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await rm(home, { recursive: true, force: true })
})

test('apply registers protocol, tool and route', () => {
  assert.equal(sections.length, 1)
  assert.equal(sections[0].name, 'data-coach:teaching-protocol')
  assert.equal(tool.name, 'data_coach')
  assert.equal(typeof routeHandler, 'function')
  assert.deepEqual(tool.parameters.action.enum, ['status', 'complete_lesson', 'complete_project', 'set_focus'])
  assert.equal(tool.parameters.minutes, undefined)
  assert.doesNotMatch(tool.description, /log_study|学习时长/)
})

test('bootstrap returns full curriculum, drops legacy study time and keeps progress data', async () => {
  const { status, body } = await getJson(`${base}/bootstrap`)
  assert.equal(status, 200)
  assert.equal(body.curriculum.stages.length, 11)
  const lessons = body.curriculum.stages.flatMap((stage) => stage.lessons)
  assert.equal(lessons.length, 48)
  assert.equal(body.stats.doneLessons, 0)
  assert.equal(body.stats.totalLessons, 48)
  assert.equal(body.stats.graduatedStages, 0)
  assert.equal(body.stats.totalStages, 11)
  assert.equal(body.stats.nextLessonId, 's0-l1')
  assert.equal(body.stats.nextAction.type, 'lesson')
  assert.equal(body.stats.nextAction.stageId, 's0')
  assert.equal(body.stats.nextAction.lessonId, 's0-l1')
  assert.equal(body.state.focus.lessonId, 's0-l1')
  assert.equal(body.state.studyLog, undefined)
  assert.equal(body.stats.totalMinutes, undefined)
  assert.equal(body.stats.activeDays, undefined)
  assert.equal(body.stats.streak, undefined)
  assert.deepEqual(body.state.history.map((entry) => entry.type), ['ui:update_settings'])
  const coachStatus = await tool.execute({ action: 'status' })
  assert.match(coachStatus.summary, /固定案例：北辰零售/)
  assert.match(coachStatus.summary, /## 本节教学锚点/)
  assert.match(coachStatus.summary, /讲解示范 → 带着练习 → 独立尝试/)
  assert.doesNotMatch(coachStatus.summary, /先用 1 个诊断问题确认状态/)
})

test('coach tool enforces evidence and persists mastery', async () => {
  await assert.rejects(() => tool.execute({ action: 'complete_lesson', lessonId: 's0-l1' }), /需要 evidence/)
  await assert.rejects(() => tool.execute({
    action: 'complete_lesson', lessonId: 's0-l1', mastery: 2,
    evidence: '能复述四问框架，但还没有完成迁移。', review: REVIEW,
  }), /只有达到掌握度 L3/)
  await assert.rejects(() => tool.execute({
    action: 'complete_lesson', lessonId: 's0-l1', mastery: 3,
    evidence: '能用四问拆解一个退款率上升的问题，并说明假设与验证方式。',
  }), /需要 review/)
  const result = await tool.execute({
    action: 'complete_lesson', lessonId: 's0-l1', mastery: 3,
    evidence: '能用四问拆解一个退款率上升的问题，并说明假设与验证方式。',
    review: REVIEW,
  })
  assert.match(result.summary, /已毕业阶段 0\/11/)
  assert.match(result.summary, /课时通过 1\/48/)
  assert.match(result.summary, /s0-l2/)
  assert.match(result.summary, /复盘已保存在数据实验室/)
  assert.match(result.summary, /用户：/)
  assert.match(result.summary, /## 上次学习记录/)
  assert.doesNotMatch(result.summary, /老师|同学|学员|学习者|教练|导师|助教/)

  const { body } = await getJson(`${base}/bootstrap`)
  assert.equal(body.stats.doneLessons, 1)
  assert.equal(body.state.lessons['s0-l1'].mastery, 3)
  assert.equal(body.state.lessons['s0-l1'].review.content, REVIEW)
  assert.equal(body.state.lessons['s0-l1'].review.export.status, 'not_configured')
  assert.equal(body.state.focus.lessonId, 's0-l1')
  assert.equal(body.stats.nextLessonId, 's0-l2')
})

test('UI actions only change focus and settings; manual time logging is rejected', async () => {
  let response = await postJson(`${base}/action`, { type: 'setFocus', lessonId: 's0-l2' })
  assert.equal(response.status, 200)
  assert.equal(response.body.stats.doneLessons, 1)
  assert.equal(response.body.state.focus.lessonId, 's0-l2')

  response = await postJson(`${base}/action`, { type: 'toggleLesson', lessonId: 's0-l2' })
  assert.equal(response.status, 400)
  assert.match(response.body.error, /未知操作/)

  response = await postJson(`${base}/action`, { type: 'logStudy', minutes: 30 })
  assert.equal(response.status, 400)
  assert.match(response.body.error, /未知操作/)
  await assert.rejects(() => tool.execute({ action: 'log_study', minutes: 30 }), /未知的 data_coach action/)

  response = await postJson(`${base}/action`, { type: 'updateSettings', name: '小析', dailyMinutes: 60 })
  assert.equal(response.body.state.learner.name, '小析')
  assert.equal(response.body.state.learner.dailyMinutes, 60)
  assert.equal(response.body.state.studyLog, undefined)
  assert.equal(response.body.stats.totalMinutes, undefined)
})

test('project completion early does not graduate or jump; finishing lessons auto-graduates once', async () => {
  const { body: initial } = await getJson(`${base}/bootstrap`)
  const stage = initial.curriculum.stages[0]
  await assert.rejects(() => tool.execute({
    action: 'complete_project', stageId: 's0', mastery: 3,
    evidence: '交付了问题定义单、干系人地图与数据请求清单。',
  }), /需要 review/)
  const result = await tool.execute({
    action: 'complete_project', stageId: 's0', mastery: 3,
    evidence: '交付了问题定义单、干系人地图与数据请求清单。',
    review: `${REVIEW}\n\n项目：${'问题定义单、干系人地图与数据请求清单'}`,
  })
  assert.match(result.summary, /项目通过 1\/11/)
  assert.match(result.summary, new RegExp(`项目已通过，还差 ${stage.lessons.length - 1} 节课`))
  const { body } = await getJson(`${base}/bootstrap`)
  assert.equal(body.state.projects.s0.done, true)
  assert.equal(body.state.projects.s0.review.export.status, 'not_configured')
  assert.equal(body.stats.doneProjects, 1)
  assert.equal(body.stats.graduatedStages, 0)
  assert.equal(body.stats.stages.find((item) => item.id === 's0').graduated, false)
  assert.equal(body.stats.stages.find((item) => item.id === 's0').projectDone, true)
  assert.equal(body.stats.nextAction.type, 'lesson')
  assert.equal(body.stats.nextAction.lessonId, 's0-l2')
  assert.equal(body.state.focus.stageId, 's0')
  assert.equal(body.state.focus.lessonId, 's0-l2')

  let lastResult
  const finalLesson = stage.lessons[stage.lessons.length - 1]
  for (const lesson of stage.lessons.slice(1)) {
    lastResult = await tool.execute({
      action: 'complete_lesson', lessonId: lesson.id, mastery: 3,
      evidence: `完成《${lesson.title}》的迁移练习并说明判断依据。`,
      review: `${REVIEW}\n\n本次记录：${lesson.title}（${lesson.id}）。`,
    })
  }
  assert.match(lastResult.summary, /已毕业，累计 1\/11 个阶段/)
  let after = (await getJson(`${base}/bootstrap`)).body
  assert.equal(after.stats.graduatedStages, 1)
  assert.equal(after.stats.doneLessons, stage.lessons.length)
  assert.equal(after.stats.doneProjects, 1)
  assert.equal(after.stats.stages.find((item) => item.id === 's0').graduated, true)
  assert.equal(after.stats.nextAction.type, 'lesson')
  assert.equal(after.stats.nextAction.stageId, 's1')
  assert.equal(after.stats.nextAction.lessonId, 's1-l1')
  assert.equal(after.state.focus.stageId, 's1')
  assert.equal(after.state.focus.lessonId, 's1-l1')

  const retakeProject = await tool.execute({
    action: 'complete_project', stageId: 's0', mastery: 4,
    evidence: '再次评审问题定义单、干系人地图与数据请求清单，补充了关键取舍。',
    review: `${REVIEW}\n\n复评记录：在原有交付物上补充了指标口径。`,
  })
  assert.match(retakeProject.summary, /此前已毕业，累计仍为 1\/11 个阶段/)
  const retakeLesson = await tool.execute({
    action: 'complete_lesson', lessonId: finalLesson.id, mastery: 4,
    evidence: '重新解释最后一节的迁移案例，并说明两种解法的取舍。',
    review: `${REVIEW}\n\n复验记录：补充了反例与适用边界。`,
  })
  assert.match(retakeLesson.summary, /此前已毕业，累计仍为 1\/11 个阶段/)
  after = (await getJson(`${base}/bootstrap`)).body
  assert.equal(after.stats.graduatedStages, 1)
  assert.equal(after.state.focus.stageId, 's1')
  assert.equal(after.state.focus.lessonId, 's1-l1')
})

test('invalid requests fail clearly', async () => {
  let response = await postJson(`${base}/action`, { type: 'doesNotExist' })
  assert.equal(response.status, 400)
  assert.match(response.body.error, /未知操作/)

  response = await postJson(`${base}/action`, { type: 'addNote', text: '   ' })
  assert.equal(response.status, 400)
  assert.match(response.body.error, /未知操作/)

  response = await postJson(`${base}/action`, { type: 'toggleLesson', lessonId: 'not-a-lesson' })
  assert.equal(response.status, 400)

  const invalid = await fetch(`${base}/action`, { method: 'POST', body: '{bad json' })
  assert.equal(invalid.status, 400)
  const missing = await getJson(`${base}/missing`)
  assert.equal(missing.status, 404)
})

test('reset clears progress and stays clean', async () => {
  const response = await postJson(`${base}/action`, { type: 'reset' })
  assert.equal(response.status, 200)
  assert.equal(response.body.stats.doneLessons, 0)
  assert.equal(response.body.stats.doneProjects, 0)
  assert.equal(response.body.stats.graduatedStages, 0)
  assert.equal(response.body.stats.totalMinutes, undefined)
  const { body } = await getJson(`${base}/bootstrap`)
  assert.equal(body.state.focus.lessonId, 's0-l1')
  assert.equal(body.state.studyLog, undefined)
  assert.deepEqual(body.state.notes, [])
})

test('all lessons complete with project pending points to project review and graduates on project completion', async () => {
  const { body: initial } = await getJson(`${base}/bootstrap`)
  const stage = initial.curriculum.stages[0]
  let lastResult
  for (const lesson of stage.lessons) {
    lastResult = await tool.execute({
      action: 'complete_lesson', lessonId: lesson.id, mastery: 3,
      evidence: `完成《${lesson.title}》的迁移练习并说明判断依据。`,
      review: `${REVIEW}\n\n本次记录：${lesson.title}（${lesson.id}）。`,
    })
  }
  assert.match(lastResult.summary, /课时已全部通过，还差阶段项目评审，本章尚未毕业/)
  let body = (await getJson(`${base}/bootstrap`)).body
  assert.equal(body.stats.doneLessons, stage.lessons.length)
  assert.equal(body.stats.doneProjects, 0)
  assert.equal(body.stats.graduatedStages, 0)
  assert.equal(body.stats.stages.find((item) => item.id === 's0').projectDone, false)
  assert.equal(body.stats.nextAction.type, 'project')
  assert.equal(body.stats.nextAction.stageId, 's0')
  assert.equal(body.stats.nextAction.title, stage.project.title)
  assert.equal(body.state.focus.lessonId, stage.lessons[stage.lessons.length - 1].id)

  const result = await tool.execute({
    action: 'complete_project', stageId: 's0', mastery: 3,
    evidence: '交付了问题定义单、干系人地图与数据请求清单并通过阶段项目评审。',
    review: `${REVIEW}\n\n项目：${'问题定义单、干系人地图与数据请求清单'}`,
  })
  assert.match(result.summary, /已毕业，累计 1\/11 个阶段/)
  body = (await getJson(`${base}/bootstrap`)).body
  assert.equal(body.stats.graduatedStages, 1)
  assert.equal(body.stats.doneProjects, 1)
  assert.equal(body.stats.stages.find((item) => item.id === 's0').graduated, true)
  assert.equal(body.stats.nextAction.stageId, 's1')
  assert.equal(body.stats.nextAction.lessonId, 's1-l1')
  assert.equal(body.state.focus.lessonId, 's1-l1')
})
