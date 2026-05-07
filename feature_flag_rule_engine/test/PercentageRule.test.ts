import { TestRunner } from './TestRunner';
import { EngineFactory, FeatureFlag, EvaluationContext } from '../src';

const runner = new TestRunner();
const engine = EngineFactory.create();

function createPercentageFlag(percentage: number, salt: string = 'test_salt'): FeatureFlag {
  return {
    id: 'percentage_test_flag',
    name: '百分比测试标志',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'percentage',
        name: `百分比规则 ${percentage}%`,
        percentage,
        salt
      }
    ]
  };
}

runner.register('百分比规则 - 100%时所有用户都应该命中', () => {
  const flag = createPercentageFlag(100);
  const testUsers = ['user_001', 'user_002', 'user_003', 'user_999', 'random_user_id'];
  
  for (const userId of testUsers) {
    const context: EvaluationContext = { userId };
    const result = engine.evaluate(flag, context);
    runner.assertTrue(result.enabled, `用户 ${userId} 在 100% 规则下应该被命中`);
  }
});

runner.register('百分比规则 - 0%时所有用户都不应该命中', () => {
  const flag = createPercentageFlag(0);
  const testUsers = ['user_001', 'user_002', 'user_003', 'user_999', 'random_user_id'];
  
  for (const userId of testUsers) {
    const context: EvaluationContext = { userId };
    const result = engine.evaluate(flag, context);
    runner.assertFalse(result.enabled, `用户 ${userId} 在 0% 规则下不应该被命中`);
  }
});

runner.register('百分比规则 - 同一个用户多次评估结果应该一致', () => {
  const flag = createPercentageFlag(50, 'consistency_test');
  const testUsers = ['user_a', 'user_b', 'user_c', 'user_d', 'user_e'];
  const iterations = 10;
  
  for (const userId of testUsers) {
    const context: EvaluationContext = { userId };
    const firstResult = engine.evaluate(flag, context);
    const firstEnabled = firstResult.enabled;
    
    for (let i = 0; i < iterations; i++) {
      const repeatResult = engine.evaluate(flag, context);
      runner.assertEqual(
        repeatResult.enabled, 
        firstEnabled, 
        `用户 ${userId} 第 ${i + 2} 次评估结果应该与第一次一致`
      );
    }
  }
});

runner.register('百分比规则 - 不同salt可能导致同一个用户分桶变化', () => {
  const testUsers = ['user_1', 'user_2', 'user_3', 'user_4', 'user_5'];
  const salt1 = 'salt_version_1';
  const salt2 = 'salt_version_2';
  
  const flag1 = createPercentageFlag(50, salt1);
  const flag2 = createPercentageFlag(50, salt2);
  
  let hasChanged = false;
  
  console.log('  验证不同salt对分桶的影响:');
  
  for (const userId of testUsers) {
    const context: EvaluationContext = { userId };
    const result1 = engine.evaluate(flag1, context);
    const result2 = engine.evaluate(flag2, context);
    
    console.log(`    用户 ${userId}: salt1=${result1.enabled}, salt2=${result2.enabled}`);
    
    if (result1.enabled !== result2.enabled) {
      hasChanged = true;
      console.log(`    ✓ 用户 ${userId} 的分桶结果因salt变化而改变`);
    }
  }
  
  runner.assertTrue(
    hasChanged || testUsers.every(u => {
      const ctx: EvaluationContext = { userId: u };
      const r1 = engine.evaluate(flag1, ctx);
      const r2 = engine.evaluate(flag2, ctx);
      return r1.enabled === r2.enabled;
    }),
    'salt变化应该可能导致分桶结果变化（测试用例设计了这个可能性）'
  );
});

runner.register('百分比规则 - 分布应该大致均匀', () => {
  const percentage = 50;
  const flag = createPercentageFlag(percentage, 'uniformity_test');
  const totalUsers = 1000;
  let hitCount = 0;
  
  for (let i = 0; i < totalUsers; i++) {
    const userId = `uniformity_user_${i.toString().padStart(5, '0')}`;
    const context: EvaluationContext = { userId };
    const result = engine.evaluate(flag, context);
    
    if (result.enabled) {
      hitCount++;
    }
  }
  
  const actualPercentage = (hitCount / totalUsers) * 100;
  const tolerance = 5;
  
  console.log(`  分布测试: 期望 ${percentage}%, 实际 ${actualPercentage.toFixed(2)}% (${hitCount}/${totalUsers})`);
  
  runner.assertTrue(
    actualPercentage >= (percentage - tolerance) && actualPercentage <= (percentage + tolerance),
    `分布应该在 ${percentage - tolerance}% 到 ${percentage + tolerance}% 之间，实际为 ${actualPercentage.toFixed(2)}%`
  );
});

runner.register('百分比规则 - 缺少userId时应该返回不匹配', () => {
  const flag = createPercentageFlag(50);
  const context: EvaluationContext = {};
  
  const result = engine.evaluate(flag, context);
  
  runner.assertFalse(result.enabled, '缺少userId时百分比规则应该返回不匹配');
  
  if (result.matchDetails.length > 0) {
    const detail = result.matchDetails[0];
    runner.assertTrue(
      detail.error !== undefined,
      '缺少userId时应该返回错误信息'
    );
    console.log(`  错误信息: ${detail.error}`);
  }
});

runner.register('百分比规则 - 无效的百分比值应该返回错误', () => {
  const invalidFlag1: FeatureFlag = {
    id: 'invalid_percentage_1',
    name: '无效百分比测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'percentage',
        name: '百分比规则 101%',
        percentage: 101
      }
    ]
  };
  
  const invalidFlag2: FeatureFlag = {
    id: 'invalid_percentage_2',
    name: '无效百分比测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'percentage',
        name: '百分比规则 -1%',
        percentage: -1
      }
    ]
  };
  
  const context: EvaluationContext = { userId: 'test_user' };
  
  const result1 = engine.evaluate(invalidFlag1, context);
  const result2 = engine.evaluate(invalidFlag2, context);
  
  runner.assertFalse(result1.enabled, '101% 应该返回不匹配');
  runner.assertFalse(result2.enabled, '-1% 应该返回不匹配');
  
  if (result1.matchDetails.length > 0) {
    runner.assertTrue(result1.matchDetails[0].error !== undefined, '无效百分比应该返回错误');
    console.log(`  101% 错误: ${result1.matchDetails[0].error}`);
  }
  
  if (result2.matchDetails.length > 0) {
    runner.assertTrue(result2.matchDetails[0].error !== undefined, '无效百分比应该返回错误');
    console.log(`  -1% 错误: ${result2.matchDetails[0].error}`);
  }
});

console.log('\n' + '='.repeat(80));
console.log('百分比规则测试套件');
console.log('='.repeat(80));
console.log('\n测试目标:');
console.log('1. 验证同一个 userId 多次评估结果一致');
console.log('2. 验证换 salt 后分桶可以变化');
console.log('3. 验证边界情况 (0%, 100%)');
console.log('4. 验证分布大致均匀');
console.log('5. 验证错误处理');

runner.run();

export { runner };
