import { describe, expect, it } from 'vitest';
import {
  computeProgress,
  deriveTaskViews,
  generateJourney,
  nextBestAction,
  upcomingDeadlines,
  type Journey,
  type TaskTemplate,
  TASK_CATALOG,
  when,
} from '../src';
import { persona, TODAY } from './fixtures';

const ids = (j: Journey) => j.tasks.map((t) => t.templateId);
const task = (j: Journey, id: string) => j.tasks.find((t) => t.templateId === id);

describe('journey engine – determinism', () => {
  it('produces identical output for identical input', () => {
    const p = persona({ purpose: 'study', citizenship: 'third_country', situation: 'planning' });
    expect(generateJourney(p, TODAY)).toEqual(generateJourney(p, TODAY));
  });

  it('only references dependencies that are part of the journey', () => {
    const j = generateJourney(persona({ purpose: 'work', citizenship: 'eu_eea_ch', situation: 'just_arrived' }), TODAY);
    const included = new Set(ids(j));
    for (const t of j.tasks) for (const dep of t.dependsOn) expect(included.has(dep)).toBe(true);
  });
});

describe('journey engine – scenarios', () => {
  it('1. international non-EU student before arrival gets visa, blocked account and enrolment', () => {
    const j = generateJourney(
      persona({ situation: 'planning', purpose: 'study', citizenship: 'third_country', hasVisa: 'no', hasResidencePermit: 'no' }),
      TODAY,
    );
    expect(ids(j)).toEqual(
      expect.arrayContaining([
        'check_entry_requirements',
        'apply_visa',
        'check_blocked_account',
        'university_admission',
        'complete_enrolment',
        'register_address',
        'apply_residence_permit',
        'student_work_rules',
      ]),
    );
    expect(ids(j)).not.toContain('prepare_work_start');
    expect(task(j, 'apply_visa')?.applicability).toBe('applies');
  });

  it('2. student after moving in: before-arrival-only tasks hidden, registration deadline computed from move-in date', () => {
    const j = generateJourney(
      persona({
        situation: 'just_arrived',
        purpose: 'study',
        citizenship: 'third_country',
        hasVisa: 'yes',
        hasResidencePermit: 'no',
        dates: { actualEntry: '2026-09-20', moveIn: '2026-10-01' },
        progress: { hasHousing: 'yes' },
      }),
      TODAY,
    );
    expect(ids(j)).not.toContain('check_entry_requirements');
    expect(ids(j)).not.toContain('apply_visa');
    const reg = task(j, 'register_address');
    expect(reg?.deadline).toMatchObject({ status: 'computed', kind: 'legal', dueDate: '2026-10-15', anchor: 'moveIn' });
    // housing was answered "yes" → completed; it shows in first days after arrival
    expect(task(j, 'find_housing')).toMatchObject({ initialStatus: 'completed', phase: 'first_days' });
  });

  it('never uses the entry date as a substitute for the move-in date', () => {
    const j = generateJourney(persona({ situation: 'just_arrived', dates: { actualEntry: '2026-11-01' } }), TODAY);
    expect(task(j, 'register_address')?.deadline).toMatchObject({ status: 'missing_anchor', anchor: 'moveIn' });
  });

  it('3. EU worker with contract: no visa/residence tasks, work start prepared', () => {
    const j = generateJourney(
      persona({
        situation: 'just_arrived',
        purpose: 'work',
        citizenship: 'eu_eea_ch',
        progress: { hasAdmissionOrContract: 'yes' },
        dates: { workStart: '2027-01-04' },
      }),
      TODAY,
    );
    expect(ids(j)).not.toEqual(expect.arrayContaining(['apply_residence_permit']));
    expect(ids(j)).not.toContain('apply_residence_permit');
    expect(ids(j)).not.toContain('clarify_residence_status');
    expect(task(j, 'prepare_work_start')?.deadline).toMatchObject({ status: 'computed', dueDate: '2027-01-01' });
    expect(ids(j)).toContain('check_recognition');
  });

  it('4. non-EU skilled worker gets residence permit task with recommended (not legal) deadline', () => {
    const j = generateJourney(
      persona({
        situation: 'just_arrived',
        purpose: 'work',
        citizenship: 'third_country',
        hasVisa: 'yes',
        hasResidencePermit: 'no',
        dates: { permitExpiry: '2027-03-01' },
      }),
      TODAY,
    );
    expect(task(j, 'apply_residence_permit')?.deadline).toMatchObject({ status: 'computed', kind: 'recommended', dueDate: '2027-01-04' });
    expect(ids(j)).toContain('learn_long_term_options');
  });

  it('5. family with school-age child gets school, daycare and child benefit tasks', () => {
    const j = generateJourney(
      persona({
        situation: 'just_arrived',
        purpose: 'family_reunion',
        citizenship: 'third_country',
        hasResidencePermit: 'yes',
        progress: { hasChildren: 'yes' },
      }),
      TODAY,
    );
    expect(ids(j)).toEqual(
      expect.arrayContaining(['register_child_school', 'look_into_daycare', 'check_child_benefit', 'extend_residence_permit']),
    );
  });

  it('family tasks are not pushed when children status is unknown', () => {
    const j = generateJourney(persona({ situation: 'just_arrived' }), TODAY);
    expect(ids(j)).not.toContain('register_child_school');
  });

  it('6. unknown residence status: tasks marked as needing verification, counselling suggested', () => {
    const j = generateJourney(
      persona({ situation: 'just_arrived', purpose: 'work', citizenship: 'unknown', hasResidencePermit: 'unknown' }),
      TODAY,
    );
    expect(task(j, 'clarify_residence_status')?.applicability).toBe('applies');
    const permit = task(j, 'apply_residence_permit');
    expect(permit?.applicability).toBe('needs_verification');
    expect(permit?.initialStatus).toBe('needs_verification');
    expect(permit?.verificationFields).toEqual(expect.arrayContaining(['citizenship']));
  });

  it('progress answers mark tasks as completed', () => {
    const j = generateJourney(
      persona({ situation: 'living', progress: { registeredAddress: 'yes', hasBankAccount: 'yes', hasHealthInsurance: 'yes' } }),
      TODAY,
    );
    expect(task(j, 'register_address')?.initialStatus).toBe('completed');
    expect(task(j, 'open_bank_account')?.initialStatus).toBe('completed');
    expect(task(j, 'arrange_health_insurance')?.initialStatus).toBe('completed');
  });

  it('respects state-limited scope', () => {
    const catalog: TaskTemplate[] = [
      { ...TASK_CATALOG[0]!, id: 'by_only', appliesWhen: when.always, dependsOn: [], scope: { country: 'DE', states: ['BY'] } },
    ];
    const p = persona({ situation: 'planning' });
    expect(generateJourney({ ...p, location: { country: 'DE', state: 'HE' } }, TODAY, catalog).tasks).toHaveLength(0);
    expect(generateJourney({ ...p, location: { country: 'DE', state: 'BY' } }, TODAY, catalog).tasks[0]?.applicability).toBe('applies');
    expect(generateJourney(p, TODAY, catalog).tasks[0]?.applicability).toBe('needs_verification');
  });
});

describe('task views, progress and next best action', () => {
  const p = persona({
    situation: 'just_arrived',
    purpose: 'study',
    citizenship: 'eu_eea_ch',
    dates: { moveIn: '2026-11-25' },
    progress: { hasHousing: 'yes' },
  });
  const j = generateJourney(p, TODAY);

  it('blocks tasks whose dependencies are open', () => {
    const views = deriveTaskViews(j, {}, TODAY);
    expect(views.find((v) => v.templateId === 'register_address')?.blockedBy).toEqual(['get_landlord_confirmation']);
  });

  it('unblocks after the dependency is completed and flags due-soon deadlines', () => {
    const views = deriveTaskViews(
      j,
      { get_landlord_confirmation: { templateId: 'get_landlord_confirmation', status: 'completed', updatedAt: '2026-12-01T10:00:00Z' } },
      TODAY,
    );
    const reg = views.find((v) => v.templateId === 'register_address')!;
    expect(reg.blockedBy).toEqual([]);
    expect(reg.daysUntilDue).toBe(7);
    expect(reg.urgency).toBe('due_soon');
    expect(nextBestAction(views)?.templateId).toBe('register_address');
  });

  it('marks overdue deadlines', () => {
    const views = deriveTaskViews(j, {}, '2026-12-20');
    expect(views.find((v) => v.templateId === 'register_address')?.urgency).toBe('overdue');
  });

  it('next best action skips waiting and completed tasks', () => {
    const views = deriveTaskViews(
      j,
      {
        get_landlord_confirmation: { templateId: 'get_landlord_confirmation', status: 'completed', updatedAt: 'x' },
        register_address: { templateId: 'register_address', status: 'waiting_appointment', updatedAt: 'x' },
      },
      TODAY,
    );
    expect(nextBestAction(views)?.templateId).not.toBe('register_address');
  });

  it('computes progress excluding not-applicable tasks', () => {
    const views = deriveTaskViews(
      j,
      {
        save_emergency_numbers: { templateId: 'save_emergency_numbers', status: 'completed', updatedAt: 'x' },
        get_phone_number: { templateId: 'get_phone_number', status: 'not_applicable', updatedAt: 'x' },
      },
      TODAY,
    );
    const progress = computeProgress(views);
    expect(progress.total).toBe(views.length - 1);
    expect(progress.completed).toBe(2); // emergency numbers + housing (from onboarding)
    expect(progress.percent).toBe(Math.round((2 / progress.total) * 100));
  });

  it('lists upcoming deadlines soonest first', () => {
    const views = deriveTaskViews(j, {}, TODAY);
    const deadlines = upcomingDeadlines(views);
    expect(deadlines[0]?.templateId).toBe('register_address');
  });
});
