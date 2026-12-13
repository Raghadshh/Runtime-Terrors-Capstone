export type ChildRouteParams = Record<string, unknown> | undefined;

// Only execution screens for this child are available while the parent side is locked.
export function childRouteAllowed(name: string, params: ChildRouteParams, childId: string,
  tasks: { id: string; childId: string | null }[], routines: { id: string; childId: string | null }[]) {
  if (name === 'child') return params?.id === childId;
  if (params?.childView !== '1') return false;
  if (name === 'progress/rewards/index') return true;
  if (['tasks/[id]', 'tasks/just-start/[id]', 'tasks/complete'].includes(name)) {
    const id = name === 'tasks/complete' ? params.id || params.taskId : params.id;
    return tasks.some(task => task.id === id && task.childId === childId);
  }
  if (['routines/[id]', 'routines/active/[id]'].includes(name)) {
    return routines.some(routine => routine.id === params.id && routine.childId === childId);
  }
  return false;
}
