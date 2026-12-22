import assert from 'node:assert/strict';
import test from 'node:test';
import { cadenceLabel, placementForTemplate, referenceLinkText, taskInstructions, validateProcessTemplate } from './processes.ts';

test('a new template can stand alone on any cadence', () => {
  const parsed = validateProcessTemplate({
    name: 'Monthly safety walk',
    purpose: 'Walk the hall before the meeting.',
    appliesTo: 'TEAM',
    cadence: 'MONTHLY',
    steps: [{
      title: 'Walk the aisles',
      instructions: 'Note anything that needs repair.',
      images: [{ dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' }],
    }],
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.cadence, 'MONTHLY');
  assert.equal(parsed.value.customEvery, null);
  assert.equal(parsed.value.steps[0].detail, 'Note anything that needs repair.');
  assert.equal(parsed.value.steps[0].images[0].dataUrl?.startsWith('data:image/png'), true);
  assert.equal(validateProcessTemplate({
    name: 'Bad picture',
    appliesTo: 'TEAM',
    cadence: 'ONCE',
    steps: [{ title: 'Look', images: [{ dataUrl: 'data:text/plain;base64,YQ==' }] }],
  }).ok, false);
});

test('a project template can repeat, and a draft cannot start', () => {
  const quarterly = validateProcessTemplate({
    name: 'Quarterly drawing check',
    appliesTo: 'PROJECT',
    cadence: 'QUARTERLY',
    steps: [{ title: 'Open the current set', detail: 'Use the issued drawings.' }],
  });
  assert.equal(quarterly.ok, true);
  const custom = validateProcessTemplate({
    name: 'Inspection cycle',
    appliesTo: 'TEAM',
    cadence: 'CUSTOM',
    customEvery: 10,
    customUnit: 'DAY',
    steps: [{ title: 'Walk the site' }],
  });
  assert.equal(custom.ok, true);
  if (custom.ok) assert.equal(cadenceLabel(custom.value.cadence, custom.value.customEvery, custom.value.customUnit), 'Every 10 days');
  const monthlyDay = validateProcessTemplate({
    name: 'First Monday check',
    appliesTo: 'TEAM',
    cadence: 'CUSTOM',
    customEvery: 1,
    customUnit: 'MONTH',
    dueRule: 'nth:1:1',
    steps: [{ title: 'Walk the site' }],
  });
  assert.equal(monthlyDay.ok, true);
  if (monthlyDay.ok) {
    assert.equal(monthlyDay.value.dueRule, 'nth:1:1');
    assert.equal(
      cadenceLabel(monthlyDay.value.cadence, monthlyDay.value.customEvery, monthlyDay.value.customUnit, monthlyDay.value.dueRule),
      'Every 1 month, on the first Monday',
    );
  }
  const firstOfMonth = validateProcessTemplate({
    name: 'Month start',
    appliesTo: 'TEAM',
    cadence: 'CUSTOM',
    customEvery: 1,
    customUnit: 'MONTH',
    dueRule: 'day:1',
    steps: [{ title: 'Walk the site' }],
  });
  assert.equal(firstOfMonth.ok, true);
  if (firstOfMonth.ok) {
    assert.equal(
      cadenceLabel(firstOfMonth.value.cadence, firstOfMonth.value.customEvery, firstOfMonth.value.customUnit, firstOfMonth.value.dueRule),
      'Every 1 month, on the 1st of the month',
    );
  }
  const preset = validateProcessTemplate({
    name: 'Plain monthly',
    appliesTo: 'TEAM',
    cadence: 'MONTHLY',
    dueRule: 'day:1',
    steps: [{ title: 'Walk the site' }],
  });
  assert.equal(preset.ok, true);
  if (preset.ok) assert.equal(preset.value.dueRule, null);
  assert.equal(placementForTemplate({ appliesTo: 'PROJECT', cadence: 'WEEKLY', status: 'DRAFT' }, 'project-1').ok, false);
  assert.deepEqual(placementForTemplate({ appliesTo: 'PROJECT', cadence: 'WEEKLY', status: 'PUBLISHED' }, 'project-1'), {
    ok: true,
    projectId: 'project-1',
    cadence: 'WEEKLY',
  });
  assert.equal(placementForTemplate({ appliesTo: 'TEAM', cadence: 'YEARLY', status: 'PUBLISHED' }, null).ok, true);
});

test('an older explanation is shown with the instructions once', () => {
  assert.equal(taskInstructions('Open the file.', 'Use the current drawing.'), 'Open the file.\nUse the current drawing.');
  assert.equal(taskInstructions('Open the file.', 'Open the file.'), 'Open the file.');
});

test('a task can name the text shown on its reference link', () => {
  const parsed = validateProcessTemplate({
    name: 'Volunteer group',
    appliesTo: 'TEAM',
    cadence: 'MONTHLY',
    steps: [{
      title: 'Go to BA and navigate to our Personnel Project',
      referenceUrl: 'https://example.com/project',
      referenceLabel: 'Personnel Project',
    }],
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.value.steps[0].referenceLabel, 'Personnel Project');
  assert.equal(referenceLinkText(parsed.value.steps[0].referenceLabel), 'Personnel Project');
  assert.equal(referenceLinkText(null), 'Reference');
  assert.equal(validateProcessTemplate({
    name: 'Long label',
    appliesTo: 'TEAM',
    cadence: 'ONCE',
    steps: [{ title: 'Open the file', referenceUrl: 'https://example.com', referenceLabel: 'x'.repeat(81) }],
  }).ok, false);
});
