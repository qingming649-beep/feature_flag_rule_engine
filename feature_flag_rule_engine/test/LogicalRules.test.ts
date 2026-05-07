import { TestRunner } from './TestRunner';
import { EngineFactory, FeatureFlag, EvaluationContext, Rule, RuleMatchResult } from '../src';

const runner = new TestRunner();
const engine = EngineFactory.create();

const complexFlag: FeatureFlag = {
  id: 'complex_nested_rule_test',
  name: '复杂嵌套规则测试',
  description: '测试复杂的 AND/OR 嵌套规则',
  enabled: true,
  defaultEnabled: false,
  rules: [
    {
      type: 'or',
      name: '顶级OR规则 - 满足任一条件即可开启',
      rules: [
        {
          type: 'and',
          name: '条件A: 内部测试人员 (白名单 + 北京地区)',
          rules: [
            {
              type: 'user_id_whitelist',
              name: 'A1: 用户ID在内部白名单',
              userIds: ['internal_001', 'internal_002', 'internal_003']
            },
            {
              type: 'region',
              name: 'A2: 地区是北京',
              regions: ['cn-beijing'],
              operator: 'in'
            }
          ]
        },
        {
          type: 'and',
          name: '条件B: VIP灰度用户 (版本>=2.0 + 20%灰度)',
          rules: [
            {
              type: 'client_version',
              name: 'B1: 客户端版本 >= 2.0.0',
              operator: 'gte',
              version: '2.0.0'
            },
            {
              type: 'percentage',
              name: 'B2: 在20%灰度范围内',
              percentage: 20,
              salt: 'vip_gray_2024'
            }
          ]
        },
        {
          type: 'and',
          name: '条件C: 活动期间全量开放 (时间窗口)',
          rules: [
            {
              type: 'time_window',
              name: 'C1: 在活动时间窗口内',
              startTime: '2024-06-01T00:00:00Z',
              endTime: '2024-06-30T23:59:59Z'
            }
          ]
        }
      ]
    }
  ]
};

function printMatchDetails(results: RuleMatchResult[], indent: string = ''): void {
  for (const result of results) {
    const ruleName = result.rule.name || result.rule.type;
    const status = result.matched ? '✅ 匹配' : '❌ 不匹配';
    console.log(`${indent}${status}: ${ruleName}`);
    
    if (result.error) {
      console.log(`${indent}   错误: ${result.error}`);
    }
    
    if (result.children && result.children.length > 0) {
      printMatchDetails(result.children, indent + '  ');
    }
  }
}

function flattenMatchResults(results: RuleMatchResult[]): RuleMatchResult[] {
  const flattened: RuleMatchResult[] = [];
  
  function flatten(result: RuleMatchResult): void {
    flattened.push(result);
    if (result.children) {
      result.children.forEach(flatten);
    }
  }
  
  results.forEach(flatten);
  return flattened;
}

runner.register('嵌套规则 - 场景1: 内部测试人员在北京地区 (条件A命中)', () => {
  console.log('\n  场景: 内部测试人员在北京地区');
  console.log('  预期: 条件A命中，功能开启');
  
  const context: EvaluationContext = {
    userId: 'internal_001',
    region: 'cn-beijing',
    clientVersion: '1.0.0',
    currentTime: new Date('2024-01-01T00:00:00Z')
  };
  
  const result = engine.evaluate(complexFlag, context);
  
  console.log('\n  详细匹配结果:');
  printMatchDetails(result.matchDetails, '  ');
  
  console.log('\n  验证点:');
  
  runner.assertTrue(result.enabled, '功能应该开启');
  runner.assertEqual(result.matchedRules.length, 1, '应该命中1条顶层规则');
  
  const allResults = flattenMatchResults(result.matchDetails);
  
  const ruleA = allResults.find(r => r.rule.name === '条件A: 内部测试人员 (白名单 + 北京地区)');
  runner.assertTrue(ruleA?.matched, '条件A应该匹配');
  
  const ruleA1 = allResults.find(r => r.rule.name === 'A1: 用户ID在内部白名单');
  runner.assertTrue(ruleA1?.matched, 'A1应该匹配 (用户internal_001在白名单中)');
  
  const ruleA2 = allResults.find(r => r.rule.name === 'A2: 地区是北京');
  runner.assertTrue(ruleA2?.matched, 'A2应该匹配 (地区是cn-beijing)');
  
  const ruleB = allResults.find(r => r.rule.name === '条件B: VIP灰度用户 (版本>=2.0 + 20%灰度)');
  runner.assertFalse(ruleB?.matched, '条件B不应该匹配 (版本是1.0.0 < 2.0.0)');
  
  const ruleC = allResults.find(r => r.rule.name === '条件C: 活动期间全量开放 (时间窗口)');
  runner.assertFalse(ruleC?.matched, '条件C不应该匹配 (时间不在活动期)');
  
  console.log('\n  匹配详情摘要:');
  console.log('    ✅ 条件A匹配: internal_001 在白名单中，且地区是北京');
  console.log('    ❌ 条件B不匹配: 客户端版本 1.0.0 < 2.0.0');
  console.log('    ❌ 条件C不匹配: 当前时间 2024-01-01 不在 2024-06-01 ~ 2024-06-30 范围内');
});

runner.register('嵌套规则 - 场景2: 普通用户使用2.0版本在灰度中 (条件B命中)', () => {
  console.log('\n  场景: 普通用户使用2.0版本在灰度中');
  console.log('  预期: 条件B命中，功能开启');
  
  const grayUserId = 'gray_user_001';
  
  const context: EvaluationContext = {
    userId: grayUserId,
    region: 'cn-shanghai',
    clientVersion: '2.1.0',
    currentTime: new Date('2024-01-01T00:00:00Z')
  };
  
  const result = engine.evaluate(complexFlag, context);
  
  console.log('\n  详细匹配结果:');
  printMatchDetails(result.matchDetails, '  ');
  
  console.log('\n  验证点:');
  
  const allResults = flattenMatchResults(result.matchDetails);
  const ruleB1 = allResults.find(r => r.rule.name === 'B1: 客户端版本 >= 2.0.0');
  const ruleB2 = allResults.find(r => r.rule.name === 'B2: 在20%灰度范围内');
  
  console.log(`    用户 ${grayUserId}:`);
  console.log(`      B1 (版本>=2.0.0): ${ruleB1?.matched ? '✅' : '❌'}`);
  console.log(`      B2 (20%灰度): ${ruleB2?.matched ? '✅' : '❌'}`);
  
  if (ruleB1?.matched && ruleB2?.matched) {
    runner.assertTrue(result.enabled, '功能应该开启');
    console.log('    ✅ 条件B匹配: 版本 2.1.0 >= 2.0.0，且用户在20%灰度范围内');
  } else {
    runner.assertFalse(result.enabled, '功能不应该开启 (用户不在灰度范围内)');
    console.log('    ❌ 条件B不匹配: 用户不在20%灰度范围内');
  }
});

runner.register('嵌套规则 - 场景3: 任意用户在活动期间 (条件C命中)', () => {
  console.log('\n  场景: 任意用户在活动期间');
  console.log('  预期: 条件C命中，功能开启');
  
  const context: EvaluationContext = {
    userId: 'random_user_999',
    region: 'cn-chengdu',
    clientVersion: '1.0.0',
    currentTime: new Date('2024-06-15T12:00:00Z')
  };
  
  const result = engine.evaluate(complexFlag, context);
  
  console.log('\n  详细匹配结果:');
  printMatchDetails(result.matchDetails, '  ');
  
  console.log('\n  验证点:');
  
  runner.assertTrue(result.enabled, '功能应该开启');
  
  const allResults = flattenMatchResults(result.matchDetails);
  const ruleC = allResults.find(r => r.rule.name === '条件C: 活动期间全量开放 (时间窗口)');
  runner.assertTrue(ruleC?.matched, '条件C应该匹配');
  
  const ruleA = allResults.find(r => r.rule.name === '条件A: 内部测试人员 (白名单 + 北京地区)');
  runner.assertFalse(ruleA?.matched, '条件A不应该匹配');
  
  console.log('\n  匹配详情摘要:');
  console.log('    ❌ 条件A不匹配: 用户 random_user_999 不在白名单中');
  console.log('    ❌ 条件B不匹配: 客户端版本 1.0.0 < 2.0.0');
  console.log('    ✅ 条件C匹配: 当前时间 2024-06-15 在活动时间窗口内');
});

runner.register('嵌套规则 - 场景4: 不满足任何条件', () => {
  console.log('\n  场景: 不满足任何条件');
  console.log('  预期: 所有条件都不匹配，功能不开启');
  
  const context: EvaluationContext = {
    userId: 'external_user_001',
    region: 'cn-shenzhen',
    clientVersion: '1.5.0',
    currentTime: new Date('2024-01-01T00:00:00Z')
  };
  
  const result = engine.evaluate(complexFlag, context);
  
  console.log('\n  详细匹配结果:');
  printMatchDetails(result.matchDetails, '  ');
  
  console.log('\n  验证点:');
  
  runner.assertFalse(result.enabled, '功能不应该开启');
  runner.assertEqual(result.matchedRules.length, 0, '不应该命中任何规则');
  
  const allResults = flattenMatchResults(result.matchDetails);
  
  const topOr = allResults.find(r => r.rule.name === '顶级OR规则 - 满足任一条件即可开启');
  runner.assertFalse(topOr?.matched, '顶级OR规则不应该匹配');
  
  console.log('\n  匹配详情摘要:');
  console.log('    ❌ 条件A不匹配: 用户 external_user_001 不在白名单中');
  console.log('    ❌ 条件B不匹配: 客户端版本 1.5.0 < 2.0.0');
  console.log('    ❌ 条件C不匹配: 当前时间不在活动期');
  console.log('    ❌ 顶级OR规则不匹配: 没有任何子规则匹配');
});

runner.register('嵌套规则 - 场景5: 同时满足多个条件 (A和C都命中)', () => {
  console.log('\n  场景: 同时满足多个条件 (内部测试人员 + 活动期间)');
  console.log('  预期: 条件A和条件C都命中，功能开启');
  
  const context: EvaluationContext = {
    userId: 'internal_002',
    region: 'cn-beijing',
    clientVersion: '1.0.0',
    currentTime: new Date('2024-06-15T12:00:00Z')
  };
  
  const result = engine.evaluate(complexFlag, context);
  
  console.log('\n  详细匹配结果:');
  printMatchDetails(result.matchDetails, '  ');
  
  console.log('\n  验证点:');
  
  runner.assertTrue(result.enabled, '功能应该开启');
  
  const allResults = flattenMatchResults(result.matchDetails);
  
  const ruleA = allResults.find(r => r.rule.name === '条件A: 内部测试人员 (白名单 + 北京地区)');
  runner.assertTrue(ruleA?.matched, '条件A应该匹配');
  
  const ruleC = allResults.find(r => r.rule.name === '条件C: 活动期间全量开放 (时间窗口)');
  runner.assertTrue(ruleC?.matched, '条件C应该匹配');
  
  console.log('\n  匹配详情摘要:');
  console.log('    ✅ 条件A匹配: internal_002 在白名单中，且地区是北京');
  console.log('    ❌ 条件B不匹配: 客户端版本 1.0.0 < 2.0.0');
  console.log('    ✅ 条件C匹配: 当前时间在活动期内');
  console.log('    注意: OR规则只要有一个匹配就返回匹配，这里A和C都匹配');
});

console.log('\n' + '='.repeat(80));
console.log('AND/OR嵌套规则测试套件');
console.log('='.repeat(80));
console.log('\n测试目标:');
console.log('1. 测试复杂的嵌套规则结构');
console.log('2. 验证 matchDetails 能够详细展示每一步的匹配情况');
console.log('3. 验证 AND/OR 逻辑组合正确性');
console.log('\n规则结构:');
console.log('  顶级OR (满足任一即可)');
console.log('    ├── 条件A (AND): 白名单用户 + 北京地区');
console.log('    ├── 条件B (AND): 版本>=2.0.0 + 20%灰度');
console.log('    └── 条件C (AND): 活动时间窗口内');

runner.run();

export { runner };
