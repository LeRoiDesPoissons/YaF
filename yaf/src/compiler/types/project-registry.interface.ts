export interface ProjectRegistry {
  selectorToComponent: Map<string, string>; 
  declaredComponents: Set<string>;          
}
