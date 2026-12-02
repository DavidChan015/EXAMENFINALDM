import { FormControl, FormGroup } from '@angular/forms';
import { followUpAfterInspectionValidator, notFutureDateValidator } from './inspection.validators';

function localDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

describe('inspection form validators', () => {
  it('rejects an inspection date in the future', () => {
    const control = new FormControl(localDateOffset(1));

    expect(notFutureDateValidator(control)).toEqual({ futureDate: true });
  });

  it('requires a follow-up date after the inspection date', () => {
    const group = new FormGroup({
      requiresFollowUp: new FormControl(true),
      inspectionDate: new FormControl('2026-12-01'),
      followUpDate: new FormControl('2026-12-01'),
    });

    expect(followUpAfterInspectionValidator(group)).toEqual({ followUpMustBeLater: true });
  });

  it('does not validate follow-up dates when follow-up is disabled', () => {
    const group = new FormGroup({
      requiresFollowUp: new FormControl(false),
      inspectionDate: new FormControl('2026-12-02'),
      followUpDate: new FormControl('2026-12-01'),
    });

    expect(followUpAfterInspectionValidator(group)).toBeNull();
  });
});
