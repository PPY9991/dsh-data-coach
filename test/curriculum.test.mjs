import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { CURRICULUM, LESSONS, STAGES, TOOL_STACK } from '../lib/curriculum.js'

const root = new URL('../', import.meta.url)
const read = (relative) => readFile(new URL(relative, root), 'utf8')

test('curriculum uses Tableau as the only BI track with an 8-lesson enterprise stage', () => {
  assert.equal(STAGES.length, 11)
  assert.equal(LESSONS.length, 48)
  assert.equal(CURRICULUM.totalLessons, 48)
  assert.deepEqual(TOOL_STACK.map((item) => item.tool), ['Excel', 'SQL', 'Python · pandas', 'Tableau'])

  const tableauStages = STAGES.filter((stage) => stage.title.startsWith('Tableau'))
  assert.equal(tableauStages.length, 1)
  const stage = STAGES.find((item) => item.id === 's6')
  assert.equal(stage.lessons.length, 8)
  assert.equal(stage.weeks, '第 15–17 周')
  const titles = stage.lessons.map((lesson) => lesson.title).join(' | ')
  for (const topic of ['LOD', '表计算', '数据建模', '性能', '治理', '权限']) {
    assert.match(titles, new RegExp(topic))
  }
  assert.match(stage.project.title, /Tableau/)
})

test('curriculum, prompts and product copy contain no Power BI learning content', async () => {
  const sources = [
    JSON.stringify(CURRICULUM),
    await read('lib/index.js'),
    await read('README.md'),
    await read('docs/DETAIL.md'),
    await read('datasets/README.md'),
    await read('locale/zh.json'),
    await read('locale/en.json'),
  ]
  const forbidden = /Power\s*BI|PowerBI|\bDAX\b|\.pbix|Power Query|语义模型/i
  for (const [index, text] of sources.entries()) {
    assert.doesNotMatch(text, forbidden, `Power BI content remains in source ${index}`)
  }
})

test('every stage carries one continuous synthetic case instead of switching industries', () => {
  for (const stage of STAGES) {
    assert.ok(stage.anchorCase, `${stage.id} should define an anchorCase`)
    assert.match(stage.anchorCase.company, /^北辰零售/)
    for (const field of ['company', 'role', 'situation', 'decision']) {
      assert.ok(stage.anchorCase[field] && stage.anchorCase[field].trim(), `${stage.id} anchorCase.${field} should be set`)
    }
  }
})

test('default lessons and projects stay inside the anchor company instead of inventing new companies', () => {
  const defaultLessons = LESSONS.filter((lesson) => lesson.id !== 's0-l4' && !lesson.id.startsWith('s10-'))
  const defaultProjects = STAGES.filter((stage) => stage.id !== 's10')
  const copy = [...defaultLessons.map((lesson) => lesson.practice), ...defaultProjects.map((stage) => stage.project.brief)].join('\n')

  for (const lesson of defaultLessons) {
    assert.match(lesson.practice, /北辰零售/, `${lesson.id} default practice should stay with the anchor company`)
  }
  for (const stage of defaultProjects) {
    assert.match(stage.project.brief, /北辰零售/, `${stage.id} default project should stay with the anchor company`)
  }
  assert.doesNotMatch(copy, /SaaS|电商平台|你熟悉的公司|虚拟电商|冰淇淋销量|新用户引导改版/)
})
