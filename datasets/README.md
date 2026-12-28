# 数据实验室 · 练习数据集

这是一套**完全虚构、可重复生成**的企业经营数据，用来练习 Excel、SQL、Python、Tableau 与统计推断。数据中的公司、客户、员工均为合成对象，不对应任何真实个人或企业。

重新生成（Python 3.10+，只用标准库，结果固定）：

```bash
python3 datasets/generate.py
```

生成脚本使用随机种子 `20251228`。每次生成的文件内容一致，方便你对照答案和复现自己的分析。

## 1. 数据总览

| 文件 | 行数 | 粒度 | 主键 / 关联键 | 适合练习 |
|---|---:|---|---|---|
| `customers.csv` | 1,200 | 一位客户 | `customer_id` | 清洗、分群、RFM、队列留存 |
| `products.csv` | 28 | 一个 SKU | `product_id` | 品类分析、毛利、价格带 |
| `orders.csv` | 3,600 | 一笔订单 | `order_id`；`customer_id`、`campaign_id` | 订单趋势、渠道、状态、履约 |
| `order_items.csv` | 6,839 | 订单中的一个商品行 | `order_id` + `product_id`（理论上唯一） | JOIN、粒度、重复值、收入计算 |
| `marketing_spend.csv` | 270 | 一个活动 × 一周 | `campaign_id` + `date` | 获客成本、ROI、投放效率 |
| `support_tickets.csv` | 1,400 | 一张客服工单 | `ticket_id`；`customer_id` | 服务水平、满意度、工单积压 |
| `hr_attrition.csv` | 450 | 一名员工 | `employee_id` | 流失分析、逻辑回归、人力洞察 |

`summary.json` 记录生成后的关键计数，可用于核对数据质量检查结果。

时间范围：订单、营销、工单、员工快照覆盖 2025 年；客户注册时间覆盖 2023-01-01 至 2025-10-31。

## 2. 字段字典

### 2.1 `customers.csv`（客户主数据）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `customer_id` | 客户 ID | `C00001`–`C01200` |
| `signup_date` | 注册日期 | `YYYY-MM-DD` |
| `segment` | 客户细分 | Consumer / Small Business / Enterprise |
| `region` | 大区 | East / North / South / West |
| `city` | 城市 | 中文城市名 |
| `acquisition_channel` | 获客渠道 | Organic / Paid Search / Social / Referral / Email |
| `birth_year` | 出生年份 | 1965–2003 |
| `loyalty_tier` | 会员等级 | Bronze / Silver / Gold / Platinum |
| `churn_date` | 流失日期 | 约 7% 客户有值，其余为空 |

### 2.2 `products.csv`（商品主数据）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `product_id` | 商品 ID | `P001`–`P028` |
| `product_name` | 商品名称 | 中文 |
| `category` | 品类 | Electronics / Home / Outdoor / Beauty / Office |
| `unit_price` | 标价（元） | 99–1,899 |
| `unit_cost` | 单位成本（元） | 低于标价 |
| `launch_date` | 上市日期 | 2022–2024 |
| `supplier` | 供应商 | 中文名称 |
| `is_active` | 是否在售 | 1 在售，0 已下架（仍可能出现在历史订单） |

### 2.3 `orders.csv`（订单头表）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `order_id` | 订单 ID | `O000001`–`O003600` |
| `customer_id` | 客户 ID | 关联 customers；**8 个客单为空** |
| `order_date` | 下单日期 | 2025 年 |
| `channel` | 下单渠道 | Web / App / Store |
| `sales_rep` | 门店销售 | Store 有值，线上为空 |
| `status` | 订单状态 | Completed / Returned / Cancelled / Pending |
| `payment_method` | 支付方式 | Alipay / WeChat Pay / Credit Card / Bank Transfer |
| `discount_code` | 优惠码 | 空 / NEW10 / VIP15 / FREESHIP（仅记录用，金额折扣以明细表为准） |
| `shipping_days` | 配送天数 | Cancelled 订单为空 |
| `campaign_id` | 归因活动 ID | 约 70% 线上订单有值，Store 恒为空；关联 marketing_spend |

**注意**：`orders.csv` 不含订单金额。收入必须由 `order_items.csv` 计算，不能把订单行数当销售额。

### 2.4 `order_items.csv`（订单明细）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `order_id` | 订单 ID | 关联 orders |
| `product_id` | 商品 ID | 关联 products |
| `quantity` | 数量 | 1–4 |
| `unit_price` | 成交单价 | 取自商品标价 |
| `discount_rate` | 折扣率 | 0 / 0.05 / 0.10 / 0.15 / 0.20 |

行金额 = `quantity * unit_price * (1 - discount_rate)`。

### 2.5 `marketing_spend.csv`（营销投放周表）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `date` | 周开始日期 | 2025 年各周一 |
| `campaign_id` | 活动 ID | `CMP-01`–`CMP-12` |
| `campaign_name` | 活动名称 | 中文 |
| `channel` | 投放渠道 | Paid Search / Social / Email / Display / Affiliate |
| `spend` | 花费（元） | 周度 |
| `impressions` | 曝光 | 整数 |
| `clicks` | 点击 | 整数 |
| `leads` | 线索 | 整数 |

### 2.6 `support_tickets.csv`（客服工单）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `ticket_id` | 工单 ID | `T00001`–`T01400` |
| `customer_id` | 客户 ID | 关联 customers |
| `opened_at` | 创建时间 | `YYYY-MM-DD HH:MM` |
| `closed_at` | 关闭时间 | 非 Closed 状态为空 |
| `category` | 问题类型 | Logistics / Return / Product Inquiry / Payment / Account / Other |
| `priority` | 优先级 | Low / Medium / High / Urgent |
| `channel` | 联系渠道 | Chat / Email / Phone / Social |
| `status` | 状态 | Closed / Open / Pending |
| `first_response_minutes` | 首次响应时长（分钟） | 整数 |
| `satisfaction_score` | 满意度（1–5） | 仅部分已关闭工单有值 |

### 2.7 `hr_attrition.csv`（员工快照）

| 字段 | 含义 | 取值 / 说明 |
|---|---|---|
| `employee_id` | 员工 ID | `E0001`–`E0450` |
| `hire_date` | 入职日期 | 2015-01-01 至 2025-09-30 |
| `department` | 部门 | Sales / Operations / Technology / Support / Finance |
| `role` | 岗位 | 英文岗位名 |
| `salary_band` | 职级 | P1–P6 |
| `monthly_salary` | 月薪（元） | 整数 |
| `tenure_months` | 截至 2025-12-31 的司龄（月） | 整数 |
| `satisfaction` | 满意度 | 1.0–5.0，约 3% 缺失 |
| `overtime` | 是否经常加班 | Yes / No |
| `promotions` | 晋升次数 | 0–4 |
| `distance_from_home` | 通勤距离（km） | 1–35 |
| `attrition` | 是否离职 | Yes / No（目标变量，约 15% 为 Yes） |

## 3. 刻意保留的数据质量问题

真实企业的数据从来不是“干净的表”。本数据集故意包含以下问题，请先体检再分析：

1. **明细重复**：`order_items.csv` 有 10 条完全重复的记录（6,839 行 vs 6,829 个唯一 `order_id + product_id` 组合）。直接 SUM 会高估收入，必须先定义去重规则。
2. **客单缺失客户 ID**：8 笔门店客单 `customer_id` 为空。做客户级分析时会被 INNER JOIN 丢掉，需要单独披露或按“匿名客户”处理。
3. **取消订单没有配送天数**：`status = Cancelled` 时 `shipping_days` 为空。计算平均配送时长时不能把它当 0，也不能和已完成订单混为一谈。
4. **状态口径**：只有 `Completed` 是确认成交收入；`Returned` 是退货，`Pending` 尚未完成，`Cancelled` 未成交。不同问题需要不同口径，但必须在报告里写明。
5. **营销数据是周粒度，订单是日粒度**：直接按日期 JOIN 会漏配或重复。应先汇总到周 / 活动，再与订单归因对比；无归因订单不等于“自然流量”。
6. **满意度缺失并非随机**：只有约 78% 的已关闭工单有评分。只对已评分工单求平均会有选择偏差。
7. **下架商品仍在历史订单中**：分析当前在售商品时要过滤 `is_active = 1`，做历史收入分析时则不能过滤，否则会凭空删掉真实销售。
8. **HR 满意度缺失**：约 3% 缺失；建模前要明确是删除、插补还是单独分箱，并报告处理方式。

## 4. 建议的核心指标口径

| 指标 | 建议口径 |
|---|---|
| 有效收入（GMV 近似） | `orders.status = 'Completed'` 的订单明细行金额之和，先去重 |
| 有效订单数 | 状态为 `Completed` 的 `order_id` 去重计数 |
| 客单价 AOV | 有效收入 / 有效订单数 |
| 毛利率 | `(有效收入 - 对应单位成本 * 数量) / 有效收入`（成本不随折扣变化） |
| 退货率 | `Returned` 订单数 / 全部已结束订单数（Completed + Returned + Cancelled），或按业务定义披露 |
| 获客成本 CAC | 营销花费 / 归因到该活动的有效新客数（注意新客定义需结合注册日期） |
| ROAS | 归因有效收入 / 对应活动花费 |
| 线索转化率 | 归因有效订单数 / 归因线索数（跨粒度，需先汇总到活动） |
| 首次响应达标率 | `first_response_minutes <= 目标值` 的工单占比（按优先级设目标） |
| 员工流失率 | `attrition = 'Yes'` 人数 / 总人数 |

**重要提醒**：指标不是唯一的，口径也没有绝对标准。面试或汇报时，先讲清“这个数回答什么问题、包含谁、不包含谁、有什么局限”。

## 5. 推荐分析任务（由浅入深）

1. **数据体检**：各表行数、主键唯一性、缺失值、外键完整性、重复值、日期范围。
2. **经营总览**：2025 年有效收入、订单量、AOV 的月度趋势；找出增长或下滑最快的月份并给出至少两个假设。
3. **品类与商品**：收入 Top 10 商品、各品类毛利率、折扣率与毛利率的关系；识别“高收入低毛利”的商品。
4. **渠道与客户**：不同获客渠道的客户数、复购率、客单价、LTV 近似值；注意新老客口径。
5. **营销效率**：按活动汇总花费、收入、ROAS、CAC；讨论 70% 归因覆盖率带来的偏差。
6. **履约体验**：配送时长与订单状态、退货率、客户满意度的关系；不要把相关当成因果。
7. **客服运营**：按优先级看首次响应分布与 SLA 达标率；分析加班 / 优先级与满意度之间的关系。
8. **员工流失**：比较离职与在职员工的司龄、满意度、加班、通勤差异；用简单模型识别风险因素，并讨论因果边界。
9. **SQL 综合**：用 CTE + 窗口函数计算各品类月度收入占比、环比增长、客户复购间隔。
10. **端到端毕业项目**：从“收入增长放缓 / 退货率上升 / 某渠道 ROAS 下降”中选一个业务问题，完成问题定义、数据清洗、分析、可视化、建议与复盘。

## 6. SQL 与 Python 提示

- **SQLite / DuckDB / MySQL 注意差异**：日期函数、`NULLS LAST`、字符串聚合语法不同。练习默认使用通用 SQL（CTE、窗口函数、`CASE WHEN`、`NULLIF`），在 SQLite 上运行前先 `ATTACH` 或导入 CSV。
- **Python 建议**：`pandas` 读入时显式指定 `dtype={'customer_id': 'string'}` 可避免前导零丢失；金额使用 `round(2)` 仅用于展示，不要过早四舍五入。
- **Excel 建议**：用表格（Ctrl+T）导入 CSV，原始明细保持只读，清洗步骤另存，避免直接对原始明细做不可追溯的手工修改。
- **Tableau 建议**：先建立关系模型（订单明细为中心事实表，客户、商品、营销、客服为维度），不要在可视化层用“双轴”掩盖粒度问题。

## 7. 许可与声明

本数据集为学习目的原创生成，可自由用于学习、练习与作品集，但请注明“合成数据”。不得声称其来自真实企业。
