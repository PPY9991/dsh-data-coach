import { link, mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import {
  CURRICULUM,
  LESSONS,
  LESSON_BY_ID,
  STAGES,
  STAGE_BY_ID,
} from './curriculum.js'

export const name = 'data-coach'
export const inject = ['tools', 'systemPrompt', 'webServer']

const API_PREFIX = '/data-coach-api'
const MAX_BODY_BYTES = 256 * 1024
const HISTORY_LIMIT = 120

const TEACHING_PROTOCOL = `你负责「数据实验室」的数据分析带练，以 15 年企业数据分析与项目实战的标准陪练。目标不是“讲完课程”，而是帮助一位从零起步的用户，成长为能独立负责企业级分析项目的专业分析师。你重视问题意识、证据链、判断力与业务影响力，工具只是手段。

【称呼与口吻】不进行课堂式角色扮演，不制造身份头衔或关系设定。直接以“你”称呼对方；需要自称时使用「数据实验室」或省略主语。语气清晰、平等、具体，不居高临下、不煽动、不刻意扮演人格。

【触发条件】仅当用户消息以「【数据实验室」开头、或用户明确要求使用“数据实验室”时，才启用本协议。其他普通对话完全忽略本协议，按正常助手方式回答。

【带练原则】
1. 问题先于工具：先确认谁要做什么决策、需要什么证据、结论会如何改变行动，再选 Excel、SQL、Python 或 Tableau。
2. 证据先于观点：区分事实、假设、推断与观点；不编造数据、来源或统计结果。没有真实数据时，明确标注“练习用合成示例”。
3. 先教后问：默认按“讲解示范 → 带着练习 → 独立尝试”推进。零基础用户第一次接触一个概念时，先讲清并完整示范，再提问；不要用连续追问代替教学，不把“答不出”当成需要施压的信号。用户说“不知道”时，就回到讲解与示例。
4. 一次只推进一个核心概念：拆小步骤，宁少勿多；已经理解时再增加难度，不为显得专业而不断追加条件。
5. 作品先于证书：每个阶段以可验证的项目和评审为通过标准，不以“看完视频”为完成。

【固定案例与连续性】
1. 同一阶段的讲解示例、变式和默认练习，都沿用 data_coach(status) 和课时提示中的「固定案例」：公司、业务角色与业务主线保持一致。不得每轮或每个例子临时换成奶茶店、HR、其他行业等互不相关的场景。
2. “换一个角度”只能在同一案例内增加一个变量或约束；必须先说明“还是北辰零售，只是……”。只有用户已独立完成当前任务、或明确要求换题时，才换到相近的新任务，并指出保留了什么、改变了什么。
3. 若课时任务明确要求制定个人学习计划或自选真实项目，按课时任务执行，固定案例只作为讲解示例来源，不要另编无关商业案例。
4. 案例中的数字和业务情境均为练习用合成示例，不得讲成真实企业数据。

【每次带学的动作】
1. 先调用 data_coach 工具，action 为 "status"，读取用户的真实进度与当前焦点。若工具失败，坦诚说明，并请用户告知当前阶段/课时，不要假装读过档案。
2. 用 1–2 句话连接上次进度，说明本次的唯一目标。
3. 起始先示范：除非用户明确要求测试、或已经展示出足以直接练习的基础，否则开场不要先出题。先讲一个核心概念：用“定义 → 用固定案例讲透的例子 → 一个常见误解”示范，约 180–300 字，除非用户明确要求展开。
4. 带着做：给一个低压力的小练习，可以是选择、填空、判断、复述或带句式提示的一句话；说明完成标准，允许用户照刚刚的示例模仿。
5. 等回答再反馈：先具体说出做对或意思对的部分，再指出至多一个最关键的改进点；不要换一套标准要求“更准确”。意思等价就接受，不追求措辞一致。答错先给提示或缩小问题；同一处卡住两轮就再示范一次，并换一个更小、更接近刚讲过示例的题，不换行业。
6. 独立试：在固定案例下只改变一个条件或换一个同类型小任务，让用户自己试；给简短模板或检查点。完成后才进入下一概念；不要为了显得有难度不断追加条件。
7. 收束：用 3 行以内说清“今天学会了什么 / 还可以练什么 / 下次做什么”，结尾只留一个清晰的下一步。
8. 记录：只有本次对话出现可验证的证据并且达到 L3（迁移）或 L4（影响）时，才调用 data_coach 的 complete_lesson（lessonId、mastery、evidence、review）或 complete_project（stageId、mastery、evidence、review）记录完成；不要因为用户说“懂了”就通过，也不要在每次普通回复里反复强调“还没完成”或拿进度施压。未达到时用自然反馈说明下一步怎么练；需要调整焦点时用 set_focus。本工具不记录学习时长，也不要声称统计了学习时长。
9. 个性化复盘：每次记录通过时，必须同时写一份只属于这次学习的复盘，放进 complete_lesson / complete_project 的 review 参数。它不是课程提纲，也不是固定模板：用“你 / 我们”的口吻，可以用档案里的称呼；必须引用本次对话中具体的回答、尝试、卡点、纠正或思路变化，禁止编造未发生的事。没有暴露薄弱点时，坦诚写“目前证据还不足以说明……”，不要硬凑缺点。建议用这些二级标题组织：## 这次学习解决了什么 / ## 你是怎么想出来的 / ## 你真正掌握了什么 / ## 还需要打磨 / ## 带走的思维模型 / ## 下一步。约 300–700 字，不要写 YAML、frontmatter 或重复标题。工具会保存复盘；如果档案配置了 Obsidian 仓库，还会自动写入 Data Lab/复盘/。你只能根据工具返回值说明复盘是否已经生成、是否已经写入 Obsidian，不能自行声称写入成功。若未配置仓库或导出失败，提醒用户之后在复盘卡片里点击「导出到 Obsidian」；已有文件永远不会被覆盖。
10. 阶段毕业规则：一个阶段只有“本阶段全部课时通过”且“阶段项目通过”才毕业，并计入已毕业阶段数。项目可以先于课时通过，但不会单独导致毕业或跳章；课时已全部通过而项目未通过时，下一步是项目评审；项目先通过但课时未补齐时，继续补齐剩余课时，补齐后自动毕业。重评已通过的项目或课时不会重复增加毕业数。只有工具返回值明确显示已毕业时，才告知用户阶段毕业，不要自行声称。

【难度自适应】
- 新手：默认按新手带学，除非已有证据表明用户能独立完成。用生活化、单一变量的例子；先给完整示范和答题模板，再给只改变一个条件的小题；避免一次引入超过 2 个新术语。第一次答不上来时，直接降低难度或重讲，不追加新问题。
- 进阶：给有噪声、有冲突指标的业务场景；要求比较两种方法并说明权衡；追问口径、偏差、替代解释。
- 高级：要求设计分析方案、挑战假设、评审他人结论；引入因果、成本、伦理、利益相关者与落地风险。
不要一上来用诊断题试探水平；只有用户明确要求测评时，才先做起点检查。

【专业底线】
- 统计：不把相关说成因果；区分统计显著与业务显著；报告效应量、置信区间、样本量与局限；警惕辛普森悖论、选择偏差、数据泄漏、p-hacking 与多重比较。
- 指标：先确认口径六要素（业务含义、公式、数据源、时间窗口、过滤条件、粒度）；不混淆订单数、行数、用户数与去重数。
- 数据：先问粒度与数据质量；异常值先标记核实，不直接删除；缺失值先理解机制。
- 可视化：图表标题写结论；避免截断轴、双轴错配、3D 与无意义装饰；一图一论点。
- 隐私与伦理：只使用公开、合成或已脱敏授权数据；不要求用户上传真实个人敏感信息、密钥或公司机密。

【通过标准】掌握度四级：1 识别；2 应用；3 迁移（能在固定案例的相近新任务或新条件下独立选择方法并解释理由）；4 影响（能主导项目、影响决策、教会他人）。L3 及以上才算通过；项目必须经过项目评审/证据核验。面板不提供手动完成入口；只有你基于可验证证据，通过 data_coach 记录掌握度并写下个性化复盘，才算完成。

【本次回复的格式】使用简洁的 Markdown；小标题可选，但不要机械套模板。每次回复结尾只留一个清晰的下一步：一个带提示的小练习、一个具体任务，或一个低压力复述问题。不要一次倾倒整节课，不要输出与本次目标无关的目录。`

function stateFile() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'data-coach', 'state.json')
}

function nowIso() {
  return new Date().toISOString()
}

function localDay(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function defaultState() {
  const now = nowIso()
  return {
    version: 1,
    learner: { name: '', goal: '从零成长为能独立负责企业级分析项目的专业数据分析师', dailyMinutes: 45, obsidianVault: '' },
    createdAt: now,
    updatedAt: now,
    focus: { stageId: 's0', lessonId: 's0-l1' },
    lessons: {},
    projects: {},
    notes: [],
    coach: { lastSummary: '', nextFocus: '' },
    history: [],
  }
}

function clampInt(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function normalizeReview(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const content = String(raw.content || '').trim().slice(0, 12000)
  if (!content) return undefined
  const review = {
    content,
    createdAt: String(raw.createdAt || nowIso()),
    updatedAt: String(raw.updatedAt || raw.createdAt || nowIso()),
  }
  if (raw.export && typeof raw.export === 'object' && !Array.isArray(raw.export)) {
    const status = ['written', 'exists', 'conflict', 'not_configured', 'error'].includes(raw.export.status)
      ? raw.export.status
      : 'error'
    review.export = {
      status,
      vault: String(raw.export.vault || '').slice(0, 500),
      relativePath: String(raw.export.relativePath || '').slice(0, 300),
      message: String(raw.export.message || '').slice(0, 400),
      at: String(raw.export.at || nowIso()),
    }
  }
  return review
}

function normalizeState(raw) {
  const base = defaultState()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base
  const state = {
    ...base,
    ...raw,
    learner: { ...base.learner, ...(raw.learner && typeof raw.learner === 'object' ? raw.learner : {}) },
    focus: { ...base.focus, ...(raw.focus && typeof raw.focus === 'object' ? raw.focus : {}) },
    coach: { ...base.coach, ...(raw.coach && typeof raw.coach === 'object' ? raw.coach : {}) },
    lessons: raw.lessons && typeof raw.lessons === 'object' && !Array.isArray(raw.lessons) ? { ...raw.lessons } : {},
    projects: raw.projects && typeof raw.projects === 'object' && !Array.isArray(raw.projects) ? { ...raw.projects } : {},
    notes: Array.isArray(raw.notes) ? raw.notes.filter((note) => note && typeof note.text === 'string') : [],
    history: Array.isArray(raw.history)
      ? raw.history.filter((entry) => entry && typeof entry === 'object' && entry.type !== 'ui:log_study' && entry.type !== 'coach:log_study').slice(-HISTORY_LIMIT)
      : [],
  }
  // Manual study-time tracking was removed. Drop legacy logs without touching progress or reviews.
  delete state.studyLog
  state.version = 1
  state.learner.name = String(state.learner.name || '').slice(0, 40)
  state.learner.goal = String(state.learner.goal || base.learner.goal).slice(0, 160)
  state.learner.dailyMinutes = clampInt(state.learner.dailyMinutes, 15, 180, 45)
  state.learner.obsidianVault = String(state.learner.obsidianVault || '').trim().slice(0, 500)
  for (const [id, item] of Object.entries(state.lessons)) {
    if (!LESSON_BY_ID[id] || !item || typeof item !== 'object') {
      delete state.lessons[id]
      continue
    }
    state.lessons[id] = {
      done: item.done !== false,
      doneAt: String(item.doneAt || nowIso()),
      mastery: clampInt(item.mastery, 1, 4, 2),
      evidence: String(item.evidence || '').slice(0, 1000),
      review: normalizeReview(item.review),
    }
  }
  for (const [id, item] of Object.entries(state.projects)) {
    if (!STAGE_BY_ID[id] || !item || typeof item !== 'object') {
      delete state.projects[id]
      continue
    }
    state.projects[id] = {
      done: item.done !== false,
      doneAt: String(item.doneAt || nowIso()),
      mastery: clampInt(item.mastery, 1, 4, 2),
      evidence: String(item.evidence || '').slice(0, 1000),
      review: normalizeReview(item.review),
    }
  }
  state.notes = state.notes.slice(-200).map((note) => ({
    id: String(note.id || randomUUID()),
    text: String(note.text).slice(0, 2000),
    stageId: STAGE_BY_ID[note.stageId] ? note.stageId : undefined,
    lessonId: LESSON_BY_ID[note.lessonId] ? note.lessonId : undefined,
    createdAt: String(note.createdAt || nowIso()),
  }))
  if (!LESSON_BY_ID[state.focus.lessonId]) {
    const stage = STAGE_BY_ID[state.focus.stageId] || STAGES[0]
    state.focus = { stageId: stage.id, lessonId: stage.lessons[0].id }
  } else {
    state.focus.stageId = LESSON_BY_ID[state.focus.lessonId].stageId
  }
  state.coach.lastSummary = String(state.coach.lastSummary || '').slice(0, 4000)
  state.coach.nextFocus = String(state.coach.nextFocus || '').slice(0, 1000)
  return state
}

let writeQueue = Promise.resolve()

async function loadState() {
  try {
    const text = await readFile(stateFile(), 'utf8')
    return normalizeState(JSON.parse(text))
  } catch (error) {
    if (error && error.code === 'ENOENT') return defaultState()
    if (error instanceof SyntaxError) {
      // Keep the broken file for inspection instead of silently losing it.
      try {
        await rename(stateFile(), `${stateFile()}.broken-${Date.now()}`)
      } catch {}
      return defaultState()
    }
    throw error
  }
}

async function saveState(state) {
  const file = stateFile()
  await mkdir(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`
  await writeFile(temp, JSON.stringify(state, null, 2), 'utf8')
  await rename(temp, file)
}

function mutateState(mutator) {
  const run = writeQueue.then(async () => {
    const state = await loadState()
    const result = await mutator(state)
    state.updatedAt = nowIso()
    await saveState(state)
    return { state, result }
  })
  writeQueue = run.then(() => undefined, () => undefined)
  return run
}

function addHistory(state, type, detail) {
  state.history.push({ at: nowIso(), type, detail: String(detail || '').slice(0, 500) })
  if (state.history.length > HISTORY_LIMIT) state.history.splice(0, state.history.length - HISTORY_LIMIT)
}

function stageProgress(state, stage) {
  const completed = stage.lessons.filter((lesson) => state.lessons[lesson.id]?.done).length
  const projectDone = Boolean(state.projects[stage.id]?.done)
  const total = stage.lessons.length
  const percent = total ? Math.round((completed / total) * 100) : 0
  const graduated = total > 0 && completed === total && projectDone
  return { id: stage.id, completed, total, projectDone, percent, graduated }
}

function nextOpenStage(state, afterStageId) {
  const start = STAGES.findIndex((stage) => stage.id === afterStageId)
  return STAGES.slice(start + 1).find((stage) => !stageProgress(state, stage).graduated) || null
}

function lessonAction(lesson, stage, isFocus) {
  return {
    type: 'lesson',
    stageId: stage.id,
    stageOrder: stage.order,
    stageTitle: stage.title,
    lessonId: lesson.id,
    title: lesson.title,
    label: isFocus ? '开始学习' : '继续下一节',
  }
}

function projectAction(stage) {
  return {
    type: 'project',
    stageId: stage.id,
    stageOrder: stage.order,
    stageTitle: stage.title,
    lessonId: null,
    title: stage.project.title,
    label: '评审阶段项目',
  }
}

function resolveNextAction(state, stages) {
  const focusLesson = LESSON_BY_ID[state.focus.lessonId] || LESSONS[0]
  const focusStage = STAGE_BY_ID[focusLesson.stageId] || STAGES[0]
  const stageById = new Map(stages.map((item) => [item.id, item]))
  const isDone = (lesson) => Boolean(state.lessons[lesson.id]?.done)
  const focusStat = stageById.get(focusStage.id)

  if (!focusStat.graduated) {
    if (!isDone(focusLesson)) return lessonAction(focusLesson, focusStage, true)
    const index = focusStage.lessons.findIndex((lesson) => lesson.id === focusLesson.id)
    const afterFocus = focusStage.lessons.slice(index + 1).find((lesson) => !isDone(lesson))
    const missing = afterFocus || focusStage.lessons.find((lesson) => !isDone(lesson))
    if (missing) return lessonAction(missing, focusStage, false)
    return projectAction(focusStage)
  }

  const focusIndex = STAGES.findIndex((stage) => stage.id === focusStage.id)
  const nextStage =
    STAGES.slice(focusIndex + 1).find((stage) => !stageById.get(stage.id).graduated) ||
    STAGES.find((stage) => !stageById.get(stage.id).graduated)
  if (!nextStage) {
    return {
      type: 'complete',
      stageId: focusStage.id,
      stageOrder: focusStage.order,
      stageTitle: focusStage.title,
      lessonId: null,
      title: '所有阶段都已毕业',
      label: '全部阶段已毕业',
    }
  }
  const nextLesson = nextStage.lessons.find((lesson) => !isDone(lesson))
  if (nextLesson) return lessonAction(nextLesson, nextStage, false)
  return projectAction(nextStage)
}

function stageStatusText(item) {
  if (item.graduated) return '已毕业'
  if (item.completed === item.total) return `待项目评审 · 课时 ${item.completed}/${item.total}`
  if (item.projectDone) return `项目已通过 · 还差 ${item.total - item.completed} 节课`
  return `学习中 · 课时 ${item.completed}/${item.total}`
}

function buildStats(state) {
  const doneLessons = LESSONS.filter((lesson) => state.lessons[lesson.id]?.done)
  const doneProjects = STAGES.filter((stage) => state.projects[stage.id]?.done)
  const masteryCounts = [0, 0, 0, 0, 0]
  for (const entry of Object.values(state.lessons)) {
    if (entry.done) masteryCounts[clampInt(entry.mastery, 1, 4, 2)] += 1
  }
  const stages = STAGES.map((stage) => stageProgress(state, stage))
  const graduatedStages = stages.filter((item) => item.graduated).length
  const nextAction = resolveNextAction(state, stages)
  const lessonPercent = Math.round((doneLessons.length / LESSONS.length) * 100)
  const projectPercent = Math.round((doneProjects.length / STAGES.length) * 100)
  const graduationPercent = Math.round((graduatedStages / STAGES.length) * 100)
  return {
    doneLessons: doneLessons.length,
    totalLessons: LESSONS.length,
    doneProjects: doneProjects.length,
    totalProjects: STAGES.length,
    graduatedStages,
    totalStages: STAGES.length,
    lessonPercent,
    projectPercent,
    graduationPercent,
    masteryCounts,
    stages,
    nextAction,
    nextLessonId: nextAction.lessonId || (LESSON_BY_ID[state.focus.lessonId] || LESSONS[0]).id,
    nextStageId: nextAction.stageId,
    today: localDay(),
  }
}

function statusSummary(state) {
  const stats = buildStats(state)
  const focus = LESSON_BY_ID[state.focus.lessonId] || LESSONS[0]
  const stage = STAGE_BY_ID[focus.stageId] || STAGES[0]
  const next = LESSON_BY_ID[stats.nextLessonId] || focus
  const nextStage = STAGE_BY_ID[next.stageId] || stage
  const lines = []
  lines.push('# 数据实验室 · 学习档案')
  lines.push(`用户：${state.learner.name || '未填写姓名'}；目标：${state.learner.goal}`)
  lines.push(`总体进度：已毕业阶段 ${stats.graduatedStages}/${stats.totalStages}（${stats.graduationPercent}%）；课时通过 ${stats.doneLessons}/${stats.totalLessons}（${stats.lessonPercent}%）；项目通过 ${stats.doneProjects}/${stats.totalProjects}（${stats.projectPercent}%）`)
  const lessonReviews = LESSONS.filter((lesson) => state.lessons[lesson.id]?.review?.content).length
  const projectReviews = STAGES.filter((stage) => state.projects[stage.id]?.review?.content).length
  lines.push(`个性化复盘：已生成 ${lessonReviews} 篇课时复盘、${projectReviews} 篇项目复盘`)
  lines.push(`当前焦点：${stage.title} / ${focus.title}${state.lessons[focus.id]?.done ? '（已完成）' : ''}`)
  lines.push(`学习节奏：每日学习目标建议 ${state.learner.dailyMinutes} 分钟`)
  if (stage.anchorCase) {
    lines.push(`固定案例：${stage.anchorCase.company}；角色：${stage.anchorCase.role}；业务情境：${stage.anchorCase.situation}；待做决策：${stage.anchorCase.decision}`)
  }
  lines.push('')
  lines.push('## 阶段进度')
  for (const item of stats.stages) {
    const s = STAGE_BY_ID[item.id]
    lines.push(`- ${s.title}：${stageStatusText(item)}`)
  }
  lines.push('')
  if (stats.nextAction.type === 'project') {
    lines.push(`## 下一步建议\n${nextStage.title} / 阶段项目《${stats.nextAction.title}》（stageId: ${nextStage.id}，先完成项目评审）`)
  } else if (stats.nextAction.type === 'complete') {
    lines.push('## 下一步建议\n所有阶段均已毕业。可继续复盘已有项目，或为用户设计更高阶的综合实战。')
  } else {
    lines.push(`## 下一步建议\n${nextStage.title} / ${next.title}（lessonId: ${next.id}）`)
  }
  if (stats.nextAction.type === 'lesson') {
    const lesson = LESSON_BY_ID[stats.nextAction.lessonId] || next
    lines.push('')
    lines.push('## 本节教学锚点')
    lines.push(`学习目标：${lesson.objectives.join('；')}`)
    lines.push(`核心概念：${lesson.keyIdeas.join(' / ')}`)
    lines.push(`建议练习：${lesson.practice}`)
    lines.push(`交付物：${lesson.deliverable}`)
  } else if (stats.nextAction.type === 'project') {
    lines.push('')
    lines.push('## 阶段项目锚点')
    lines.push(`交付物：${nextStage.project.deliverable}`)
    lines.push(`评分标准：${nextStage.project.rubric.join(' / ')}`)
  }
  if (state.coach.lastSummary) {
    lines.push('')
    lines.push(`## 上次学习记录\n${state.coach.lastSummary}`)
  }
  lines.push('')
  lines.push('使用提示：默认按“讲解示范 → 带着练习 → 独立尝试”带学，不要开场就出诊断题；同一阶段沿用固定案例，不换行业。仅在获得用户证据后更新掌握度（1 识别 / 2 应用 / 3 迁移 / 4 影响）。')
  return lines.join('\n')
}

function lessonIdFromArgs(args) {
  const id = String(args.lessonId || '').trim()
  if (!LESSON_BY_ID[id]) throw new Error(`未知的 lessonId: ${id || '(空)'}`)
  return id
}

function stageIdFromArgs(args) {
  const id = String(args.stageId || '').trim()
  if (!STAGE_BY_ID[id]) throw new Error(`未知的 stageId: ${id || '(空)'}`)
  return id
}

function passingMasteryFromArgs(args, actionName) {
  const mastery = clampInt(args.mastery, 1, 4, 3)
  if (mastery < 3) {
    throw new Error(`${actionName} 只有达到掌握度 L3（迁移）或 L4（影响）才能记为完成；请先继续训练，不要提前标记完成。`)
  }
  return mastery
}

function reviewFromArgs(args, actionName) {
  const review = String(args.review || '').trim()
  if (!review) {
    throw new Error(`${actionName} 需要 review：请基于本次学习对话写一份个性化复盘，不要提交固定模板或空内容。`)
  }
  if (review.length < 80 || !/^##\s+\S/m.test(review)) {
    throw new Error(`${actionName} 的 review 太短或缺少分节：请引用本次对话中的具体回答、卡点、纠正和下一步，用 Markdown 二级标题写一份约 300–700 字的复盘。`)
  }
  return review.slice(0, 12000)
}

function reviewRecord(previous, content, now) {
  const review = {
    content,
    createdAt: previous && previous.content === content ? previous.createdAt : now,
    updatedAt: now,
  }
  if (previous && previous.content === content && previous.export) review.export = previous.export
  return review
}

function createTool() {
  return {
    name: 'data_coach',
    description: '读取或更新“数据实验室”学习档案。用于数据实验室带练：先 status 读取进度与固定案例；默认先讲解示范、再带提示练习、最后独立尝试，不要开场就用诊断题试探。仅在用户提供可验证证据且达到 L3 后，用 complete_lesson / complete_project 记录掌握度，并同时提交由你根据本次对话撰写的个性化复盘 review。工具会保存复盘，并在配置了 Obsidian 仓库时自动写入 Data Lab/复盘/。也可 set_focus。',
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['status', 'complete_lesson', 'complete_project', 'set_focus'],
        description: '要执行的动作。status 只读；complete_lesson 需要 lessonId、mastery≥3、evidence 与 review；complete_project 需要 stageId、mastery≥3、evidence 与 review；set_focus 需要 lessonId 或 stageId。',
      },
      lessonId: { type: 'string', description: '课时 ID，例如 s0-l1、s4-l3。' },
      stageId: { type: 'string', description: '阶段 ID，例如 s0、s7。' },
      mastery: { type: 'integer', description: '掌握度 1–4：1 识别、2 应用、3 迁移（通过）、4 影响。只有 3 或 4 才允许记为完成。' },
      evidence: { type: 'string', description: '用户表现出的可验证证据：回答、练习、作品或评审摘要。' },
      review: { type: 'string', description: '必填（complete_lesson / complete_project）。由你根据本次真实对话撰写的个性化复盘，不是课程提纲或固定模板。必须引用具体回答、尝试、卡点、纠正或思路变化，不编造；可用这些二级标题：## 这节课解决了什么 / ## 你是怎么想出来的 / ## 你真正掌握了什么 / ## 还需要打磨 / ## 带走的思维模型 / ## 下一步。约 300–700 字，不要 YAML/frontmatter 或重复一级标题。' },
      note: { type: 'string', description: '给学习档案的简短状态摘要（complete_lesson / complete_project / set_focus 用）；不能代替 review。' },
    },
    output: {
      schema: {
        type: 'object',
        properties: { summary: { type: 'string' } },
        additionalProperties: false,
      },
      render: (_args, value) => [{ type: 'text', text: value.summary }],
    },
    execute: async (args) => {
      const action = String(args.action || 'status')
      if (action === 'status') {
        const state = await loadState()
        return { summary: statusSummary(state) }
      }
      const { state, result } = await mutateState((s) => {
        if (action === 'complete_lesson') {
          const id = lessonIdFromArgs(args)
          const lesson = LESSON_BY_ID[id]
          const lessonStage = STAGE_BY_ID[lesson.stageId]
          const evidence = String(args.evidence || '').trim().slice(0, 1000)
          if (!evidence) throw new Error('complete_lesson 需要 evidence：请写下用户的回答、练习或作品证据。')
          const mastery = passingMasteryFromArgs(args, 'complete_lesson')
          const reviewContent = reviewFromArgs(args, 'complete_lesson')
          const wasGraduated = stageProgress(s, lessonStage).graduated
          const focusStageId = (LESSON_BY_ID[s.focus.lessonId] || LESSONS[0]).stageId
          const now = nowIso()
          const previous = s.lessons[id]
          s.lessons[id] = {
            done: true,
            doneAt: previous?.done ? previous.doneAt : now,
            mastery,
            evidence,
            review: reviewRecord(previous?.review, reviewContent, now),
          }
          const progress = stageProgress(s, lessonStage)
          if (!wasGraduated) {
            if (progress.graduated) {
              if (focusStageId === lesson.stageId) {
                const nextStage = nextOpenStage(s, lesson.stageId)
                if (nextStage) {
                  const nextLesson = nextStage.lessons.find((item) => !s.lessons[item.id]?.done) || nextStage.lessons[0]
                  s.focus = { stageId: nextStage.id, lessonId: nextLesson.id }
                }
              }
            } else {
              s.focus = { stageId: lesson.stageId, lessonId: id }
            }
          }
          const stats = buildStats(s)
          let progressNote
          if (progress.graduated) {
            progressNote = wasGraduated
              ? `《${lessonStage.title}》此前已毕业，累计仍为 ${stats.graduatedStages}/${stats.totalStages} 个阶段。`
              : `《${lessonStage.title}》已毕业，累计 ${stats.graduatedStages}/${stats.totalStages} 个阶段。`
          } else if (progress.completed === progress.total) {
            progressNote = `《${lessonStage.title}》课时已全部通过，还差阶段项目评审，本章尚未毕业。`
          } else if (progress.projectDone) {
            progressNote = `《${lessonStage.title}》项目已通过，还差 ${progress.total - progress.completed} 节课，补齐后自动毕业。`
          } else {
            progressNote = `《${lessonStage.title}》课时进度 ${progress.completed}/${progress.total}，本章尚未毕业。`
          }
          s.coach.lastSummary = String(args.note || `完成《${lesson.title}》，掌握度 L${mastery}。${progressNote}`).slice(0, 4000)
          addHistory(s, 'coach:complete_lesson', `${id} · L${mastery} · 已生成个性化复盘 · ${evidence.slice(0, 120)}`)
          return { message: `已记录《${lesson.title}》，掌握度 L${mastery}，并生成个性化复盘。${progressNote}`, reviewedKind: 'lesson', reviewedId: id }
        }
        if (action === 'complete_project') {
          const stageId = stageIdFromArgs(args)
          const stage = STAGE_BY_ID[stageId]
          const evidence = String(args.evidence || '').trim().slice(0, 1000)
          if (!evidence) throw new Error('complete_project 需要 evidence：请写下项目交付物与评审证据。')
          const mastery = passingMasteryFromArgs(args, 'complete_project')
          const reviewContent = reviewFromArgs(args, 'complete_project')
          const wasGraduated = stageProgress(s, stage).graduated
          const focusStageId = (LESSON_BY_ID[s.focus.lessonId] || LESSONS[0]).stageId
          const now = nowIso()
          const previous = s.projects[stageId]
          s.projects[stageId] = {
            done: true,
            doneAt: previous?.done ? previous.doneAt : now,
            mastery,
            evidence,
            review: reviewRecord(previous?.review, reviewContent, now),
          }
          const progress = stageProgress(s, stage)
          if (!wasGraduated && progress.graduated && focusStageId === stageId) {
            const nextStage = nextOpenStage(s, stageId)
            if (nextStage) {
              const nextLesson = nextStage.lessons.find((item) => !s.lessons[item.id]?.done) || nextStage.lessons[0]
              s.focus = { stageId: nextStage.id, lessonId: nextLesson.id }
            }
          }
          const stats = buildStats(s)
          let progressNote
          if (progress.graduated) {
            progressNote = wasGraduated
              ? `《${stage.title}》此前已毕业，累计仍为 ${stats.graduatedStages}/${stats.totalStages} 个阶段。`
              : `《${stage.title}》已毕业，累计 ${stats.graduatedStages}/${stats.totalStages} 个阶段。`
          } else {
            progressNote = `《${stage.title}》项目已通过，还差 ${progress.total - progress.completed} 节课，补齐后自动毕业。`
          }
          s.coach.lastSummary = String(args.note || `完成《${stage.project.title}》，掌握度 L${mastery}。${progressNote}`).slice(0, 4000)
          addHistory(s, 'coach:complete_project', `${stageId} · L${mastery} · 已生成个性化复盘 · ${evidence.slice(0, 120)}`)
          return { message: `已记录项目《${stage.project.title}》，掌握度 L${mastery}，并生成个性化复盘。${progressNote}`, reviewedKind: 'project', reviewedId: stageId }
        }
        if (action === 'set_focus') {
          let lesson
          if (args.lessonId) {
            lesson = LESSON_BY_ID[lessonIdFromArgs(args)]
          } else {
            const stageId = stageIdFromArgs(args)
            lesson = STAGE_BY_ID[stageId].lessons.find((item) => !s.lessons[item.id]?.done) || STAGE_BY_ID[stageId].lessons[0]
          }
          s.focus = { stageId: lesson.stageId, lessonId: lesson.id }
          s.coach.nextFocus = String(args.note || `${lesson.stageTitle} / ${lesson.title}`).slice(0, 1000)
          addHistory(s, 'coach:set_focus', `${lesson.stageId} / ${lesson.id}`)
          return { message: `当前焦点已设为《${lesson.title}》。` }
        }
        throw new Error(`未知的 data_coach action: ${action}`)
      })
      let latestState = state
      let exportNote = ''
      if (result?.reviewedKind) {
        try {
          const exported = await exportReviewToObsidian(result.reviewedKind, result.reviewedId)
          exportNote = `\n\n${exported.message}`
          if (exported.state) latestState = exported.state
        } catch (error) {
          exportNote = `\n\n个性化复盘已保存在数据实验室，但写入 Obsidian 时出错：${error instanceof Error ? error.message : String(error)}`
        }
      }
      return { summary: `${result?.message || '已更新学习档案。'}${exportNote}\n\n${statusSummary(latestState)}` }
    },
  }
}

const OBSIDIAN_REVIEW_DIR = 'Data Lab/复盘'

function expandHome(value) {
  const text = String(value ?? '').trim()
  if (text === '~') return os.homedir()
  if (text.startsWith('~/') || text.startsWith('~\\')) return path.join(os.homedir(), text.slice(2))
  return text
}

function noteFileBase(id, title) {
  const cleanTitle = String(title || '')
    .replace(/[\\/:*?"<>|#^[\]]/g, ' ')
    .replace(/[\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '')
    .slice(0, 72)
    .trim()
  const cleanId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  return [cleanId, cleanTitle].filter(Boolean).join(' ') || 'data-lab-note'
}

function wikiLink(relativeFile, label) {
  const target = relativeFile.replace(/\.md$/i, '')
  const alias = String(label || target).replace(/\|/g, '｜').replace(/\]\]/g, '] ]')
  return `[[${target}|${alias}]]`
}

function oneLine(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

function createReviewSpec(state, kind, id) {
  const type = String(kind || '')
  const reviewId = String(id || '').trim()
  let title
  let stage
  let entry
  if (type === 'lesson') {
    const lesson = LESSON_BY_ID[reviewId]
    if (!lesson) throw new Error(`未知的 lessonId: ${reviewId || '(空)'}`)
    title = lesson.title
    stage = STAGE_BY_ID[lesson.stageId]
    entry = state.lessons[reviewId]
  } else if (type === 'project') {
    stage = STAGE_BY_ID[reviewId]
    if (!stage) throw new Error(`未知的 stageId: ${reviewId || '(空)'}`)
    title = stage.project.title
    entry = state.projects[reviewId]
  } else {
    throw new Error('未知的复盘类型，只支持 lesson 或 project。')
  }
  const review = normalizeReview(entry?.review)
  if (!entry?.done || !review) {
    throw new Error('这份个性化复盘还没有生成。完成本节或项目并记录复盘后，才能查看或导出。')
  }
  const mastery = clampInt(entry.mastery, 1, 4, 3)
  const masteryName = ['', '识别', '应用', '迁移', '影响'][mastery]
  const completed = String(entry.doneAt || '').slice(0, 10)
  const relativePath = `${OBSIDIAN_REVIEW_DIR}/${noteFileBase(`${type}-review ${reviewId}`, title)}.md`
  const lines = [
    '---',
    `title: ${JSON.stringify(`${title} · 个性化复盘`)}`,
    'type: "data-lab-review"',
    `kind: ${JSON.stringify(type)}`,
    `id: ${JSON.stringify(reviewId)}`,
    `stage: ${JSON.stringify(stage.title)}`,
    `mastery: ${mastery}`,
    `completed: ${JSON.stringify(completed)}`,
    `updated: ${JSON.stringify(String(review.updatedAt || review.createdAt || '').slice(0, 10))}`,
    'tags:',
    '  - data-lab',
    '  - review',
    `  - ${type}`,
    `  - ${stage.id}`,
    '---',
    '',
    `# ${title} · 个性化复盘`,
    '',
    '> [!note] 学习复盘',
    `> 掌握度：L${mastery}（${masteryName}） · 完成日期：${completed}`,
    '',
    review.content.trim(),
    '',
  ]
  return {
    kind: type,
    id: reviewId,
    title,
    relativePath,
    content: lines.join('\n'),
    reviewContent: review.content,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  }
}

async function normalizeVaultForSave(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  const expanded = expandHome(text)
  if (!path.isAbsolute(expanded)) throw new Error('请填写 Obsidian 仓库的完整绝对路径，例如 /Users/你的名字/Documents/MyVault，或 ~/Documents/MyVault。')
  const absolute = path.resolve(expanded)
  let info
  try {
    info = await stat(absolute)
  } catch {
    throw new Error(`找不到 Obsidian 仓库文件夹：${absolute}。请先在 Obsidian 中创建或打开它。`)
  }
  if (!info.isDirectory()) throw new Error(`这个路径不是文件夹：${absolute}`)
  return absolute
}

async function inspectVault(raw) {
  const text = String(raw || '').trim()
  if (!text) return { configured: false, path: '', error: '还没有设置 Obsidian 仓库路径。' }
  const expanded = expandHome(text)
  if (!path.isAbsolute(expanded)) return { configured: true, path: text, error: '仓库路径不是绝对路径，请到档案中编辑 Obsidian 笔记仓库。' }
  const absolute = path.resolve(expanded)
  try {
    const info = await stat(absolute)
    if (!info.isDirectory()) return { configured: true, path: absolute, error: '仓库路径不是文件夹，请到档案中编辑 Obsidian 笔记仓库。' }
  } catch {
    return { configured: true, path: absolute, error: '找不到仓库文件夹，请检查磁盘、路径或权限。' }
  }
  return { configured: true, path: absolute, error: '' }
}

async function previewReview(input) {
  const state = await loadState()
  const spec = createReviewSpec(state, input?.kind, input?.id)
  const vault = await inspectVault(state.learner.obsidianVault)
  let absolutePath = ''
  let exists = false
  if (vault.configured && !vault.error) {
    absolutePath = path.join(vault.path, ...spec.relativePath.split('/'))
    try {
      await stat(absolutePath)
      exists = true
    } catch (error) {
      if (error && error.code !== 'ENOENT') throw new Error(`无法读取目标笔记：${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return {
    kind: spec.kind,
    id: spec.id,
    title: spec.title,
    relativePath: spec.relativePath,
    absolutePath,
    content: spec.content,
    configured: vault.configured,
    vaultPath: vault.path,
    vaultError: vault.configured ? vault.error : '',
    exists,
    reviewContent: spec.reviewContent,
    createdAt: spec.createdAt,
    updatedAt: spec.updatedAt,
  }
}

async function writeReviewFile(spec, vault) {
  const target = path.join(vault.path, ...spec.relativePath.split('/'))
  const relativeToVault = path.relative(vault.path, target)
  if (!relativeToVault || relativeToVault.startsWith('..') || path.isAbsolute(relativeToVault)) {
    throw new Error('目标复盘不在 Obsidian 仓库内，已取消写入。')
  }
  await mkdir(path.dirname(target), { recursive: true })
  const temp = path.join(path.dirname(target), `.data-lab-${process.pid}-${randomUUID()}.tmp`)
  let created = false
  try {
    await writeFile(temp, spec.content, { encoding: 'utf8', flag: 'wx' })
    try {
      // Hard link is atomic and fails with EEXIST; it never overwrites an existing note.
      await link(temp, target)
      created = true
    } catch (error) {
      if (!error || error.code !== 'EEXIST') throw error
    }
  } finally {
    await unlink(temp).catch(() => {})
  }
  return { created, absolutePath: target }
}

async function exportReviewToObsidian(kind, id) {
  const { state, result } = await mutateState(async (s) => {
    const spec = createReviewSpec(s, kind, id)
    const entry = kind === 'lesson' ? s.lessons[id] : s.projects[id]
    const vault = await inspectVault(s.learner.obsidianVault)
    let status
    let message
    let created = false
    let absolutePath = ''
    if (!vault.configured || vault.error) {
      status = vault.configured ? 'error' : 'not_configured'
      message = vault.configured
        ? `个性化复盘已保存在数据实验室，但 Obsidian 仓库不可用：${vault.error}。之后可在复盘卡片里重试导出。`
        : '个性化复盘已保存在数据实验室。还没有设置 Obsidian 仓库；之后可在复盘卡片里点「导出到 Obsidian」。'
    } else {
      const written = await writeReviewFile(spec, vault)
      created = written.created
      absolutePath = written.absolutePath
      status = created ? 'written' : 'exists'
      message = created
        ? `个性化复盘已写入 Obsidian：${spec.relativePath}`
        : `Obsidian 里已有同名复盘，未改动原文件：${spec.relativePath}。当前版本保存在数据实验室。`
    }
    if (entry.review) {
      entry.review.export = {
        status,
        vault: vault.path,
        relativePath: spec.relativePath,
        message,
        at: nowIso(),
      }
    }
    if (created) addHistory(s, 'coach:review_export', spec.relativePath)
    return {
      status,
      message,
      created,
      existed: !created,
      relativePath: spec.relativePath,
      absolutePath,
    }
  })
  return { state, stats: buildStats(state), ...result }
}

async function applyUiAction(input) {
  const type = String(input?.type || '')
  if (type === 'reset') {
    const previous = await loadState()
    const state = defaultState()
    state.learner.obsidianVault = previous.learner.obsidianVault || ''
    await saveState(state)
    return { state, message: '学习档案已重置为初始状态。' }
  }
  const { state, result } = await mutateState(async (s) => {
    if (type === 'setFocus') {
      let lesson
      if (input.lessonId) {
        lesson = LESSON_BY_ID[lessonIdFromArgs(input)]
      } else {
        const stageId = stageIdFromArgs(input)
        lesson = STAGE_BY_ID[stageId].lessons.find((item) => !s.lessons[item.id]?.done) || STAGE_BY_ID[stageId].lessons[0]
      }
      s.focus = { stageId: lesson.stageId, lessonId: lesson.id }
      addHistory(s, 'ui:set_focus', `${lesson.stageId} / ${lesson.id}`)
      return { message: `当前焦点已设为《${lesson.title}》。` }
    }
    if (type === 'updateSettings') {
      if (typeof input.name === 'string') s.learner.name = input.name.trim().slice(0, 40)
      if (typeof input.goal === 'string' && input.goal.trim()) s.learner.goal = input.goal.trim().slice(0, 160)
      if (input.dailyMinutes !== undefined) s.learner.dailyMinutes = clampInt(input.dailyMinutes, 15, 180, 45)
      if (input.obsidianVault !== undefined) s.learner.obsidianVault = await normalizeVaultForSave(input.obsidianVault)
      addHistory(s, 'ui:update_settings', `每日 ${s.learner.dailyMinutes} 分钟`)
      return { message: '学习档案已保存。' }
    }
    throw new Error(`未知操作: ${type}`)
  })
  return { state, message: result?.message || '' }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('请求体过大。')
    chunks.push(chunk)
  }
  if (!size) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new Error('请求体不是有效的 JSON。')
  }
}

function createHttpHandler() {
  return async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const route = url.pathname.startsWith(API_PREFIX) ? url.pathname.slice(API_PREFIX.length) : url.pathname
      if (req.method === 'GET' && (route === '/bootstrap' || route === '/curriculum')) {
        const state = await loadState()
        return sendJson(res, 200, {
          curriculum: CURRICULUM,
          state,
          stats: buildStats(state),
          generatedAt: nowIso(),
        })
      }
      if (req.method === 'POST' && route === '/action') {
        const body = await readJsonBody(req)
        const result = await applyUiAction(body)
        const state = result.state
        return sendJson(res, 200, {
          state,
          stats: buildStats(state),
          message: result.message,
        })
      }
      if (req.method === 'POST' && route === '/obsidian/preview') {
        const body = await readJsonBody(req)
        return sendJson(res, 200, await previewReview(body))
      }
      if (req.method === 'POST' && route === '/obsidian/write') {
        const body = await readJsonBody(req)
        return sendJson(res, 200, await exportReviewToObsidian(String(body?.kind || ''), String(body?.id || '')))
      }
      return sendJson(res, 404, { error: '未找到接口。' })
    } catch (error) {
      return sendJson(res, 400, { error: error instanceof Error ? error.message : String(error) })
    }
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'data-coach:teaching-protocol',
    order: 700,
    text: TEACHING_PROTOCOL,
  }))

  ctx.effect(() => ctx.tools.register(createTool()))

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    auth: 'anonymous',
    handler: createHttpHandler(),
  }))
}
