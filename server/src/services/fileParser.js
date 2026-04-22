const { parse } = require('csv-parse/sync');
const crypto = require('crypto');

/**
 * Parse a CSV buffer. Returns array of raw rows.
 */
function parseCSV(buffer) {
  return parse(buffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
}

/**
 * Parse OFX/QFX buffer. Returns array of transaction-like objects.
 */
function parseOFX(buffer) {
  const text = buffer.toString('utf8');
  const transactions = [];

  // Match STMTTRN blocks (works for both SGML and XML OFX)
  const trxRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match;

  while ((match = trxRegex.exec(text)) !== null) {
    const block = match[1];
    const get = (tag) => {
      const m = new RegExp(`<${tag}>([^<\r\n]+)`, 'i').exec(block);
      return m ? m[1].trim() : null;
    };

    const dtposted = get('DTPOSTED'); // e.g. 20240115120000
    const date = dtposted
      ? new Date(`${dtposted.slice(0,4)}-${dtposted.slice(4,6)}-${dtposted.slice(6,8)}`)
      : null;

    const amount = parseFloat(get('TRNAMT') || '0');
    const description = get('MEMO') || get('NAME') || 'Unknown';
    const fitid = get('FITID');

    if (date && !isNaN(amount)) {
      transactions.push({ date, description, amount, fitid });
    }
  }

  return transactions;
}

/**
 * Normalize mapped CSV rows into standard transaction objects.
 * columnMap: { date, description, amount, creditAmount?, debitAmount? }
 */
function normalizeCsvRows(rows, columnMap) {
  return rows.map((row) => {
    const dateStr = row[columnMap.date];
    const description = row[columnMap.description] || 'Unknown';
    let amount;

    if (columnMap.creditAmount && columnMap.debitAmount) {
      const credit = parseFloat(row[columnMap.creditAmount] || '0');
      const debit = parseFloat(row[columnMap.debitAmount] || '0');
      amount = credit - debit;
    } else {
      amount = parseFloat((row[columnMap.amount] || '0').replace(/[$,]/g, ''));
    }

    return {
      date: new Date(dateStr),
      description: description.trim(),
      amount: isNaN(amount) ? 0 : amount,
    };
  }).filter((t) => t.date && !isNaN(t.date.getTime()));
}

/**
 * Generate a stable hash for duplicate detection.
 */
function generateImportHash(accountId, date, description, amount) {
  const raw = `${accountId}|${date.toISOString().split('T')[0]}|${description}|${amount}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
}

module.exports = { parseCSV, parseOFX, normalizeCsvRows, generateImportHash };
