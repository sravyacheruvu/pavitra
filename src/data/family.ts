/** Family Vault entry types — each entry stores its original Gregorian date;
 *  the panchang service derives the janma tithi and next recurrence. */
export type FamilyEntryKind = "birthday" | "anniversary" | "shraddha";

export type FamilyEntry = {
  name: string;
  relation: string;
  /** ISO Gregorian date (YYYY-MM-DD) of the original event. */
  dob: string;
  kind: FamilyEntryKind;
};
