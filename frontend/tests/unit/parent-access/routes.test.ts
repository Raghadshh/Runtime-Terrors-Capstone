import { childRouteAllowed } from '../../../src/features/parent-access/childAccessRules';
const tasks = [{ id: 't1', childId: 'c1' }, { id: 't2', childId: 'c2' }, { id: 'own', childId: null }];
const routines = [{ id: 'r1', childId: 'c1' }, { id: 'r2', childId: 'c2' }];
test.each([
  ['child', { id: 'c1' }],
  ['tasks/[id]', { id: 't1', childView: '1' }],
  ['tasks/just-start/[id]', { id: 't1', childView: '1' }],
  ['tasks/complete', { taskId: 't1', childView: '1' }],
  ['routines/[id]', { id: 'r1', childView: '1' }],
  ['routines/active/[id]', { id: 'r1', childView: '1' }],
  ['progress/rewards/index', { childView: '1' }],
])('allows child execution route %s', (name, params) => {
  expect(childRouteAllowed(name as string, params as Record<string, unknown>, 'c1', tasks, routines)).toBe(true);
});
test.each(['home', 'profile', 'choose-child', 'children', 'themes', 'parent-profile', 'login', 'reset-password',
  'tasks/index', 'tasks/new', 'tasks/edit/[id]', 'tasks/breakdown/[id]', 'tasks/approval-queue', 'tasks/review/[id]',
  'routines/new', 'routines/edit/[id]', 'routines/templates', 'progress', 'progress/rewards/new', 'progress/rewards/[id]'])('blocks parent route %s even if a child flag is supplied', name => {
  expect(childRouteAllowed(name, { childView: '1', id: 't1' }, 'c1', tasks, routines)).toBe(false);
});
test.each([
  ['child', { id: 'c2' }], ['tasks/[id]', { id: 't1' }], ['tasks/[id]', { id: 't1', childView: '0' }],
  ['tasks/[id]', { id: 't2', childView: '1' }], ['tasks/[id]', { id: 'own', childView: '1' }],
  ['tasks/complete', { id: 't2', taskId: 't1', childView: '1' }],
  ['routines/active/[id]', { id: 'r2', childView: '1' }], ['progress/rewards/index', {}],
])('blocks a flag or child ownership bypass for %s', (name, params) => {
  expect(childRouteAllowed(name as string, params as Record<string, unknown>, 'c1', tasks, routines)).toBe(false);
});
