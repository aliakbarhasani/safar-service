jest.mock('../db/pg', () => ({ query: jest.fn() }));

const pg = require('../db/pg');
const Transaction = require('../models/transaction.model');
const config = require('../../13-config-system/server.config');

describe('Transaction model currency filters', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    pg.query.mockResolvedValue({ rows: [{ total: '1' }] });
  });

  test('filters user history and count by configured currency using bound parameters', async () => {
    const currencyId = config.wallet.currency;

    await Transaction.findByUserId('user-1', {
      currencyId,
      type: 'DEBIT',
      limit: 10,
      offset: 20,
    });
    expect(pg.query).toHaveBeenLastCalledWith(
      expect.stringContaining('currency_id = $2'),
      ['user-1', currencyId, 'DEBIT', 10, 20],
    );

    await expect(Transaction.countByUserId('user-1', 'DEBIT', currencyId)).resolves.toBe(1);
    expect(pg.query).toHaveBeenLastCalledWith(
      expect.stringContaining('currency_id = $2'),
      ['user-1', currencyId, 'DEBIT'],
    );
  });
});
