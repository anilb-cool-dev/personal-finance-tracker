const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/auth');

const prisma = new PrismaClient();

router.use(authenticate);

// GET /api/accounts
router.get('/', async (req, res) => {
  const accounts = await prisma.account.findMany({
    where: { userId: req.user.id },
    include: { _count: { select: { transactions: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(accounts);
});

// POST /api/accounts
router.post('/', async (req, res) => {
  const { name, type, institution } = req.body;
  if (!name || !type) return res.status(400).json({ error: 'name and type are required' });
  const account = await prisma.account.create({
    data: { name, type, institution: institution || '', userId: req.user.id },
  });
  res.status(201).json(account);
});

// PUT /api/accounts/:id
router.put('/:id', async (req, res) => {
  const account = await prisma.account.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!account) return res.status(404).json({ error: 'Account not found' });
  const updated = await prisma.account.update({ where: { id: req.params.id }, data: req.body });
  res.json(updated);
});

// DELETE /api/accounts/:id
router.delete('/:id', async (req, res) => {
  const account = await prisma.account.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!account) return res.status(404).json({ error: 'Account not found' });
  await prisma.account.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
