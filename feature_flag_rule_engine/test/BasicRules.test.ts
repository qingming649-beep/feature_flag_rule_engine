import { TestRunner } from './TestRunner';
import { EngineFactory, FeatureFlag, EvaluationContext } from '../src';

const runner = new TestRunner();
const engine = EngineFactory.create();

runner.register('用户ID白名单规则 - 白名单内的用户应该命中', () => {
  const flag: FeatureFlag = {
    id: 'whitelist_test',
    name: '白名单测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'user_id_whitelist',
        name: '内部测试用户白名单',
        userIds: ['user_001', 'user_002', 'user_003']
      }
    ]
  };
  
  const testCases = [
    { userId: 'user_001', expected: true, description: 'user_001 在白名单中' },
    { userId: 'user_002', expected: true, description: 'user_002 在白名单中' },
    { userId: 'user_003', expected: true, description: 'user_003 在白名单中' },
    { userId: 'user_004', expected: false, description: 'user_004 不在白名单中' },
    { userId: 'random_user', expected: false, description: 'random_user 不在白名单中' }
  ];
  
  console.log('\n  白名单测试:');
  
  for (const tc of testCases) {
    const context: EvaluationContext = { userId: tc.userId };
    const result = engine.evaluate(flag, context);
    
    console.log(`    用户 ${tc.userId}: 预期 ${tc.expected}, 实际 ${result.enabled} - ${tc.description}`);
    runner.assertEqual(result.enabled, tc.expected, tc.description);
  }
});

runner.register('用户ID白名单规则 - 缺少userId时应该返回不匹配', () => {
  const flag: FeatureFlag = {
    id: 'whitelist_test',
    name: '白名单测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'user_id_whitelist',
        name: '白名单',
        userIds: ['user_001']
      }
    ]
  };
  
  const context: EvaluationContext = {};
  const result = engine.evaluate(flag, context);
  
  runner.assertFalse(result.enabled, '缺少userId时应该返回不匹配');
  
  if (result.matchDetails.length > 0) {
    runner.assertTrue(result.matchDetails[0].error !== undefined, '应该返回错误信息');
    console.log(`\n  错误信息: ${result.matchDetails[0].error}`);
  }
});

runner.register('地区规则 - in操作符测试', () => {
  const flag: FeatureFlag = {
    id: 'region_test',
    name: '地区测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'region',
        name: '华北地区',
        regions: ['cn-beijing', 'cn-tianjin', 'cn-shijiazhuang'],
        operator: 'in'
      }
    ]
  };
  
  const testCases = [
    { region: 'cn-beijing', expected: true, description: '北京在华北地区' },
    { region: 'cn-tianjin', expected: true, description: '天津在华北地区' },
    { region: 'cn-shanghai', expected: false, description: '上海不在华北地区' },
    { region: 'cn-guangzhou', expected: false, description: '广州不在华北地区' }
  ];
  
  console.log('\n  地区规则 (in操作符) 测试:');
  
  for (const tc of testCases) {
    const context: EvaluationContext = { region: tc.region };
    const result = engine.evaluate(flag, context);
    
    console.log(`    地区 ${tc.region}: 预期 ${tc.expected}, 实际 ${result.enabled} - ${tc.description}`);
    runner.assertEqual(result.enabled, tc.expected, tc.description);
  }
});

runner.register('地区规则 - not_in操作符测试', () => {
  const flag: FeatureFlag = {
    id: 'region_test',
    name: '地区测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'region',
        name: '非限制地区',
        regions: ['cn-restricted-1', 'cn-restricted-2'],
        operator: 'not_in'
      }
    ]
  };
  
  const testCases = [
    { region: 'cn-beijing', expected: true, description: '北京不在限制列表中' },
    { region: 'cn-shanghai', expected: true, description: '上海不在限制列表中' },
    { region: 'cn-restricted-1', expected: false, description: '限制地区1在列表中，应该被排除' },
    { region: 'cn-restricted-2', expected: false, description: '限制地区2在列表中，应该被排除' }
  ];
  
  console.log('\n  地区规则 (not_in操作符) 测试:');
  
  for (const tc of testCases) {
    const context: EvaluationContext = { region: tc.region };
    const result = engine.evaluate(flag, context);
    
    console.log(`    地区 ${tc.region}: 预期 ${tc.expected}, 实际 ${result.enabled} - ${tc.description}`);
    runner.assertEqual(result.enabled, tc.expected, tc.description);
  }
});

runner.register('地区规则 - 缺少region时应该返回不匹配', () => {
  const flag: FeatureFlag = {
    id: 'region_test',
    name: '地区测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'region',
        name: '地区规则',
        regions: ['cn-beijing'],
        operator: 'in'
      }
    ]
  };
  
  const context: EvaluationContext = { userId: 'user_001' };
  const result = engine.evaluate(flag, context);
  
  runner.assertFalse(result.enabled, '缺少region时应该返回不匹配');
  
  if (result.matchDetails.length > 0) {
    runner.assertTrue(result.matchDetails[0].error !== undefined, '应该返回错误信息');
    console.log(`\n  错误信息: ${result.matchDetails[0].error}`);
  }
});

runner.register('时间窗口规则 - 在时间窗口内应该命中', () => {
  const flag: FeatureFlag = {
    id: 'time_window_test',
    name: '时间窗口测试',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'time_window',
        name: '2024年6月活动',
        startTime: '2024-06-01T00:00:00Z',
        endTime: '2024-06-30T23:59:59Z'
      }
    ]
  };
  
  const testCases = [
    { time: '2024-06-01T00:00:00Z', expected: true, description: '活动开始时间' },
    { time: '2024-06-15T12:00:00Z', expected: true, description: '活动中间' },
    { time: '2024-06-30T23:59:59Z', expected: true, description: '活动结束时间' },
    { time: '2024-05-31T23:59:59Z', expected: false, description: '活动开始前1秒' },
    { time: '2024-07-01T00:00:00Z', expected: false, description: '活动结束后1秒' }
  ];
  
  console.log('\n  时间窗口规则测试:');
  
  for (const tc of testCases) {
    const context: EvaluationContext = { 
      userId: 'user_001',
      currentTime: new Date(tc.time)
    };
    const result = engine.evaluate(flag, context);
    
    console.log(`    时间 ${tc.time}: 预期 ${tc.expected}, 实际 ${result.enabled} - ${tc.description}`);
    runner.assertEqual(result.enabled, tc.expected, tc.description);
  }
});

runner.register('时间窗口规则 - 使用当前时间', () => {
  const now = new Date();
  const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
  const oneHourBefore = new Date(now.getTime() - 60 * 60 * 1000);
  
  const flagInWindow: FeatureFlag = {
    id: 'time_window_test',
    name: '当前时间在窗口内',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'time_window',
        name: '包含当前时间的窗口',
        startTime: oneHourBefore.toISOString(),
        endTime: oneHourLater.toISOString()
      }
    ]
  };
  
  const flagOutsideWindow: FeatureFlag = {
    id: 'time_window_test',
    name: '当前时间不在窗口内',
    enabled: true,
    defaultEnabled: false,
    rules: [
      {
        type: 'time_window',
        name: '不包含当前时间的窗口',
        startTime: new Date(oneHourAfter.getTime() + 60 * 60 * 1000).toISOString(),
        endTime: new Date(oneHourAfter.getTime() + 2 * 60 * 60 * 1000).toISOString()
      }
    ]
  };
  
  console.log('\n  时间窗口规则 (使用当前时间) 测试:');
  
  const context: EvaluationContext = { userId: 'user_001' };
  
  const result1 = engine.evaluate(flagInWindow, context);
  console.log(`    窗口包含当前时间: 预期 true, 实际 ${result1.enabled}`);
  runner.assertTrue(result1.enabled, '当前时间应该在窗口内');
  
  const result2 = engine.evaluate(flagOutsideWindow, context);
  console.log(`    窗口不包含当前时间: 预期 false, 实际 ${result2.enabled}`);
  runner.assertFalse(result2.enabled, '当前时间不应该在窗口内');
});

runner.register('功能标志引擎 - 整体开关禁用时不应该开启', () => {
  const flag: FeatureFlag = {
    id: 'disabled_flag',
    name: '已禁用的功能',
    enabled: false,
    defaultEnabled: true,
    rules: [
      {
        type: 'user_id_whitelist',
        name: '白名单',
        userIds: ['user_001']
      }
    ]
  };
  
  const context: EvaluationContext = { userId: 'user_001' };
  const result = engine.evaluate(flag, context);
  
  runner.assertFalse(result.enabled, '整体开关禁用时不应该开启');
  runner.assertEqual(result.matchedRules.length, 0, '不应该有任何命中的规则');
  console.log(`\n  整体开关禁用: 功能返回 ${result.enabled}`);
});

runner.register('功能标志引擎 - 没有规则时使用默认值', () => {
  const flagDefaultTrue: FeatureFlag = {
    id: 'no_rules_flag_1',
    name: '无规则默认开启',
    enabled: true,
    defaultEnabled: true,
    rules: []
  };
  
  const flagDefaultFalse: FeatureFlag = {
    id: 'no_rules_flag_2',
    name: '无规则默认关闭',
    enabled: true,
    defaultEnabled: false,
    rules: []
  };
  
  const context: EvaluationContext = { userId: 'user_001' };
  
  console.log('\n  无规则时使用默认值测试:');
  
  const result1 = engine.evaluate(flagDefaultTrue, context);
  console.log(`    defaultEnabled=true: 返回 ${result1.enabled}`);
  runner.assertTrue(result1.enabled, '无规则时应该使用defaultEnabled=true');
  
  const result2 = engine.evaluate(flagDefaultFalse, context);
  console.log(`    defaultEnabled=false: 返回 ${result2.enabled}`);
  runner.assertFalse(result2.enabled, '无规则时应该使用defaultEnabled=false');
});

console.log('\n' + '='.repeat(80));
console.log('基础规则测试套件');
console.log('='.repeat(80));
console.log('\n测试目标:');
console.log('1. 用户ID白名单规则');
console.log('2. 地区规则 (in / not_in)');
console.log('3. 时间窗口规则');
console.log('4. 功能标志引擎整体行为');

runner.run();

export { runner };
