const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/auth');

const prisma = new PrismaClient();
router.use(authenticate);

// GET /api/categories — default + user's own
router.get('/', async (req, res) => {
  const categories = await prisma.category.findMany({
    where: { OR: [{ isDefault: true }, { userId: req.user.id }] },
    orderBy: { name: 'asc' },
  });
  res.json(categories);
});

// POST /api/categories
router.post('/', async (req, res) => {
  const { name, color, icon } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const category = await prisma.category.create({
    data: { name, color: color || '#6366f1', icon, userId: req.user.id },
  });
  res.status(201).json(category);
});

// PUT /api/categories/:id
router.put('/:id', async (req, res) => {
  const cat = await prisma.category.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!cat) return res.status(404).json({ error: 'Category not found or is a default category' });
  const updated = await prisma.category.update({ where: { id: req.params.id }, data: req.body });
  res.json(updated);
});

// DELETE /api/categories/:id
router.delete('/:id', async (req, res) => {
  const cat = await prisma.category.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!cat) return res.status(404).json({ error: 'Category not found or is a default category' });
  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
