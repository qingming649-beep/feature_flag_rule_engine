import { 
  EngineFactory, 
  FeatureFlag, 
  EvaluationContext,
  FeatureFlagEvaluation
} from '../src';

const engine = EngineFactory.create();

const featureFlag: FeatureFlag = {
  id: 'new_dashboard_v2',
  name: '新版仪表盘',
  description: '控制是否启用新版仪表盘功能',
  enabled: true,
  defaultEnabled: false,
  rules: [
    {
      type: 'or',
      name: '启用条件组合',
      rules: [
        {
          type: 'and',
          name: '内部测试人员',
          rules: [
            {
              type: 'user_id_whitelist',
              name: '内部用户白名单',
              userIds: ['user_1001', 'user_1002', 'user_1003']
            },
            {
              type: 'region',
              name: '仅限北京地区',
              regions: ['cn-beijing'],
              operator: 'in'
            }
          ]
        },
        {
          type: 'and',
          name: '特定版本灰度用户',
          rules: [
            {
              type: 'client_version',
              name: '版本大于等于2.0.0',
              operator: 'gte',
              version: '2.0.0'
            },
            {
              type: 'percentage',
              name: '10%用户灰度',
              percentage: 10,
              salt: 'dashboard_v2_2024'
            }
          ]
        },
        {
          type: 'and',
          name: '双十一活动期间全量开放',
          rules: [
            {
              type: 'time_window',
              name: '2024双十一时间窗口',
              startTime: '2024-11-01T00:00:00Z',
              endTime: '2024-11-11T23:59:59Z',
              timeZone: 'UTC'
            }
          ]
        }
      ]
    }
  ]
};

function printEvaluationResult(evaluation: FeatureFlagEvaluation, context: EvaluationContext, scenario: string): void {
  console.log('\n' + '='.repeat(60));
  console.log(`场景: ${scenario}`);
  console.log(`上下文: ${JSON.stringify(context, null, 2)}`);
  console.log('-'.repeat(60));
  console.log(`功能是否开启: ${evaluation.enabled ? '✅ 是' : '❌ 否'}`);
  console.log(`命中的规则数量: ${evaluation.matchedRules.length}`);
  
  if (evaluation.matchedRules.length > 0) {
    console.log('\n命中的规则详情:');
    evaluation.matchedRules.forEach((rule, index) => {
      console.log(`  ${index + 1}. ${rule.name || rule.type} (类型: ${rule.type})`);
    });
  }
  
  console.log('\n详细匹配结果:');
  printMatchDetails(evaluation.matchDetails, '  ');
}

function printMatchDetails(results: any[], indent: string): void {
  results.forEach((result, index) => {
    const ruleName = result.rule.name || result.rule.type;
    const status = result.matched ? '✅ 匹配' : '❌ 不匹配';
    console.log(`${indent}${index + 1}. ${ruleName}: ${status}`);
    
    if (result.error) {
      console.log(`${indent}   错误: ${result.error}`);
    }
    
    if (result.children && result.children.length > 0) {
      printMatchDetails(result.children, indent + '  ');
    }
  });
}

console.log('功能开关规则引擎 - 示例演示');
console.log('='.repeat(60));

const scenario1Context: EvaluationContext = {
  userId: 'user_1001',
  region: 'cn-beijing',
  clientVersion: '1.9.0',
  currentTime: new Date('2024-06-15T10:00:00Z')
};

const scenario1Result = engine.evaluate(featureFlag, scenario1Context);
printEvaluationResult(scenario1Result, scenario1Context, '内部测试人员在北京地区');

const scenario2Context: EvaluationContext = {
  userId: 'user_2001',
  region: 'cn-shanghai',
  clientVersion: '2.1.0',
  currentTime: new Date('2024-06-15T10:00:00Z')
};

const scenario2Result = engine.evaluate(featureFlag, scenario2Context);
printEvaluationResult(scenario2Result, scenario2Context, '普通用户使用2.1.0版本（不在10%灰度中）');

const scenario3Context: EvaluationContext = {
  userId: 'user_2002',
  region: 'cn-guangzhou',
  clientVersion: '2.0.5',
  currentTime: new Date('2024-06-15T10:00:00Z')
};

const scenario3Result = engine.evaluate(featureFlag, scenario3Context);
printEvaluationResult(scenario3Result, scenario3Context, '普通用户使用2.0.5版本（可能在10%灰度中）');

const scenario4Context: EvaluationContext = {
  userId: 'user_3001',
  region: 'cn-chengdu',
  clientVersion: '1.8.0',
  currentTime: new Date('2024-11-05T12:00:00Z')
};

const scenario4Result = engine.evaluate(featureFlag, scenario4Context);
printEvaluationResult(scenario4Result, scenario4Context, '任意用户在双十一活动期间');

const scenario5Context: EvaluationContext = {
  userId: 'user_9999',
  region: 'cn-shenzhen',
  clientVersion: '1.0.0',
  currentTime: new Date('2024-06-15T10:00:00Z')
};

const scenario5Result = engine.evaluate(featureFlag, scenario5Context);
printEvaluationResult(scenario5Result, scenario5Context, '普通用户，不满足任何条件');

console.log('\n' + '='.repeat(60));
console.log('示例演示完成');
console.log('='.repeat(60));
