import {
  DEFAULT_MASTER_UNITS,
  areUnitsEquivalent,
} from '../data/masterData';
import type {
  HospitalUnit,
  Stage7ProgressStatus,
  UnitMasterEntry,
  UserAccount,
  UserPositionLevel,
  UserRole,
} from '../types/qr';

export const UNASSIGNED_PARENT_UNIT_LABEL = 'Belum ada unit induk' as const;

export interface UnitHierarchyGroup {
  parentUnit: string;
  subUnits: UnitMasterEntry[];
  /** True only for the Admin-QR-only bucket holding units without a parent division. */
  isUnassignedGroup?: boolean;
}

export interface BuildUnitHierarchyOptions {
  /**
   * When true (Admin QR only), units with no parent division in Master Data Unit
   * are placed in the "Belum ada unit induk" group rather than guessed or dropped.
   */
  includeUnassignedGroup?: boolean;
}

export interface ParentUnitSelectionState {
  checked: boolean;
  indeterminate: boolean;
  selectedCount: number;
  totalCount: number;
}

export interface ResolvedUnitHierarchyPayload {
  unit: HospitalUnit;
  parent_unit?: string;
  parentUnits: string[];
  managedUnits: HospitalUnit[];
}

const CANONICAL_PARENT_ORDER = ['Medical', 'Ancillary', 'Komite', 'Nursing', 'Management'] as const;

/**
 * Single source of truth for the Parent Unit -> Sub-Unit hierarchy built directly
 * from active Master Data Unit entries.
 * - Never adds, renames, moves, or guesses unit-parent relationships.
 * - Units with no division are placed in "Belum ada unit induk" ONLY when
 *   `includeUnassignedGroup` is true (Admin QR view).
 */
export function buildUnitHierarchy(
  masterUnits: UnitMasterEntry[] = DEFAULT_MASTER_UNITS,
  options: BuildUnitHierarchyOptions = {}
): UnitHierarchyGroup[] {
  const { includeUnassignedGroup = false } = options;
  const activeUnits = masterUnits.filter((u) => u.active);
  const groups: UnitHierarchyGroup[] = [];
  const usedIds = new Set<string>();

  for (const parent of CANONICAL_PARENT_ORDER) {
    const subUnits = activeUnits.filter((u) => {
      const div = (u.division ?? '').trim().toLowerCase();
      if (div === parent.toLowerCase()) return true;
      if (parent === 'Ancillary' && (u.divisionCode ?? '').toUpperCase() === 'ANCL') return true;
      return false;
    });
    if (subUnits.length > 0) {
      subUnits.forEach((u) => usedIds.add(u.id));
      groups.push({ parentUnit: parent, subUnits });
    }
  }

  // Group any custom divisions outside the 5 standard MHKN divisions; collect units without a division separately
  const customMap = new Map<string, { label: string; units: UnitMasterEntry[] }>();
  const unassignedUnits: UnitMasterEntry[] = [];

  for (const unit of activeUnits) {
    if (usedIds.has(unit.id)) continue;
    const rawDiv = (unit.division ?? '').trim();
    if (!rawDiv) {
      unassignedUnits.push(unit);
      continue;
    }
    const key = rawDiv.toLowerCase();
    const bucket = customMap.get(key);
    if (bucket) {
      bucket.units.push(unit);
    } else {
      customMap.set(key, { label: rawDiv, units: [unit] });
    }
  }

  for (const bucket of customMap.values()) {
    groups.push({ parentUnit: bucket.label, subUnits: bucket.units });
  }

  if (includeUnassignedGroup && unassignedUnits.length > 0) {
    groups.push({
      parentUnit: UNASSIGNED_PARENT_UNIT_LABEL,
      subUnits: unassignedUnits,
      isUnassignedGroup: true,
    });
  }

  return groups;
}

/**
 * Resolves the parent unit (Unit Induk) strictly from Master Data Unit without guessing.
 * Returns undefined if the unit has no parent division recorded in Master Data Unit.
 */
export function resolveParentUnitForUnit(
  unitName: string | undefined | null,
  masterUnits: UnitMasterEntry[] = DEFAULT_MASTER_UNITS
): string | undefined {
  const clean = (unitName ?? '').trim();
  if (!clean) return undefined;
  if (clean.toLowerCase() === UNASSIGNED_PARENT_UNIT_LABEL.toLowerCase()) {
    return undefined;
  }

  const hierarchy = buildUnitHierarchy(masterUnits, { includeUnassignedGroup: false });
  const directParent = hierarchy.find(
    (g) => g.parentUnit.toLowerCase() === clean.toLowerCase()
  );
  if (directParent) return directParent.parentUnit;

  for (const group of hierarchy) {
    if (group.subUnits.some((u) => areUnitsEquivalent(u.name, clean, [u]))) {
      return group.parentUnit;
    }
  }

  // Fallback against full masterUnits list (including inactive entries) only when division is explicitly set
  const matchedEntry = masterUnits.find((entry) =>
    areUnitsEquivalent(entry.name, clean, [entry])
  );
  if (matchedEntry?.division?.trim()) {
    return matchedEntry.division.trim();
  }

  return undefined;
}

/**
 * Resolves the primary `parent_unit` and all distinct `parentUnits` covered by a list of
 * selected units (in hierarchy order). Never guesses parents for unassigned units.
 */
export function resolveParentUnitsForSelection(
  selectedUnits: HospitalUnit[],
  primaryUnit?: HospitalUnit,
  masterUnits: UnitMasterEntry[] = DEFAULT_MASTER_UNITS
): { parent_unit?: string; parentUnits: string[] } {
  const hierarchy = buildUnitHierarchy(masterUnits, { includeUnassignedGroup: false });
  const orderMap = new Map<string, number>();
  hierarchy.forEach((g, idx) => orderMap.set(g.parentUnit.toLowerCase(), idx));

  const seenLower = new Set<string>();
  const resolved: string[] = [];

  const addParent = (parent: string | undefined) => {
    const clean = (parent ?? '').trim();
    if (!clean || clean.toLowerCase() === UNASSIGNED_PARENT_UNIT_LABEL.toLowerCase()) return;
    const key = clean.toLowerCase();
    if (!seenLower.has(key)) {
      seenLower.add(key);
      resolved.push(clean);
    }
  };

  for (const u of selectedUnits) {
    addParent(resolveParentUnitForUnit(u, masterUnits));
  }

  const primaryParent = resolveParentUnitForUnit(primaryUnit, masterUnits);
  if (resolved.length === 0 && primaryParent) {
    addParent(primaryParent);
  }

  resolved.sort((a, b) => {
    const idxA = orderMap.get(a.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.get(b.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    if (idxA !== idxB) return idxA - idxB;
    return a.localeCompare(b);
  });

  const parent_unit =
    primaryParent && resolved.some((p) => p.toLowerCase() === primaryParent.toLowerCase())
      ? resolved.find((p) => p.toLowerCase() === primaryParent.toLowerCase())
      : resolved[0] ?? primaryParent;

  return { parent_unit, parentUnits: resolved };
}

/**
 * Computes checked / indeterminate state for a Parent Unit checkbox given selected units.
 */
export function getParentUnitSelectionState(
  selectedUnits: HospitalUnit[],
  subUnitNames: HospitalUnit[]
): ParentUnitSelectionState {
  const totalCount = subUnitNames.length;
  if (totalCount === 0) {
    return { checked: false, indeterminate: false, selectedCount: 0, totalCount: 0 };
  }
  const selectedSet = new Set(selectedUnits.map((u) => u.trim().toLowerCase()));
  let selectedCount = 0;
  for (const sub of subUnitNames) {
    if (selectedSet.has(sub.trim().toLowerCase())) {
      selectedCount += 1;
    }
  }
  return {
    checked: selectedCount === totalCount,
    indeterminate: selectedCount > 0 && selectedCount < totalCount,
    selectedCount,
    totalCount,
  };
}

/**
 * Toggles a Parent Unit checkbox for Kadep / Kadiv cascade mode:
 * - If all sub-units are already selected -> unchecks ALL sub-units under that parent.
 * - Otherwise -> checks ALL sub-units under that parent.
 */
export function toggleParentUnitCascade(
  currentSelected: HospitalUnit[],
  parentUnit: string,
  subUnitNames: HospitalUnit[]
): { nextSelected: HospitalUnit[]; isNowSelected: boolean } {
  const state = getParentUnitSelectionState(currentSelected, subUnitNames);
  const subLowerSet = new Set(subUnitNames.map((u) => u.trim().toLowerCase()));
  const parentLower = parentUnit.trim().toLowerCase();

  if (state.checked) {
    const nextSelected = currentSelected.filter((u) => {
      const lower = u.trim().toLowerCase();
      return !subLowerSet.has(lower) && lower !== parentLower;
    });
    return { nextSelected, isNowSelected: false };
  }

  const nextSelected = [...currentSelected];
  const existingLower = new Set(nextSelected.map((u) => u.trim().toLowerCase()));
  for (const sub of subUnitNames) {
    if (!existingLower.has(sub.trim().toLowerCase())) {
      existingLower.add(sub.trim().toLowerCase());
      nextSelected.push(sub);
    }
  }
  return { nextSelected, isNowSelected: true };
}

/**
 * Role-aware Parent Unit toggle handler:
 * - For Kadep & Kadiv: cascades selection/deselection to all sub-units under the parent unit.
 * - For Kanit: NEVER automatically selects all sub-units under the parent unit;
 *   returns current selection unchanged with `didCascade: false` so UI expands the parent group
 *   and lets Admin QR pick specific sub-units intentionally.
 */
export function toggleParentUnitForRole(
  role: UserRole,
  currentSelected: HospitalUnit[],
  parentUnit: string,
  subUnitNames: HospitalUnit[]
): { nextSelected: HospitalUnit[]; isNowSelected: boolean; didCascade: boolean } {
  if (role === 'kadep' || role === 'kadiv') {
    const cascaded = toggleParentUnitCascade(currentSelected, parentUnit, subUnitNames);
    return { ...cascaded, didCascade: true };
  }
  const state = getParentUnitSelectionState(currentSelected, subUnitNames);
  return {
    nextSelected: currentSelected,
    isNowSelected: state.checked,
    didCascade: false,
  };
}

/**
 * Toggles an individual sub-unit checkbox while preserving existing order.
 */
export function toggleSubUnitSelection(
  currentSelected: HospitalUnit[],
  subUnitName: HospitalUnit
): HospitalUnit[] {
  const targetLower = subUnitName.trim().toLowerCase();
  const exists = currentSelected.some((u) => u.trim().toLowerCase() === targetLower);
  if (exists) {
    return currentSelected.filter((u) => u.trim().toLowerCase() !== targetLower);
  }
  return [...currentSelected, subUnitName];
}

/**
 * Normalizes unit, parent_unit, parentUnits, and managedUnits payload when saving an account
 * (Kanit, Kadep, Kadiv, Admin QR, or Direktur).
 */
export function buildAccountUnitHierarchyPayload(params: {
  role: UserRole;
  primaryUnit: HospitalUnit;
  selectedUnits: HospitalUnit[];
  explicitParentUnit?: string;
  masterUnits?: UnitMasterEntry[];
}): ResolvedUnitHierarchyPayload {
  const masterUnits = params.masterUnits ?? DEFAULT_MASTER_UNITS;

  if (params.role === 'admin_qr' || params.role === 'direktur') {
    const defaultUnit = (params.primaryUnit || 'QR').trim() as HospitalUnit;
    return {
      unit: defaultUnit,
      parent_unit: resolveParentUnitForUnit(defaultUnit, masterUnits),
      parentUnits: [],
      managedUnits: [],
    };
  }

  const dedupedSelected: HospitalUnit[] = [];
  const seen = new Set<string>();
  for (const u of params.selectedUnits) {
    const clean = (u ?? '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      dedupedSelected.push(clean);
    }
  }

  const normalizedUnit: HospitalUnit = dedupedSelected.some(
    (u) => u.toLowerCase() === (params.primaryUnit ?? '').trim().toLowerCase()
  )
    ? params.primaryUnit
    : dedupedSelected[0] ?? params.primaryUnit;

  const { parent_unit: derivedParent, parentUnits } = resolveParentUnitsForSelection(
    dedupedSelected.length > 0 ? dedupedSelected : [normalizedUnit],
    normalizedUnit,
    masterUnits
  );

  const cleanExplicit =
    params.explicitParentUnit?.trim() &&
    params.explicitParentUnit.trim().toLowerCase() !== UNASSIGNED_PARENT_UNIT_LABEL.toLowerCase()
      ? params.explicitParentUnit.trim()
      : undefined;

  const parent_unit = derivedParent ?? cleanExplicit;

  return {
    unit: normalizedUnit,
    parent_unit,
    parentUnits: parentUnits.length > 0 ? parentUnits : parent_unit ? [parent_unit] : [],
    managedUnits: dedupedSelected,
  };
}

/**
 * Resolves the authoritative list of units accessible by a user account.
 * - Admin QR & Direktur: all active Master Units.
 * - Kanit, Kadept, Kadiv: strictly their assigned `managedUnits` + primary `unit`
 *   (deduped, preserving order, never guessing additional units).
 */
export function getEffectiveUserUnits(
  user: UserAccount | null | undefined,
  masterUnits: UnitMasterEntry[] = DEFAULT_MASTER_UNITS
): HospitalUnit[] {
  if (!user) return [];
  if (user.role === 'admin_qr' || user.role === 'direktur') {
    return masterUnits.filter((u) => u.active).map((u) => u.name);
  }
  const result: HospitalUnit[] = [];
  const seen = new Set<string>();
  const pushUnique = (u?: string) => {
    const clean = (u ?? '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  };
  if (Array.isArray(user.managedUnits)) {
    for (const u of user.managedUnits) {
      pushUnique(u);
    }
  }
  if (result.length === 0 && user.unit?.trim()) {
    pushUnique(user.unit);
  } else if (user.unit?.trim()) {
    // Ensure primary unit is always included in user's scope
    pushUnique(user.unit);
  }
  return result;
}

/**
 * Checks whether a legacy Kanit/Kadept/Kadiv account is missing explicit unit scope
 * or has a unit whose parent unit cannot be resolved from Master Data Unit.
 * Displayed ONLY to Admin QR as a "Lengkapi unit" badge — never auto-guesses.
 */
export function hasIncompleteAccountUnitScope(
  user: UserAccount,
  masterUnits: UnitMasterEntry[] = DEFAULT_MASTER_UNITS
): boolean {
  if (user.role === 'admin_qr' || user.role === 'direktur') return false;
  const hasPrimary = Boolean(user.unit && user.unit.trim());
  const hasManaged = Array.isArray(user.managedUnits) && user.managedUnits.length > 0;
  if (!hasPrimary || !hasManaged) return true;

  const resolvedParent =
    (user.parent_unit?.trim() &&
    user.parent_unit.trim().toLowerCase() !== UNASSIGNED_PARENT_UNIT_LABEL.toLowerCase()
      ? user.parent_unit.trim()
      : undefined) ?? resolveParentUnitForUnit(user.unit, masterUnits);

  if (!resolvedParent) return true;

  return false;
}

/**
 * Builds the default full job title ("Nama Jabatan Lengkap") automatically from role & unit.
 */
export function buildAutoJobTitle(params: {
  role: UserRole;
  positionLevel?: UserPositionLevel;
  primaryUnit?: HospitalUnit;
  parentUnit?: string;
}): string {
  const { role, positionLevel, primaryUnit, parentUnit } = params;
  const cleanUnit = (primaryUnit ?? '').trim();
  const cleanParent =
    parentUnit && parentUnit.trim().toLowerCase() !== UNASSIGNED_PARENT_UNIT_LABEL.toLowerCase()
      ? parentUnit.trim()
      : '';

  if (role === 'admin_qr') return 'Staf Departemen QR';
  if (role === 'direktur') return 'Direktur Rumah Sakit';
  if (role === 'kadep') {
    return cleanParent ? `Kadept ${cleanParent}` : cleanUnit ? `Kadept ${cleanUnit}` : 'Kadept';
  }
  if (role === 'kadiv') {
    return cleanParent ? `Kadiv ${cleanParent}` : cleanUnit ? `Kadiv ${cleanUnit}` : 'Kadiv';
  }
  if (positionLevel === 'staff') {
    return cleanUnit ? `Staf ${cleanUnit}` : 'Staf Unit';
  }
  return cleanUnit ? `Kanit ${cleanUnit}` : 'Kanit';
}

/**
 * Stage 7 urgency priority rank (lower number = more urgent):
 * 1. belum_diisi (belum diisi)
 * 2. menunggu_kelengkapan / dalam_proses (menunggu kelengkapan)
 * 3. lengkap (hampir selesai)
 * 4. selesai (selesai)
 */
export function getStage7UrgencyRank(status: Stage7ProgressStatus): number {
  switch (status) {
    case 'belum_diisi':
      return 0;
    case 'menunggu_kelengkapan':
      return 1;
    case 'dalam_proses':
      return 2;
    case 'lengkap':
      return 3;
    case 'selesai':
      return 4;
    default:
      return 5;
  }
}

/**
 * Formats an account's unit scope concisely for Audit Log entries.
 */
export function formatAccountScopeSummary(user: {
  role: UserRole;
  unit?: string;
  parent_unit?: string;
  parentUnits?: string[];
  managedUnits?: string[];
}): string {
  if (user.role === 'admin_qr' || user.role === 'direktur') {
    return 'Seluruh unit';
  }
  const parents =
    Array.isArray(user.parentUnits) && user.parentUnits.length > 0
      ? user.parentUnits
      : user.parent_unit
      ? [user.parent_unit]
      : [];
  const units =
    Array.isArray(user.managedUnits) && user.managedUnits.length > 0
      ? user.managedUnits
      : user.unit
      ? [user.unit]
      : [];
  const parentText = parents.length > 0 ? `Unit Induk: ${parents.join(', ')}` : 'Unit Induk: -';
  const primaryText = `Unit Utama: ${user.unit || '-'}`;
  const scopeText = `Cakupan: ${units.length > 0 ? units.join(', ') : '-'}`;
  return `${primaryText} · ${parentText} · ${scopeText}`;
}
