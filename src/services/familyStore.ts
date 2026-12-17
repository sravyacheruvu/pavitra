import AsyncStorage from "@react-native-async-storage/async-storage";
import type { FamilyEntryKind } from "../data/family";
import { supabase } from "./supabase";

/**
 * Persisted family members (AsyncStorage offline cache + Supabase cloud sync
 * via `public.family_members` when signed in). Each stores a Gregorian DOB;
 * the panchang service derives the janma tithi and the next tithi-birthday.
 */
export type FamilyMember = {
  id: string;
  name: string;
  relation: string;
  dob: string; // ISO YYYY-MM-DD
  kind: FamilyEntryKind;
};

const STORAGE_KEY = "pavitra.family.v1";

const isSeedId = (id: unknown) => typeof id === "string" && id.startsWith("seed-");

export async function loadFamily(): Promise<FamilyMember[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = (parsed as FamilyMember[]).filter((m) => !isSeedId(m?.id));
        if (cleaned.length !== parsed.length) {
          await saveFamily(cleaned);
        }
        return cleaned;
      }
    }
  } catch {
    /* fall through to empty list */
  }
  return [];
}

export async function saveFamily(members: FamilyMember[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(members));
  } catch {
    /* ignore write errors */
  }
}

/**
 * Load family members with Supabase cloud sync when signed in.
 * - If cloud has rows, caches them locally and returns them.
 * - If cloud is empty and local has valid rows, uploads local rows to cloud.
 */
export async function loadFamilySynced(userId?: string): Promise<FamilyMember[]> {
  const local = await loadFamily();
  if (!userId) return local;
  try {
    const { data, error } = await supabase
      .from("family_members")
      .select("id, name, relation, dob, kind")
      .eq("user_id", userId);
    if (error || !data) return local;
    const cloud: FamilyMember[] = data
      .filter((r) => !isSeedId(r.id))
      .map((r) => ({
        id: String(r.id),
        name: String(r.name),
        relation: String(r.relation ?? ""),
        dob: String(r.dob).slice(0, 10),
        kind: (r.kind as FamilyEntryKind) || "birthday",
      }));
    if (cloud.length > 0) {
      await saveFamily(cloud);
      return cloud;
    }
    if (local.length > 0) {
      await syncAllFamilyToCloud(userId, local);
    }
  } catch {
    // Keep offline local cache on network errors.
  }
  return local;
}

export async function syncAllFamilyToCloud(
  userId: string,
  members: FamilyMember[]
): Promise<void> {
  const rows = members
    .filter((m) => isValidDob(m.dob))
    .map((m) => ({
      user_id: userId,
      id: m.id,
      name: m.name,
      relation: m.relation ?? "",
      dob: m.dob,
      kind: m.kind,
      updated_at: new Date().toISOString(),
    }));
  if (rows.length === 0) return;
  try {
    await supabase.from("family_members").upsert(rows, { onConflict: "user_id,id" });
  } catch {
    /* non-fatal */
  }
}

export async function upsertFamilyMemberCloud(
  userId: string,
  member: FamilyMember
): Promise<void> {
  if (!isValidDob(member.dob)) return;
  try {
    await supabase.from("family_members").upsert(
      {
        user_id: userId,
        id: member.id,
        name: member.name,
        relation: member.relation ?? "",
        dob: member.dob,
        kind: member.kind,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,id" }
    );
  } catch {
    /* non-fatal */
  }
}

export async function deleteFamilyMemberCloud(userId: string, id: string): Promise<void> {
  try {
    await supabase.from("family_members").delete().eq("user_id", userId).eq("id", id);
  } catch {
    /* non-fatal */
  }
}

/** Validate an ISO YYYY-MM-DD date string. */
export function isValidDob(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  if (y < 1900 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
