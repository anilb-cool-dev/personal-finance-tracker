const Anthropic = require('@anthropic-ai/sdk');
const { PrismaClient } = require('@prisma/client');
const { logger } = require('../utils/logger');

const prisma = new PrismaClient();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const DEFAULT_CATEGORY_NAMES = [
  'Food & Dining', 'Groceries', 'Transport', 'Shopping',
  'Entertainment', 'Utilities', 'Health', 'Travel',
  'Housing', 'Subscriptions', 'Income', 'Transfers', 'Other',
];

/**
 * Try to match a transaction description to a rule or use AI fallback.
 */
async function categorizeTransaction(description, userId) {
  // 1. Try user rules first (ordered by priority desc)
  const rules = await prisma.categorizationRule.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { priority: 'desc' },
  });

  for (const rule of rules) {
    try {
      const regex = new RegExp(rule.pattern, 'i');
      if (regex.test(description)) return rule.category.id;
    } catch {
      if (description.toLowerCase().includes(rule.pattern.toLowerCase()))
        return rule.category.id;
    }
  }

  // 2. Built-in keyword rules
  const builtIn = getBuiltInCategory(description);
  if (builtIn) {
    const cat = await prisma.category.findFirst({
      where: { name: builtIn, OR: [{ isDefault: true }, { userId }] },
    });
    if (cat) return cat.id;
  }

  // 3. Claude AI fallback
  try {
    const result = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 50,
      messages: [{
        role: 'user',
        content: `Categorize this bank transaction description into exactly one of these categories: ${DEFAULT_CATEGORY_NAMES.join(', ')}.

Transaction: "${description}"

Reply with ONLY the category name, nothing else.`,
      }],
    });

    const aiCategory = result.content[0].text.trim();
    const cat = await prisma.category.findFirst({
      where: { name: aiCategory, OR: [{ isDefault: true }, { userId }] },
    });
    if (cat) return cat.id;
  } catch (err) {
    logger.warn(`AI categorization failed: ${err.message}`);
  }

  // 4. Fallback to "Other"
  const other = await prisma.category.findFirst({
    where: { name: 'Other', OR: [{ isDefault: true }, { userId }] },
  });
  return other?.id ?? null;
}

function getBuiltInCategory(description) {
  const desc = description.toLowerCase();
  if (/uber eats|doordash|grubhub|postmates|seamless/.test(desc)) return 'Food & Dining';
  if (/restaurant|cafe|coffee|starbucks|mcdonald|subway|pizza|sushi|burger/.test(desc)) return 'Food & Dining';
  if (/whole foods|trader joe|kroger|safeway|aldi|walmart|costco|target/.test(desc)) return 'Groceries';
  if (/uber|lyft|taxi|transit|mta|caltrain|bart|metro|parking|toll/.test(desc)) return 'Transport';
  if (/amazon|ebay|etsy|shopify|zara|h&m|nike|apple store/.test(desc)) return 'Shopping';
  if (/netflix|spotify|hulu|disney|hbo|youtube|twitch|steam/.test(desc)) return 'Subscriptions';
  if (/electric|gas|water|internet|comcast|at&t|verizon|t-mobile/.test(desc)) return 'Utilities';
  if (/doctor|hospital|pharmacy|cvs|walgreens|dental|vision|insurance/.test(desc)) return 'Health';
  if (/airbnb|hotel|marriott|hilton|airline|flight|delta|united|southwest/.test(desc)) return 'Travel';
  if (/rent|mortgage|hoa|maintenance/.test(desc)) return 'Housing';
  if (/payroll|salary|deposit|direct dep/.test(desc)) return 'Income';
  if (/transfer|zelle|venmo|paypal/.test(desc)) return 'Transfers';
  return null;
}

module.exports = { categorizeTransaction };
