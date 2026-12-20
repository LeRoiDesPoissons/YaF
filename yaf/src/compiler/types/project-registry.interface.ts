export interface ProjectRegistry {
  selectorToComponent: Map<string, string>; // 'app-todo-item' -> 'TodoItemComponent'
  declaredComponents: Set<string>;          // Set of component class names declared in any @Module
}
