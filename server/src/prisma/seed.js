const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining',    color: '#f97316', icon: '🍔', isDefault: true },
  { name: 'Groceries',        color: '#84cc16', icon: '🛒', isDefault: true },
  { name: 'Transport',        color: '#3b82f6', icon: '🚗', isDefault: true },
  { name: 'Shopping',         color: '#ec4899', icon: '🛍️', isDefault: true },
  { name: 'Entertainment',    color: '#a855f7', icon: '🎬', isDefault: true },
  { name: 'Utilities',        color: '#06b6d4', icon: '⚡', isDefault: true },
  { name: 'Health',           color: '#10b981', icon: '❤️', isDefault: true },
  { name: 'Travel',           color: '#f59e0b', icon: '✈️', isDefault: true },
  { name: 'Housing',          color: '#6366f1', icon: '🏠', isDefault: true },
  { name: 'Subscriptions',    color: '#8b5cf6', icon: '📺', isDefault: true },
  { name: 'Income',           color: '#22c55e', icon: '💰', isDefault: true },
  { name: 'Transfers',        color: '#94a3b8', icon: '↔️',  isDefault: true },
  { name: 'Other',            color: '#64748b', icon: '📌', isDefault: true },
];

async function main() {
  console.log('Seeding default categories...');
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { id: `default-${cat.name.toLowerCase().replace(/\s+/g, '-')}` },
      update: {},
      create: {
        id: `default-${cat.name.toLowerCase().replace(/\s+/g, '-')}`,
        ...cat,
        userId: null,
      },
    });
  }
  console.log('✅ Seed complete');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
