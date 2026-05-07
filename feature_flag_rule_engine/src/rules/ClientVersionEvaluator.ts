import { 
  ClientVersionRule, 
  SemanticVersion,
  EvaluationContext, 
  RuleMatchResult 
} from '../types';
import { IRuleEvaluator } from '../core/interfaces';

export class ClientVersionEvaluator implements IRuleEvaluator {
  evaluate(rule: ClientVersionRule, context: EvaluationContext): RuleMatchResult {
    const { clientVersion } = context;
    
    if (!clientVersion) {
      return {
        rule,
        matched: false,
        error: 'ClientVersion not provided in context'
      };
    }
    
    try {
      const matched = this.compareVersions(clientVersion, rule.version, rule.operator);
      
      return {
        rule,
        matched
      };
    } catch (error) {
      return {
        rule,
        matched: false,
        error: error instanceof Error ? error.message : 'Invalid version comparison'
      };
    }
  }
  
  private compareVersions(v1: SemanticVersion, v2: SemanticVersion, operator: string): boolean {
    const parts1 = this.parseVersion(v1);
    const parts2 = this.parseVersion(v2);
    
    const maxLength = Math.max(parts1.length, parts2.length);
    
    for (let i = 0; i < maxLength; i++) {
      const p1 = parts1[i] || 0;
      const p2 = parts2[i] || 0;
      
      if (p1 > p2) {
        return operator === 'gt' || operator === 'gte' || operator === 'neq';
      } else if (p1 < p2) {
        return operator === 'lt' || operator === 'lte' || operator === 'neq';
      }
    }
    
    return operator === 'eq' || operator === 'gte' || operator === 'lte';
  }
  
  private parseVersion(version: SemanticVersion): number[] {
    const match = version.match(/^(\d+)\.(\d+)\.(\d+)/);
    if (!match) {
      throw new Error(`Invalid version format: ${version}`);
    }
    return [parseInt(match[1], 10), parseInt(match[2], 10), parseInt(match[3], 10)];
  }
}
