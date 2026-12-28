#!/usr/bin/env python3
"""Generate deterministic synthetic teaching data for Data Lab.

All data is fictional. It is intentionally imperfect (duplicate line items,
missing guest customer IDs, cancelled orders without shipping days) so learners
can practise data quality checks before analysis.
"""
from __future__ import annotations

import csv
import math
import random
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path

SEED = 20251228
RNG = random.Random(SEED)
OUT = Path(__file__).resolve().parent
START = date(2025, 1, 1)
END = date(2025, 12, 31)
WEEKS = [START + timedelta(days=7 * i) for i in range(53)]


def weighted_choice(items, weights):
    return RNG.choices(items, weights=weights, k=1)[0]


def random_date_between(start: date, end: date) -> date:
    span = (end - start).days
    return start + timedelta(days=RNG.randint(0, max(0, span)))


def iso(d: date | None) -> str:
    return d.isoformat() if d else ""


def write_csv(name: str, fieldnames: list[str], rows: list[dict]) -> None:
    path = OUT / name
    with path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    print(f"wrote {name}: {len(rows)} rows")


PRODUCT_SPECS = [
    ("P001", "无线蓝牙耳机", "Electronics", 299.0, 168.0, "2023-03-15", "声境科技", 1),
    ("P002", "便携充电宝 10000mAh", "Electronics", 129.0, 72.0, "2023-05-01", "极能电子", 1),
    ("P003", "智能运动手表", "Electronics", 899.0, 520.0, "2022-11-20", "声境科技", 1),
    ("P004", "便携蓝牙音箱", "Electronics", 239.0, 132.0, "2023-08-08", "极能电子", 1),
    ("P005", "机械键盘 87 键", "Electronics", 369.0, 215.0, "2022-09-12", "光标外设", 1),
    ("P006", "27 英寸 4K 显示器", "Electronics", 1899.0, 1280.0, "2023-02-18", "光标外设", 1),
    ("P007", "桌面香薰机", "Home", 169.0, 84.0, "2023-04-02", "栖居生活", 1),
    ("P008", "记忆棉护颈枕", "Home", 199.0, 98.0, "2022-12-01", "栖居生活", 1),
    ("P009", "可折叠收纳箱三件套", "Home", 139.0, 66.0, "2023-06-18", "简家日用", 1),
    ("P010", "不锈钢便携咖啡杯", "Home", 119.0, 52.0, "2023-09-01", "简家日用", 1),
    ("P011", "桌面空气净化器", "Home", 499.0, 288.0, "2024-01-10", "栖居生活", 1),
    ("P012", "折叠露营椅", "Outdoor", 229.0, 128.0, "2023-03-25", "野行装备", 1),
    ("P013", "真空保温水壶 750ml", "Outdoor", 159.0, 79.0, "2022-10-10", "野行装备", 1),
    ("P014", "天然橡胶瑜伽垫", "Outdoor", 189.0, 92.0, "2023-07-07", "轻动体育", 1),
    ("P015", "轻量登山背包 30L", "Outdoor", 459.0, 265.0, "2023-01-20", "野行装备", 1),
    ("P016", "防潮便携野餐垫", "Outdoor", 99.0, 46.0, "2024-03-01", "轻动体育", 0),
    ("P017", "玻尿酸保湿面霜", "Beauty", 259.0, 108.0, "2023-02-14", "澄肌实验室", 1),
    ("P018", "氨基酸温和洁面乳", "Beauty", 89.0, 34.0, "2023-04-20", "澄肌实验室", 1),
    ("P019", "轻透防晒乳 SPF50", "Beauty", 149.0, 62.0, "2023-05-15", "澄肌实验室", 1),
    ("P020", "植物护手霜礼盒", "Beauty", 129.0, 55.0, "2023-11-01", "澄肌实验室", 0),
    ("P021", "人体工学腰靠", "Office", 219.0, 105.0, "2022-08-16", "简家日用", 1),
    ("P022", "护眼桌面台灯", "Office", 279.0, 142.0, "2023-03-08", "光标外设", 1),
    ("P023", "皮质笔记本套装", "Office", 109.0, 42.0, "2023-06-01", "纸间文创", 1),
    ("P024", "静音无线鼠标", "Office", 139.0, 68.0, "2022-10-25", "光标外设", 1),
    ("P025", "铝合金笔记本支架", "Office", 179.0, 86.0, "2023-09-12", "光标外设", 1),
    ("P026", "桌面文件收纳架", "Office", 119.0, 53.0, "2023-02-05", "简家日用", 1),
    ("P027", "多层桌面收纳盒", "Office", 99.0, 44.0, "2024-02-18", "简家日用", 1),
    ("P028", "主动降噪头戴耳机", "Electronics", 1299.0, 790.0, "2024-05-20", "声境科技", 1),
]

PRODUCTS = [
    dict(product_id=p[0], product_name=p[1], category=p[2], unit_price=p[3], unit_cost=p[4],
         launch_date=p[5], supplier=p[6], is_active=p[7])
    for p in PRODUCT_SPECS
]
PRODUCT_BY_ID = {p["product_id"]: p for p in PRODUCTS}
CATEGORY_POPULARITY = {"Electronics": 0.25, "Home": 0.21, "Outdoor": 0.15, "Beauty": 0.17, "Office": 0.22}


def build_customers():
    regions = {"East": ["上海", "杭州", "南京", "苏州"], "North": ["北京", "天津", "青岛", "沈阳"],
               "South": ["广州", "深圳", "厦门", "武汉"], "West": ["成都", "重庆", "西安", "昆明"]}
    rows = []
    for i in range(1, 1201):
        year = weighted_choice([2023, 2024, 2025], [25, 35, 40])
        start = date(year, 1, 1)
        end = date(2025, 10, 31) if year == 2025 else date(year, 12, 31)
        signup = random_date_between(start, end)
        region = weighted_choice(list(regions), [30, 25, 25, 20])
        churned = RNG.random() < 0.07
        churn_date = random_date_between(max(signup + timedelta(days=30), date(2025, 1, 1)), END) if churned else None
        rows.append({
            "customer_id": f"C{i:05d}", "signup_date": iso(signup),
            "segment": weighted_choice(["Consumer", "Small Business", "Enterprise"], [70, 22, 8]),
            "region": region, "city": RNG.choice(regions[region]),
            "acquisition_channel": weighted_choice(["Organic", "Paid Search", "Social", "Referral", "Email"], [30, 25, 20, 15, 10]),
            "birth_year": RNG.randint(1965, 2003),
            "loyalty_tier": weighted_choice(["Bronze", "Silver", "Gold", "Platinum"], [46, 30, 17, 7]),
            "churn_date": iso(churn_date),
        })
    return rows


CUSTOMERS = build_customers()


def build_campaigns():
    specs = [
        ("CMP-01", "春季搜索品牌词", "Paid Search", 3, 22, 900),
        ("CMP-02", "新品搜索推广", "Paid Search", 8, 40, 1100),
        ("CMP-03", "618 大促搜索", "Paid Search", 22, 27, 2200),
        ("CMP-04", "年终搜索冲刺", "Paid Search", 44, 52, 1900),
        ("CMP-05", "社媒种草计划", "Social", 5, 26, 1200),
        ("CMP-06", "夏日生活方式", "Social", 25, 38, 950),
        ("CMP-07", "双十一预热", "Social", 41, 48, 2100),
        ("CMP-08", "新客欢迎邮件", "Email", 1, 52, 220),
        ("CMP-09", "会员唤醒邮件", "Email", 30, 48, 280),
        ("CMP-10", "品牌展示广告", "Display", 6, 36, 700),
        ("CMP-11", "Q4 再营销展示", "Display", 38, 52, 1300),
        ("CMP-12", "测评联盟合作", "Affiliate", 10, 50, 520),
    ]
    rows = []
    seasonal = {1: 0.82, 2: 0.80, 3: 0.95, 4: 0.95, 5: 1.02, 6: 1.22, 7: 0.95, 8: 0.96,
                9: 0.98, 10: 1.05, 11: 1.42, 12: 1.30}
    for cid, name, channel, start_week, end_week, base in specs:
        for week in range(start_week, end_week + 1):
            wk_start = WEEKS[week]
            month = wk_start.month
            spend = base * seasonal[month] * RNG.uniform(0.82, 1.18)
            cpm = {"Paid Search": 85, "Social": 55, "Email": 18, "Display": 32, "Affiliate": 42}[channel]
            ctr = {"Paid Search": 0.052, "Social": 0.018, "Email": 0.032, "Display": 0.009, "Affiliate": 0.041}[channel]
            cvr = {"Paid Search": 0.038, "Social": 0.022, "Email": 0.045, "Display": 0.014, "Affiliate": 0.055}[channel]
            impressions = int(spend / cpm * 1000 * RNG.uniform(0.9, 1.1))
            clicks = int(impressions * ctr * RNG.uniform(0.82, 1.18))
            leads = int(clicks * cvr * RNG.uniform(0.82, 1.18))
            rows.append({"date": iso(wk_start), "campaign_id": cid, "campaign_name": name, "channel": channel,
                         "spend": round(spend, 2), "impressions": impressions, "clicks": clicks, "leads": leads})
    return rows


SPEND = build_campaigns()
SPEND_BY_WEEK = defaultdict(list)
for row in SPEND:
    week_idx = (date.fromisoformat(row["date"]) - START).days // 7
    SPEND_BY_WEEK[week_idx].append(row)
CAMPAIGN_BY_ID = {row["campaign_id"]: row for row in SPEND}
CAMPAIGNS = sorted({(r["campaign_id"], r["campaign_name"], r["channel"]) for r in SPEND})


def choose_order_date():
    month_weights = {1: 0.85, 2: 0.82, 3: 0.96, 4: 0.96, 5: 1.0, 6: 1.18, 7: 0.95, 8: 0.96,
                     9: 0.98, 10: 1.02, 11: 1.38, 12: 1.26}
    month = weighted_choice(list(month_weights), list(month_weights.values()))
    if month == 2:
        max_day = 28
    elif month in (4, 6, 9, 11):
        max_day = 30
    else:
        max_day = 31
    return date(2025, month, RNG.randint(1, max_day))


def build_orders_and_items():
    orders, items = [], []
    order_id = 0
    for _ in range(3600):
        order_id += 1
        oid = f"O{order_id:06d}"
        order_date = choose_order_date()
        eligible = [c for c in CUSTOMERS if date.fromisoformat(c["signup_date"]) <= order_date]
        customer = RNG.choice(eligible)
        channel = weighted_choice(["Web", "App", "Store"], [52, 33, 15])
        status = weighted_choice(["Completed", "Returned", "Cancelled", "Pending"], [84, 6, 5, 5])
        campaign_id = ""
        if channel != "Store" and RNG.random() < 0.70:
            week_idx = min(52, (order_date - START).days // 7)
            options = SPEND_BY_WEEK.get(week_idx, [])
            if options:
                campaign_id = RNG.choice(options)["campaign_id"]
        shipping_days = "" if status == "Cancelled" else str(RNG.randint(1, 8 if status != "Returned" else 10))
        orders.append({
            "order_id": oid, "customer_id": customer["customer_id"], "order_date": iso(order_date),
            "channel": channel, "sales_rep": "" if channel != "Store" else RNG.choice(["张敏", "李强", "王芳", "陈晨"]),
            "status": status, "payment_method": weighted_choice(["Alipay", "WeChat Pay", "Credit Card", "Bank Transfer"], [42, 34, 18, 6]),
            "discount_code": weighted_choice(["", "NEW10", "VIP15", "FREESHIP"], [70, 12, 8, 10]),
            "shipping_days": shipping_days, "campaign_id": campaign_id,
        })
        n_items = weighted_choice([1, 2, 3, 4], [42, 33, 18, 7])
        picked = set()
        for _ in range(n_items):
            for _try in range(5):
                product = RNG.choices(PRODUCTS, weights=[CATEGORY_POPULARITY[p["category"]] / 5.5 for p in PRODUCTS], k=1)[0]
                if product["product_id"] not in picked:
                    break
            picked.add(product["product_id"])
            qty = weighted_choice([1, 2, 3, 4], [58, 27, 11, 4])
            discount = weighted_choice([0.0, 0.05, 0.10, 0.15, 0.20], [60, 15, 15, 7, 3])
            items.append({"order_id": oid, "product_id": product["product_id"], "quantity": qty,
                          "unit_price": product["unit_price"], "discount_rate": discount})
    # Data-quality wrinkles: 8 guest orders and 10 duplicated line items.
    guest_indices = RNG.sample(range(len(orders)), 8)
    for idx in guest_indices:
        if orders[idx]["status"] == "Completed":
            orders[idx]["customer_id"] = ""
    for _ in range(10):
        source = RNG.choice(items)
        items.insert(RNG.randrange(len(items) + 1), dict(source))
    return orders, items


ORDERS, ITEMS = build_orders_and_items()


def build_tickets():
    rows = []
    for i in range(1, 1401):
        oid = f"T{i:05d}"
        opened = random_date_between(date(2025, 1, 1), date(2025, 12, 20))
        opened_dt = datetime.combine(opened, datetime.min.time()) + timedelta(minutes=RNG.randint(0, 1439))
        customer = RNG.choice(CUSTOMERS)
        priority = weighted_choice(["Low", "Medium", "High", "Urgent"], [35, 45, 15, 5])
        status = weighted_choice(["Closed", "Open", "Pending"], [88, 7, 5])
        base_response = {"Low": 240, "Medium": 120, "High": 45, "Urgent": 15}[priority]
        first_response = max(1, int(RNG.lognormvariate(math.log(base_response), 0.55)))
        resolution_hours = max(0.5, RNG.lognormvariate(math.log({"Low": 30, "Medium": 18, "High": 8, "Urgent": 3}[priority]), 0.6))
        closed_dt = opened_dt + timedelta(minutes=first_response + resolution_hours * 60) if status == "Closed" else None
        score = ""
        if status == "Closed" and RNG.random() < 0.78:
            score = str(weighted_choice([1, 2, 3, 4, 5], [6, 8, 16, 32, 38]))
        rows.append({
            "ticket_id": oid, "customer_id": customer["customer_id"], "opened_at": opened_dt.strftime("%Y-%m-%d %H:%M"),
            "closed_at": closed_dt.strftime("%Y-%m-%d %H:%M") if closed_dt else "",
            "category": weighted_choice(["Logistics", "Return", "Product Inquiry", "Payment", "Account", "Other"], [30, 25, 20, 12, 8, 5]),
            "priority": priority, "channel": weighted_choice(["Chat", "Email", "Phone", "Social"], [45, 25, 20, 10]),
            "status": status, "first_response_minutes": first_response, "satisfaction_score": score,
        })
    return rows


def build_employees():
    rows = []
    departments = {"Sales": 0.25, "Operations": 0.22, "Technology": 0.25, "Support": 0.16, "Finance": 0.12}
    roles = {"Sales": ["Sales Representative", "Account Executive", "Sales Manager"],
             "Operations": ["Operations Specialist", "Operations Analyst", "Operations Manager"],
             "Technology": ["Software Engineer", "Data Analyst", "Engineering Manager"],
             "Support": ["Support Agent", "Support Specialist", "Support Team Lead"],
             "Finance": ["Financial Analyst", "Accountant", "Finance Manager"]}
    bands = [("P1", 6000, 8500), ("P2", 8000, 12000), ("P3", 11000, 16000), ("P4", 15000, 22000), ("P5", 21000, 30000), ("P6", 28000, 42000)]
    for i in range(1, 451):
        hire = random_date_between(date(2015, 1, 1), date(2025, 9, 30))
        dept = weighted_choice(list(departments), list(departments.values()))
        role = RNG.choice(roles[dept])
        band = weighted_choice(bands, [16, 22, 24, 19, 13, 6])
        satisfaction = "" if RNG.random() < 0.03 else str(round(RNG.uniform(1.2, 5.0), 1))
        overtime = weighted_choice(["Yes", "No"], [28, 72])
        distance = RNG.randint(1, 35)
        promotions = weighted_choice([0, 1, 2, 3, 4], [52, 30, 13, 4, 1])
        attrition_prob = 0.10 + (0.12 if overtime == "Yes" else 0) + (0.10 if distance > 25 else 0)
        if satisfaction:
            attrition_prob += (3.0 - float(satisfaction)) * 0.035
        attrition = "Yes" if RNG.random() < max(0.03, attrition_prob) else "No"
        rows.append({
            "employee_id": f"E{i:04d}", "hire_date": iso(hire), "department": dept, "role": role,
            "salary_band": band[0], "monthly_salary": RNG.randint(band[1], band[2]),
            "tenure_months": max(1, (date(2025, 12, 31) - hire).days // 30),
            "satisfaction": satisfaction, "overtime": overtime, "promotions": promotions,
            "distance_from_home": distance, "attrition": attrition,
        })
    return rows


TICKETS = build_tickets()
EMPLOYEES = build_employees()

if __name__ == "__main__":
    write_csv("customers.csv", list(CUSTOMERS[0].keys()), CUSTOMERS)
    write_csv("products.csv", list(PRODUCTS[0].keys()), PRODUCTS)
    write_csv("orders.csv", list(ORDERS[0].keys()), ORDERS)
    write_csv("order_items.csv", list(ITEMS[0].keys()), ITEMS)
    write_csv("marketing_spend.csv", list(SPEND[0].keys()), SPEND)
    write_csv("support_tickets.csv", list(TICKETS[0].keys()), TICKETS)
    write_csv("hr_attrition.csv", list(EMPLOYEES[0].keys()), EMPLOYEES)
    summary = {
        "customers": len(CUSTOMERS), "products": len(PRODUCTS), "orders": len(ORDERS),
        "order_items_including_duplicates": len(ITEMS),
        "order_items_unique": len({(r["order_id"], r["product_id"]) for r in ITEMS}),
        "marketing_spend_rows": len(SPEND), "support_tickets": len(TICKETS), "employees": len(EMPLOYEES),
        "guest_orders_without_customer_id": sum(1 for o in ORDERS if not o["customer_id"]),
    }
    import json
    (OUT / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
