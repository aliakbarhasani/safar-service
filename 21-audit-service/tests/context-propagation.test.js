/**
 * context-propagation.test.js - Validates AsyncLocalStorage correlation ID propagation
 *
 * Tests that:
 * 1. correlationId is accessible inside nested async functions
 * 2. Different async contexts have independent correlationIds
 * 3. The logger correctly reads the correlationId from context
 */

const { requestContext } = require('../../00-infrastructure/logger/context');

describe('21-audit-service - Context Propagation', () => {
  test('correlationId is accessible inside nested async function', async () => {
    const id = 'test-correlation-1';
    await requestContext.run({ correlationId: id }, async () => {
      const store = requestContext.getStore();
      expect(store).toBeDefined();
      expect(store.correlationId).toBe(id);

      // Nested async operation
      await new Promise((resolve) => setTimeout(resolve, 10));
      const store2 = requestContext.getStore();
      expect(store2.correlationId).toBe(id);
    });
  });

  test('different async contexts have independent correlationIds', async () => {
    const results = {};

    const taskA = requestContext.run({ correlationId: 'ctx-A' }, async () => {
      await new Promise((r) => setTimeout(r, 5));
      results.a = requestContext.getStore()?.correlationId;
    });

    const taskB = requestContext.run({ correlationId: 'ctx-B' }, async () => {
      await new Promise((r) => setTimeout(r, 10));
      results.b = requestContext.getStore()?.correlationId;
    });

    await Promise.all([taskA, taskB]);
    expect(results.a).toBe('ctx-A');
    expect(results.b).toBe('ctx-B');
  });

  test('outside context getStore returns undefined', () => {
    const store = requestContext.getStore();
    expect(store).toBeUndefined();
  });

  test('logger reads correlationId from context', async () => {
    const logger = require('../../00-infrastructure/logger/logger');
    const id = 'logger-test-id';

    // Capture console.log output
    const origLog = console.log;
    let logOutput = '';
    console.log = (msg) => { logOutput = msg; };

    try {
      await requestContext.run({ correlationId: id }, () => {
        logger.info('test message');
      });
    } finally {
      console.log = origLog;
    }

    expect(logOutput).toContain(id);
    const parsed = JSON.parse(logOutput);
    expect(parsed.correlationId).toBe(id);
    expect(parsed.message).toBe('test message');
  });
});

