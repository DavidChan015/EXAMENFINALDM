import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

function dateOnly(value: unknown): string | null {
  return typeof value === 'string' && value.length >= 10 ? value.slice(0, 10) : null;
}

function localToday(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const notFutureDateValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = dateOnly(control.value);
  return value && value > localToday() ? { futureDate: true } : null;
};

export const followUpAfterInspectionValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const enabled = group.get('requiresFollowUp')?.value === true;
  if (!enabled) {
    return null;
  }

  const inspectionDate = dateOnly(group.get('inspectionDate')?.value);
  const followUpDate = dateOnly(group.get('followUpDate')?.value);
  if (!inspectionDate || !followUpDate) {
    return null;
  }

  return followUpDate <= inspectionDate ? { followUpMustBeLater: true } : null;
};
