import { TestRunner } from './TestRunner';
import { runner as percentageRunner } from './PercentageRule.test';
import { runner as versionRunner } from './ClientVersionRule.test';
import { runner as logicRunner } from './LogicalRules.test';
import { runner as basicRunner } from './BasicRules.test';

console.log('\n' + '='.repeat(80));
console.log('功能开关规则引擎 - 完整测试套件');
console.log('='.repeat(80));

console.log('\n' + '─'.repeat(80));
console.log('1. 基础规则测试');
console.log('─'.repeat(80));

const basicResult = basicRunner.run();

console.log('\n' + '─'.repeat(80));
console.log('2. 百分比规则测试');
console.log('─'.repeat(80));

const percentageResult = percentageRunner.run();

console.log('\n' + '─'.repeat(80));
console.log('3. 客户端版本比较测试');
console.log('─'.repeat(80));

const versionResult = versionRunner.run();

console.log('\n' + '─'.repeat(80));
console.log('4. AND/OR嵌套规则测试');
console.log('─'.repeat(80));

const logicResult = logicRunner.run();

console.log('\n' + '='.repeat(80));
console.log('测试汇总');
console.log('='.repeat(80));

const totalPassed = 
  basicResult.passed + 
  percentageResult.passed + 
  versionResult.passed + 
  logicResult.passed;

const totalFailed = 
  basicResult.failed + 
  percentageResult.failed + 
  versionResult.failed + 
  logicResult.failed;

console.log(`\n基础规则测试: ${basicResult.passed} 通过, ${basicResult.failed} 失败`);
console.log(`百分比规则测试: ${percentageResult.passed} 通过, ${percentageResult.failed} 失败`);
console.log(`版本比较测试: ${versionResult.passed} 通过, ${versionResult.failed} 失败`);
console.log(`嵌套规则测试: ${logicResult.passed} 通过, ${logicResult.failed} 失败`);

console.log('\n' + '─'.repeat(80));
console.log(`总计: ${totalPassed} 通过, ${totalFailed} 失败`);
console.log('─'.repeat(80));

if (totalFailed === 0) {
  console.log('\n✅ 所有测试通过!');
  process.exit(0);
} else {
  console.log('\n❌ 有测试失败!');
  process.exit(1);
}
