import { IRuleRegistry, IRuleEvaluator } from '../core/interfaces';

export class RuleRegistry implements IRuleRegistry {
  private evaluators: Map<string, IRuleEvaluator> = new Map();
  
  getEvaluator(type: string): IRuleEvaluator | undefined {
    return this.evaluators.get(type);
  }
  
  register(type: string, evaluator: IRuleEvaluator): void {
    this.evaluators.set(type, evaluator);
  }
  
  hasEvaluator(type: string): boolean {
    return this.evaluators.has(type);
  }
}
