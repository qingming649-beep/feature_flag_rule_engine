import { 
  AndRule, 
  EvaluationContext, 
  RuleMatchResult,
  Rule
} from '../types';
import { IRuleEvaluator, IRuleRegistry } from '../core/interfaces';

export class AndEvaluator implements IRuleEvaluator {
  private ruleRegistry: IRuleRegistry;
  
  constructor(ruleRegistry: IRuleRegistry) {
    this.ruleRegistry = ruleRegistry;
  }
  
  evaluate(rule: AndRule, context: EvaluationContext): RuleMatchResult {
    const childResults: RuleMatchResult[] = [];
    let allMatched = true;
    
    for (const childRule of rule.rules) {
      const evaluator = this.ruleRegistry.getEvaluator(childRule.type);
      
      if (!evaluator) {
        childResults.push({
          rule: childRule,
          matched: false,
          error: `No evaluator found for rule type: ${childRule.type}`
        });
        allMatched = false;
        continue;
      }
      
      const result = evaluator.evaluate(childRule, context);
      childResults.push(result);
      
      if (!result.matched) {
        allMatched = false;
      }
    }
    
    return {
      rule,
      matched: allMatched,
      children: childResults
    };
  }
}
