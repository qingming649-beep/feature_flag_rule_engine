import { TestRunner } from './TestRunner';
import { EngineFactory, FeatureFlag, EvaluationContext, ClientVersionRule } from '../src';

const runner = new TestRunner();
const engine = EngineFactory.create();

function createVersionFlag(rule: ClientVersionRule): FeatureFlag {
  return {
    id: 'version_test_flag',
    name: '版本测试标志',
    enabled: true,
    defaultEnabled: false,
    rules: [rule]
  };
}

runner.register('版本比较 - 1.10.0 应该大于 1.2.0 (关键测试)', () => {
  console.log('\n  关键测试: 1.10.0 vs 1.2.0');
  console.log('  这个测试验证语义化版本比较是否正确处理多位数的版本号');
  console.log('  预期: 1.10.0 > 1.2.0 (因为 10 > 2)');
  
  const testCases = [
    {
      clientVersion: '1.10.0',
      ruleVersion: '1.2.0',
      operator: 'gt' as const,
      expected: true,
      description: '1.10.0 > 1.2.0 应该为 true'
    },
    {
      clientVersion: '1.10.0',
      ruleVersion: '1.2.0',
      operator: 'gte' as const,
      expected: true,
      description: '1.10.0 >= 1.2.0 应该为 true'
    },
    {
      clientVersion: '1.2.0',
      ruleVersion: '1.10.0',
      operator: 'lt' as const,
      expected: true,
      description: '1.2.0 < 1.10.0 应该为 true'
    },
    {
      clientVersion: '1.2.0',
      ruleVersion: '1.10.0',
      operator: 'lte' as const,
      expected: true,
      description: '1.2.0 <= 1.10.0 应该为 true'
    },
    {
      clientVersion: '1.10.0',
      ruleVersion: '1.10.0',
      operator: 'eq' as const,
      expected: true,
      description: '1.10.0 == 1.10.0 应该为 true'
    }
  ];
  
  for (const tc of testCases) {
    const flag = createVersionFlag({
      type: 'client_version',
      name: `版本规则 ${tc.operator} ${tc.ruleVersion}`,
      operator: tc.operator,
      version: tc.ruleVersion
    });
    
    const context: EvaluationContext = { clientVersion: tc.clientVersion };
    const result = engine.evaluate(flag, context);
    
    console.log(`    测试: ${tc.clientVersion} ${tc.operator} ${tc.ruleVersion}`);
    console.log(`      预期: ${tc.expected}, 实际: ${result.enabled}`);
    
    runner.assertEqual(result.enabled, tc.expected, tc.description);
  }
});

runner.register('版本比较 - 边界情况测试', () => {
  console.log('\n  边界情况测试:');
  
  const testCases = [
    {
      clientVersion: '0.0.1',
      ruleVersion: '0.0.1',
      operator: 'eq' as const,
      expected: true,
      description: '0.0.1 == 0.0.1'
    },
    {
      clientVersion: '999.999.999',
      ruleVersion: '999.999.999',
      operator: 'eq' as const,
      expected: true,
      description: '999.999.999 == 999.999.999'
    },
    {
      clientVersion: '2.0.0',
      ruleVersion: '1.999.999',
      operator: 'gt' as const,
      expected: true,
      description: '2.0.0 > 1.999.999'
    }
  ];
  
  for (const tc of testCases) {
    const flag = createVersionFlag({
      type: 'client_version',
      name: `版本规则`,
      operator: tc.operator,
      version: tc.ruleVersion
    });
    
    const context: EvaluationContext = { clientVersion: tc.clientVersion };
    const result = engine.evaluate(flag, context);
    
    console.log(`    ${tc.description}: 预期 ${tc.expected}, 实际 ${result.enabled}`);
    runner.assertEqual(result.enabled, tc.expected, tc.description);
  }
});

runner.register('版本比较 - 所有操作符测试', () => {
  console.log('\n  所有操作符测试 (版本 1.5.0 vs 规则版本 1.5.0):');
  
  const clientVersion = '1.5.0';
  const ruleVersion = '1.5.0';
  
  const testCases = [
    { operator: 'eq' as const, expected: true, description: '==' },
    { operator: 'neq' as const, expected: false, description: '!=' },
    { operator: 'gt' as const, expected: false, description: '>' },
    { operator: 'gte' as const, expected: true, description: '>=' },
    { operator: 'lt' as const, expected: false, description: '<' },
    { operator: 'lte' as const, expected: true, description: '<=' }
  ];
  
  for (const tc of testCases) {
    const flag = createVersionFlag({
      type: 'client_version',
      name: `版本规则 ${tc.operator}`,
      operator: tc.operator,
      version: ruleVersion
    });
    
    const context: EvaluationContext = { clientVersion };
    const result = engine.evaluate(flag, context);
    
    console.log(`    ${clientVersion} ${tc.description} ${ruleVersion}: 预期 ${tc.expected}, 实际 ${result.enabled}`);
    runner.assertEqual(result.enabled, tc.expected, `${clientVersion} ${tc.description} ${ruleVersion}`);
  }
});

runner.register('版本比较 - 实际场景测试', () => {
  console.log('\n  实际场景测试:');
  
  const scenarios = [
    {
      name: '新功能只对 2.0.0 及以上版本开放',
      clientVersion: '1.9.9',
      ruleVersion: '2.0.0',
      operator: 'gte' as const,
      expected: false,
      description: '1.9.9 < 2.0.0，不应该开放'
    },
    {
      name: '新功能只对 2.0.0 及以上版本开放',
      clientVersion: '2.0.0',
      ruleVersion: '2.0.0',
      operator: 'gte' as const,
      expected: true,
      description: '2.0.0 >= 2.0.0，应该开放'
    },
    {
      name: '新功能只对 2.0.0 及以上版本开放',
      clientVersion: '2.1.0',
      ruleVersion: '2.0.0',
      operator: 'gte' as const,
      expected: true,
      description: '2.1.0 >= 2.0.0，应该开放'
    },
    {
      name: '已知Bug版本 1.3.5 禁用功能',
      clientVersion: '1.3.5',
      ruleVersion: '1.3.5',
      operator: 'neq' as const,
      expected: false,
      description: '1.3.5 == 1.3.5，不应该开放'
    },
    {
      name: '已知Bug版本 1.3.5 禁用功能',
      clientVersion: '1.3.6',
      ruleVersion: '1.3.5',
      operator: 'neq' as const,
      expected: true,
      description: '1.3.6 != 1.3.5，应该开放'
    }
  ];
  
  for (const s of scenarios) {
    const flag = createVersionFlag({
      type: 'client_version',
      name: s.name,
      operator: s.operator,
      version: s.ruleVersion
    });
    
    const context: EvaluationContext = { clientVersion: s.clientVersion };
    const result = engine.evaluate(flag, context);
    
    console.log(`    场景: ${s.name}`);
    console.log(`      客户端版本: ${s.clientVersion}, 规则版本: ${s.ruleVersion}, 操作符: ${s.operator}`);
    console.log(`      预期: ${s.expected}, 实际: ${result.enabled} - ${s.description}`);
    
    runner.assertEqual(result.enabled, s.expected, s.description);
  }
});

runner.register('版本比较 - 缺少客户端版本时应该返回错误', () => {
  const flag = createVersionFlag({
    type: 'client_version',
    name: '版本规则',
    operator: 'gte',
    version: '1.0.0'
  });
  
  const context: EvaluationContext = {};
  const result = engine.evaluate(flag, context);
  
  runner.assertFalse(result.enabled, '缺少客户端版本时应该返回不匹配');
  
  if (result.matchDetails.length > 0) {
    const detail = result.matchDetails[0];
    runner.assertTrue(detail.error !== undefined, '缺少客户端版本时应该返回错误信息');
    console.log(`\n  错误信息: ${detail.error}`);
  }
});

runner.register('版本比较 - 无效版本格式测试', () => {
  const invalidVersions = [
    'invalid',
    '1.0',
    '1',
    '1.0.0.0.0',
    'v1.0.0',
    '1.x.0'
  ];
  
  console.log('\n  无效版本格式测试:');
  
  for (const invalidVersion of invalidVersions) {
    const flag: FeatureFlag = {
      id: 'test',
      name: '测试',
      enabled: true,
      defaultEnabled: false,
      rules: [
        {
          type: 'client_version',
          name: '版本规则',
          operator: 'gte',
          version: '1.0.0'
        }
      ]
    };
    
    const context: EvaluationContext = { clientVersion: invalidVersion };
    const result = engine.evaluate(flag, context);
    
    console.log(`    版本 "${invalidVersion}": 返回 ${result.enabled}`);
    
    if (result.matchDetails.length > 0 && result.matchDetails[0].error) {
      console.log(`      错误: ${result.matchDetails[0].error}`);
    }
  }
});

console.log('\n' + '='.repeat(80));
console.log('客户端版本比较测试套件');
console.log('='.repeat(80));
console.log('\n测试目标:');
console.log('1. 验证 1.10.0 > 1.2.0 这种容易比错的情况');
console.log('2. 验证所有操作符 (eq, neq, gt, gte, lt, lte)');
console.log('3. 验证边界情况');
console.log('4. 验证错误处理');

runner.run();

export { runner };
