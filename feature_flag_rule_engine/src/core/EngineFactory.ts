import { RuleRegistry } from './RuleRegistry';
import { FeatureFlagEngine } from './FeatureFlagEngine';
import { UserIdWhitelistEvaluator } from '../rules/UserIdWhitelistEvaluator';
import { RegionEvaluator } from '../rules/RegionEvaluator';
import { ClientVersionEvaluator } from '../rules/ClientVersionEvaluator';
import { PercentageEvaluator } from '../rules/PercentageEvaluator';
import { TimeWindowEvaluator } from '../rules/TimeWindowEvaluator';
import { AndEvaluator } from '../rules/AndEvaluator';
import { OrEvaluator } from '../rules/OrEvaluator';
import { IRuleRegistry, IFeatureFlagEngine } from '../core/interfaces';

export class EngineFactory {
  static create(): IFeatureFlagEngine {
    const registry = new RuleRegistry();
    
    registry.register('user_id_whitelist', new UserIdWhitelistEvaluator());
    registry.register('region', new RegionEvaluator());
    registry.register('client_version', new ClientVersionEvaluator());
    registry.register('percentage', new PercentageEvaluator());
    registry.register('time_window', new TimeWindowEvaluator());
    
    registry.register('and', new AndEvaluator(registry));
    registry.register('or', new OrEvaluator(registry));
    
    return new FeatureFlagEngine(registry);
  }
  
  static createWithRegistry(registry: IRuleRegistry): IFeatureFlagEngine {
    return new FeatureFlagEngine(registry);
  }
}
