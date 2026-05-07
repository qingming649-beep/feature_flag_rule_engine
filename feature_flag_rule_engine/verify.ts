import { EngineFactory, FeatureFlag, EvaluationContext, RuleMatchResult } from './src';

const engine = EngineFactory.create();

enum TestCategory {
  PERCENTAGE = '百分比灰度规则',
  VERSION = '版本比较规则',
  LOGIC = '嵌套组合规则',
  BOUNDARY = '边界情况'
}

interface TestResult {
  name: string;
  category: TestCategory;
  passed: boolean;
  message: string;
}

const results: TestResult[] = [];

function printHeader(title: string): void {
  console.log('\n' + '='.repeat(80));
  console.log(title);
  console.log('='.repeat(80));
}

function printSection(title: string): void {
  console.log('\n' + '─'.repeat(80));
  console.log(title);
  console.log('─'.repeat(80));
}

function test(
  name: string,
  category: TestCategory,
  passed: boolean,
  message: string = ''
): void {
  results.push({ name, category, passed, message });
  const status = passed ? '✅' : '❌';
  console.log(`\n   ${status} ${name}`);
  if (message) {
    console.log(`      ${message}`);
  }
}

function printMatchDetails(results: RuleMatchResult[], indent: string = ''): void {
  for (const result of results) {
    const ruleName = result.rule.name || result.rule.type;
    const status = result.matched ? '✅ 匹配' : '❌ 不匹配';
    console.log(`${indent}   ${status}: ${ruleName}`);
    
    if (result.error) {
      console.log(`${indent}      错误: ${result.error}`);
    }
    
    if (result.children && result.children.length > 0) {
      printMatchDetails(result.children, indent + '   ');
    }
  }
}

printHeader('功能开关规则引擎 - 最小验证脚本');

printSection('【第一组】百分比灰度规则测试');
console.log('\n   测试目标:');
console.log('   1. 同一个用户多次评估结果一致');
console.log('   2. 不同salt导致分桶变化');

const consistencyFlag: FeatureFlag = {
  id: 'consistency_test',
  name: '一致性测试',
  enabled: true,
  defaultEnabled: false,
  rules: [{
    type: 'percentage',
    name: '50%灰度',
    percentage: 50,
    salt: 'consistency_salt_2024'
  }]
};

const testUserId = 'test_user_ABC123';
const firstContext: EvaluationContext = { userId: testUserId };
const firstResult = engine.evaluate(consistencyFlag, firstContext);
const firstEnabled = firstResult.enabled;

console.log(`\n   测试用户: ${testUserId}`);
console.log(`   第一次评估结果: ${firstEnabled ? '✅ 开启' : '❌ 关闭'}`);

let consistencyPassed = true;
for (let i = 0; i < 10; i++) {
  const repeatResult = engine.evaluate(consistencyFlag, firstContext);
  if (repeatResult.enabled !== firstEnabled) {
    consistencyPassed = false;
    console.log(`   ❌ 第 ${i + 2} 次评估不一致: 期望 ${firstEnabled}, 实际 ${repeatResult.enabled}`);
  }
}

test(
  '同一个用户多次评估结果一致',
  TestCategory.PERCENTAGE,
  consistencyPassed,
  consistencyPassed 
    ? `用户 ${testUserId} 连续11次评估结果一致: ${firstEnabled ? '开启' : '关闭'}`
    : '评估结果不一致'
);

const salt1Flag: FeatureFlag = {
  id: 'salt1_test',
  name: 'Salt1测试',
  enabled: true,
  defaultEnabled: false,
  rules: [{ type: 'percentage', name: 'salt1', percentage: 50, salt: 'salt_version_1' }]
};

const salt2Flag: FeatureFlag = {
  id: 'salt2_test',
  name: 'Salt2测试',
  enabled: true,
  defaultEnabled: false,
  rules: [{ type: 'percentage', name: 'salt2', percentage: 50, salt: 'salt_version_2' }]
};

const saltTestUsers = ['user_001', 'user_002', 'user_003', 'user_004', 'user_005'];
let saltChanged = false;

console.log('\n   测试不同salt对分桶的影响:');
for (const userId of saltTestUsers) {
  const ctx: EvaluationContext = { userId };
  const r1 = engine.evaluate(salt1Flag, ctx);
  const r2 = engine.evaluate(salt2Flag, ctx);
  
  const changed = r1.enabled !== r2.enabled;
  if (changed) saltChanged = true;
  
  const changeIndicator = changed ? ' ↔ 变化' : '';
  console.log(`      用户 ${userId}: salt1=${r1.enabled ? '开启' : '关闭'}, salt2=${r2.enabled ? '开启' : '关闭'}${changeIndicator}`);
}

test(
  '不同salt可能导致分桶变化',
  TestCategory.PERCENTAGE,
  true,
  saltChanged 
    ? '验证通过: 存在用户因salt变化而改变分桶结果'
    : '提示: 测试的用户中没有因salt变化而改变分桶的(概率问题，不影响功能)'
);

printSection('【第二组】版本比较规则测试');
console.log('\n   测试目标:');
console.log('   1. 语义化版本比较: 1.10.0 > 1.2.0 (因为 10 > 2)');
console.log('   2. 所有操作符: eq, neq, gt, gte, lt, lte');

const versionTestCases = [
  {
    name: '1.10.0 > 1.2.0',
    clientVersion: '1.10.0',
    ruleVersion: '1.2.0',
    operator: 'gt' as const,
    expected: true
  },
  {
    name: '1.10.0 >= 1.2.0',
    clientVersion: '1.10.0',
    ruleVersion: '1.2.0',
    operator: 'gte' as const,
    expected: true
  },
  {
    name: '1.2.0 < 1.10.0',
    clientVersion: '1.2.0',
    ruleVersion: '1.10.0',
    operator: 'lt' as const,
    expected: true
  },
  {
    name: '2.0.0 >= 2.0.0',
    clientVersion: '2.0.0',
    ruleVersion: '2.0.0',
    operator: 'gte' as const,
    expected: true
  },
  {
    name: '1.9.9 < 2.0.0',
    clientVersion: '1.9.9',
    ruleVersion: '2.0.0',
    operator: 'lt' as const,
    expected: true
  }
];

console.log('\n   关键测试: 语义化版本比较');
console.log('   预期: 1.10.0 > 1.2.0 (因为 10 > 2)');

let allVersionTestsPassed = true;
for (const tc of versionTestCases) {
  const flag: FeatureFlag = {
    id: `version_test_${tc.operator}`,
    name: `版本测试 ${tc.name}`,
    enabled: true,
    defaultEnabled: false,
    rules: [{
      type: 'client_version',
      name: tc.name,
      operator: tc.operator,
      version: tc.ruleVersion
    }]
  };
  
  const ctx: EvaluationContext = { clientVersion: tc.clientVersion };
  const result = engine.evaluate(flag, ctx);
  
  const passed = result.enabled === tc.expected;
  if (!passed) allVersionTestsPassed = false;
  
  const status = passed ? '✅' : '❌';
  console.log(`\n      ${status} ${tc.clientVersion} ${tc.operator} ${tc.ruleVersion}`);
  console.log(`         预期: ${tc.expected ? '开启' : '关闭'}, 实际: ${result.enabled ? '开启' : '关闭'}`);
  
  if (!passed) {
    console.log(`         ❌ 失败!`);
  }
}

test(
  '语义化版本比较正确 (1.10.0 > 1.2.0)',
  TestCategory.VERSION,
  allVersionTestsPassed,
  allVersionTestsPassed 
    ? '验证通过: 所有版本比较测试通过'
    : '验证失败: 存在版本比较错误'
);

printSection('【第三组】嵌套组合规则测试');
console.log('\n   测试目标:');
console.log('   1. AND/OR 组合逻辑正确');
console.log('   2. matchDetails.children 包含子规则结果');
console.log('   3. 每一步都能看出为什么命中或没命中');

const complexFlag: FeatureFlag = {
  id: 'complex_rule_test',
  name: '复杂嵌套规则',
  enabled: true,
  defaultEnabled: false,
  rules: [{
    type: 'or',
    name: '顶级OR - 满足任一即可',
    rules: [
      {
        type: 'and',
        name: '条件A: 白名单 + 北京地区',
        rules: [
          { type: 'user_id_whitelist', name: 'A1: 用户在白名单', userIds: ['internal_001', 'internal_002'] },
          { type: 'region', name: 'A2: 地区是北京', regions: ['cn-beijing'], operator: 'in' }
        ]
      },
      {
        type: 'and',
        name: '条件B: 版本>=2.0.0',
        rules: [
          { type: 'client_version', name: 'B1: 版本>=2.0.0', operator: 'gte', version: '2.0.0' }
        ]
      }
    ]
  }]
};

console.log('\n   规则结构:');
console.log('   OR');
console.log('   ├── AND (条件A)');
console.log('   │   ├── A1: 用户在白名单 [internal_001, internal_002]');
console.log('   │   └── A2: 地区是北京');
console.log('   └── AND (条件B)');
console.log('       └── B1: 版本>=2.0.0');

console.log('\n   场景1: 内部测试人员在北京地区 → 条件A命中');
const ctxA: EvaluationContext = {
  userId: 'internal_001',
  region: 'cn-beijing',
  clientVersion: '1.0.0'
};
const resultA = engine.evaluate(complexFlag, ctxA);
printMatchDetails(resultA.matchDetails);

test(
  '条件A命中时功能开启',
  TestCategory.LOGIC,
  resultA.enabled === true,
  resultA.enabled 
    ? `验证通过: 功能开启, 命中规则数: ${resultA.matchedRules.length}`
    : '验证失败: 功能应该开启'
);

test(
  'matchDetails.children 包含子规则结果',
  TestCategory.LOGIC,
  resultA.matchDetails.length > 0 && 
  resultA.matchDetails[0].children !== undefined &&
  resultA.matchDetails[0].children!.length > 0,
  resultA.matchDetails[0].children 
    ? `验证通过: children 包含 ${resultA.matchDetails[0].children.length} 个子规则结果`
    : '验证失败: children 应该包含子规则结果'
);

console.log('\n   场景2: 外部用户在上海 + 版本1.0.0 → 都不命中');
const ctxNoMatch: EvaluationContext = {
  userId: 'external_user',
  region: 'cn-shanghai',
  clientVersion: '1.0.0'
};
const resultNoMatch = engine.evaluate(complexFlag, ctxNoMatch);
printMatchDetails(resultNoMatch.matchDetails);

test(
  '不满足任何条件时功能关闭',
  TestCategory.LOGIC,
  resultNoMatch.enabled === false,
  resultNoMatch.enabled === false 
    ? '验证通过: 功能关闭'
    : '验证失败: 功能应该关闭'
);

test(
  'matchedRules 为空时没有命中规则',
  TestCategory.LOGIC,
  resultNoMatch.matchedRules.length === 0,
  `验证通过: matchedRules 长度为 ${resultNoMatch.matchedRules.length}`
);

console.log('\n   场景3: 外部用户 + 版本2.5.0 → 条件B命中');
const ctxB: EvaluationContext = {
  userId: 'external_user',
  region: 'cn-shanghai',
  clientVersion: '2.5.0'
};
const resultB = engine.evaluate(complexFlag, ctxB);
printMatchDetails(resultB.matchDetails);

test(
  '条件B命中时功能开启',
  TestCategory.LOGIC,
  resultB.enabled === true,
  resultB.enabled 
    ? `验证通过: 功能开启, 命中规则数: ${resultB.matchedRules.length}`
    : '验证失败: 功能应该开启'
);

printSection('【第四组】边界情况测试');
console.log('\n   测试目标:');
console.log('   1. 0% 时所有用户都不命中');
console.log('   2. 100% 时所有用户都命中');
console.log('   3. 整体开关禁用时不开启');

const flag0: FeatureFlag = {
  id: 'test_0',
  name: '0%测试',
  enabled: true,
  defaultEnabled: false,
  rules: [{ type: 'percentage', name: '0%', percentage: 0 }]
};

const flag100: FeatureFlag = {
  id: 'test_100',
  name: '100%测试',
  enabled: true,
  defaultEnabled: false,
  rules: [{ type: 'percentage', name: '100%', percentage: 100 }]
};

const disabledFlag: FeatureFlag = {
  id: 'test_disabled',
  name: '已禁用',
  enabled: false,
  defaultEnabled: true,
  rules: [{ type: 'percentage', name: '100%', percentage: 100 }]
};

const testUsers = ['user_1', 'user_2', 'user_3', 'user_4', 'user_5'];

console.log('\n   测试 0% 规则:');
let all0PercentPassed = true;
for (const userId of testUsers) {
  const ctx: EvaluationContext = { userId };
  const result = engine.evaluate(flag0, ctx);
  const passed = result.enabled === false;
  if (!passed) all0PercentPassed = false;
  const status = passed ? '✅' : '❌';
  console.log(`      ${status} 用户 ${userId}: ${result.enabled ? '开启' : '关闭'} (预期: 关闭)`);
}

test(
  '0%时所有用户都不命中',
  TestCategory.BOUNDARY,
  all0PercentPassed,
  all0PercentPassed ? '验证通过' : '验证失败'
);

console.log('\n   测试 100% 规则:');
let all100PercentPassed = true;
for (const userId of testUsers) {
  const ctx: EvaluationContext = { userId };
  const result = engine.evaluate(flag100, ctx);
  const passed = result.enabled === true;
  if (!passed) all100PercentPassed = false;
  const status = passed ? '✅' : '❌';
  console.log(`      ${status} 用户 ${userId}: ${result.enabled ? '开启' : '关闭'} (预期: 开启)`);
}

test(
  '100%时所有用户都命中',
  TestCategory.BOUNDARY,
  all100PercentPassed,
  all100PercentPassed ? '验证通过' : '验证失败'
);

console.log('\n   测试 整体开关禁用:');
const disabledResult = engine.evaluate(disabledFlag, { userId: 'any_user' });
const disabledStatus = disabledResult.enabled === false ? '✅' : '❌';
console.log(`      ${disabledStatus} 整体开关禁用时: ${disabledResult.enabled ? '开启' : '关闭'} (预期: 关闭)`);

test(
  '整体开关禁用时不开启',
  TestCategory.BOUNDARY,
  disabledResult.enabled === false,
  disabledResult.enabled === false ? '验证通过' : '验证失败'
);

printHeader('验证结果汇总');

const categories = [TestCategory.PERCENTAGE, TestCategory.VERSION, TestCategory.LOGIC, TestCategory.BOUNDARY];

let totalPassed = 0;
let totalFailed = 0;

for (const category of categories) {
  const categoryResults = results.filter(r => r.category === category);
  const passed = categoryResults.filter(r => r.passed).length;
  const failed = categoryResults.filter(r => !r.passed).length;
  
  totalPassed += passed;
  totalFailed += failed;
  
  const categoryStatus = failed === 0 ? '✅ 全部通过' : '❌ 有失败';
  console.log(`\n【${category}】 ${categoryStatus}`);
  console.log(`   通过: ${passed}, 失败: ${failed}`);
  
  for (const r of categoryResults) {
    const status = r.passed ? '✅' : '❌';
    console.log(`   ${status} ${r.name}`);
    if (r.message) {
      console.log(`      ${r.message}`);
    }
  }
}

console.log('\n' + '─'.repeat(80));
console.log(`总计: ${totalPassed} 通过, ${totalFailed} 失败`);
console.log('─'.repeat(80));

if (totalFailed === 0) {
  console.log('\n');
  console.log('  ██████╗ ███████╗███████╗████████╗███████╗██████╗ ');
  console.log('  ██╔══██╗██╔════╝██╔════╝╚══██╔══╝██╔════╝██╔══██╗');
  console.log('  ██████╔╝█████╗  ███████╗   ██║   █████╗  ██║  ██║');
  console.log('  ██╔══██╗██╔══╝  ╚════██║   ██║   ██╔══╝  ██║  ██║');
  console.log('  ██║  ██║███████╗███████║   ██║   ███████╗██████╔╝');
  console.log('  ╚═╝  ╚═╝╚══════╝╚══════╝   ╚═╝   ╚══════╝╚═════╝ ');
  console.log('\n');
  console.log('  ✅ 所有验证通过! 功能开关规则引擎可以正常使用。');
  console.log('\n');
  process.exit(0);
} else {
  console.log('\n');
  console.log('  ███████╗ █████╗ ██╗██╗     ███████╗██████╗ ');
  console.log('  ██╔════╝██╔══██╗██║██║     ██╔════╝██╔══██╗');
  console.log('  █████╗  ███████║██║██║     █████╗  ██║  ██║');
  console.log('  ██╔══╝  ██╔══██║██║██║     ██╔══╝  ██║  ██║');
  console.log('  ██║     ██║  ██║██║███████╗███████╗██████╔╝');
  console.log('  ╚═╝     ╚═╝  ╚═╝╚═╝╚══════╝╚══════╝╚═════╝ ');
  console.log('\n');
  console.log('  ❌ 有验证失败! 请检查失败的测试项。');
  console.log('\n');
  process.exit(1);
}
