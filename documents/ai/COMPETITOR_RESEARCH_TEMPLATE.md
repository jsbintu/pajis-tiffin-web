# Competitor Research (Mississauga & Brampton)

Goal: Confirm our pricing and serving sizes are competitive in the GTA market. Use this template to collect prices and inclusions. Then run the analysis steps below.

Note: We cannot browse automatically without explicit URLs. Please paste official URLs or data you verify manually.

## Data to Collect (per provider)
- Provider name
- URL
- Weekly plans (Single, Couple, Family) with serving description
- Monthly plans (Single, Couple, Family)
- Add-ons (Saturday, sweet dish, extra rotis/rice)
- What’s included (rotis count, rice portion, mains, raita)
- Delivery coverage and fees

## CSV Template (docs/ai/competitors.csv)
Create this file and paste rows in the following format:

provider,url,plan_type,family_size,serving_size,days_per_week,weekly_price,monthly_price,rotis_count,rice_grams,mains_total_oz,raita_included,addons
Example Tiffin,https://example.com,Weekly,Single,Regular,5,55,,5,200,24,true,"saturday=7; sweet=2.5; extra_roti=1.5; extra_rice=2"
Example Tiffin,https://example.com,Monthly,Single,Regular,20,,209,5,200,24,true,"saturday=28/mo; sweet=2.5; extra_roti=1.5; extra_rice=2"

## Suggested CLI Workflow (Warp/PowerShell)
1) Create the CSV file
- New-Item -ItemType File -Path docs/ai/competitors.csv
- Populate it in your editor

2) Run a quick consistency check (counts, averages)
- This is a simple Node script you can drop into scripts/compare-prices.mjs

```js
import fs from 'node:fs';
import path from 'node:path';

const csvPath = path.join(process.cwd(), 'docs/ai/competitors.csv');
if (!fs.existsSync(csvPath)) {
  console.error('Missing docs/ai/competitors.csv');
  process.exit(1);
}

const rows = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean).slice(1);
const parse = (s)=> (s?.trim() === '' ? null : s.trim());

const data = rows.map(r => {
  const [provider,url,plan_type,family_size,serving_size,days_per_week,weekly_price,monthly_price,rotis_count,rice_grams,mains_total_oz,raita_included,addons] = r.split(',');
  return { provider, url, plan_type, family_size, serving_size, days_per_week: +days_per_week, weekly_price: +weekly_price || null, monthly_price: +monthly_price || null, rotis_count: +rotis_count || null, rice_grams: +rice_grams || null, mains_total_oz: +mains_total_oz || null, raita_included: raita_included === 'true', addons };
});

function avg(arr) { const f = arr.filter(v => Number.isFinite(v)); return f.length ? (f.reduce((a,b)=>a+b,0)/f.length) : null; }

const groups = {};
for (const row of data) {
  const key = `${row.plan_type}-${row.family_size}-${row.serving_size}`;
  groups[key] ||= [];
  groups[key].push(row);
}

for (const [key, rows] of Object.entries(groups)) {
  const wp = avg(rows.map(r => r.weekly_price));
  const mp = avg(rows.map(r => r.monthly_price));
  const rotis = avg(rows.map(r => r.rotis_count));
  const rice = avg(rows.map(r => r.rice_grams));
  console.log(key.padEnd(30), 'weekly_avg=', wp?.toFixed(2), 'monthly_avg=', mp?.toFixed(2), 'rotis_avg=', rotis, 'rice_avg=', rice);
}
```

Run with: node scripts/compare-prices.mjs

3) Update PRICING_STRATEGY.md based on the averages and decide our final prices.

## Decision Checklist
- Are we under/over market by >10% for comparable servings?
- Do we include raita (we do) and is that market standard?
- Do we offer Saturday and sweet dish more flexibly than others?
- Are our Large portions clearly larger in rotis/rice/mains?

Once complete, lock in prices in seed data and publish on the website.
