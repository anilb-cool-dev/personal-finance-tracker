const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/auth');
const { parseCSV, parseOFX, normalizeCsvRows, generateImportHash } = require('../services/fileParser');
const { categorizeTransaction } = require('../services/categorization');
const { logger } = require('../utils/logger');

const prisma = new PrismaClient();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.csv', '.ofx', '.qfx'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

router.use(authenticate);

/**
 * POST /api/import/preview
 * Upload a CSV and return column headers + first 5 rows for mapping UI
 */
router.post('/preview', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded or unsupported format' });

  const ext = path.extname(req.file.originalname).toLowerCase();

  if (ext === '.csv') {
    const rows = parseCSV(req.file.buffer);
    return res.json({
      type: 'csv',
      columns: rows.length > 0 ? Object.keys(rows[0]) : [],
      preview: rows.slice(0, 5),
    });
  }

  if (ext === '.ofx' || ext === '.qfx') {
    const txs = parseOFX(req.file.buffer);
    return res.json({
      type: 'ofx',
      preview: txs.slice(0, 5),
      totalFound: txs.length,
    });
  }

  res.status(400).json({ error: 'Unsupported file type' });
});

/**
 * POST /api/import/commit
 * Actually import the file into the database.
 * Body (form-data): file, accountId, columnMap (JSON string, for CSV only)
 */
router.post('/commit', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const { accountId, columnMap: columnMapStr } = req.body;
  if (!accountId) return res.status(400).json({ error: 'accountId is required' });

  // Verify account belongs to user
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId: req.user.id },
  });
  if (!account) return res.status(404).json({ error: 'Account not found' });

  const ext = path.extname(req.file.originalname).toLowerCase();
  let rawTransactions = [];

  try {
    if (ext === '.csv') {
      const columnMap = JSON.parse(columnMapStr || '{}');
      if (!columnMap.date || !columnMap.description) {
        return res.status(400).json({ error: 'columnMap must include date and description fields' });
      }
      const rows = parseCSV(req.file.buffer);
      rawTransactions = normalizeCsvRows(rows, columnMap);
    } else if (ext === '.ofx' || ext === '.qfx') {
      rawTransactions = parseOFX(req.file.buffer);
    }
  } catch (err) {
    logger.error(`File parse error: ${err.message}`);
    return res.status(422).json({ error: `Could not parse file: ${err.message}` });
  }

  let imported = 0;
  let skipped = 0;
  const errors = [];

  for (const tx of rawTransactions) {
    const hash = generateImportHash(accountId, tx.date, tx.description, tx.amount);

    // Duplicate check
    const exists = await prisma.transaction.findUnique({ where: { importHash: hash } });
    if (exists) { skipped++; continue; }

    try {
      const categoryId = await categorizeTransaction(tx.description, req.user.id);
      await prisma.transaction.create({
        data: {
          accountId,
          date: tx.date,
          description: tx.description,
          rawDescription: tx.description,
          amount: tx.amount,
          categoryId,
          importHash: hash,
        },
      });
      imported++;
    } catch (err) {
      errors.push({ description: tx.description, error: err.message });
      logger.error(`Import error for "${tx.description}": ${err.message}`);
    }
  }

  res.json({ imported, skipped, errors, total: rawTransactions.length });
});

module.exports = router;
