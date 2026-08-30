import { 
  db, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  onSnapshot,
  writeBatch 
} from '../lib/firebase';
import { Lead, UserProfile, LeadActivityItem } from '../types';
import { INITIAL_SAMPLE_LEADS } from '../data/sampleLeads';

/**
 * Get the leads collection reference for a specific user
 */
const getLeadsCollection = (userId: string) => {
  return collection(db, 'users', userId, 'leads');
};

/**
 * Subscribe to real-time updates for a user's leads collection
 */
export function subscribeToUserLeads(
  userId: string, 
  onSuccess: (leads: Lead[]) => void,
  onError?: (err: Error) => void
) {
  if (!userId) {
    onSuccess([]);
    return () => {};
  }

  const leadsRef = getLeadsCollection(userId);
  const q = query(leadsRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const leads: Lead[] = [];
      snapshot.forEach((docSnap) => {
        leads.push({ ...docSnap.data(), id: docSnap.id } as Lead);
      });
      onSuccess(leads);
    },
    (error) => {
      console.error('Firestore onSnapshot error for user leads:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Fetch all leads for a user once
 */
export async function fetchUserLeads(userId: string): Promise<Lead[]> {
  if (!userId) return [];
  const leadsRef = getLeadsCollection(userId);
  const q = query(leadsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  const leads: Lead[] = [];
  snapshot.forEach((docSnap) => {
    leads.push({ ...docSnap.data(), id: docSnap.id } as Lead);
  });
  return leads;
}

/**
 * Create a new lead document in Firestore under users/{userId}/leads/{leadId}
 */
export async function createLeadDocument(userId: string, lead: Lead): Promise<Lead> {
  if (!userId) throw new Error('User must be authenticated to create a lead');
  
  const leadId = lead.id || `lead-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  const activityItem: LeadActivityItem = {
    id: `act-${Date.now()}`,
    timestamp: now,
    type: 'created',
    description: `Inbound inquiry ingested and evaluated. Assigned score ${lead.score}/100 (${lead.classification}).`,
    actor: 'System / AI Intake'
  };

  const leadToSave: Lead = {
    ...lead,
    id: leadId,
    userId,
    createdAt: lead.createdAt || now,
    updatedAt: now,
    activityHistory: lead.activityHistory ? [activityItem, ...lead.activityHistory] : [activityItem]
  };

  const docRef = doc(db, 'users', userId, 'leads', leadId);
  await setDoc(docRef, leadToSave);
  return leadToSave;
}

/**
 * Update an existing lead document in Firestore
 */
export async function updateLeadDocument(
  userId: string, 
  leadId: string, 
  updates: Partial<Lead>,
  activityNote?: { type: LeadActivityItem['type']; description: string; actor?: string }
): Promise<void> {
  if (!userId || !leadId) throw new Error('User ID and Lead ID are required for update');

  const docRef = doc(db, 'users', userId, 'leads', leadId);
  const now = new Date().toISOString();

  // If there's an activity note to append, fetch the current doc or format updates
  if (activityNote) {
    const currentDoc = await getDoc(docRef);
    const existingData = currentDoc.exists() ? (currentDoc.data() as Lead) : null;
    const existingHistory = existingData?.activityHistory || [];

    const newActivity: LeadActivityItem = {
      id: `act-${Date.now()}`,
      timestamp: now,
      type: activityNote.type,
      description: activityNote.description,
      actor: activityNote.actor || 'Sales Representative'
    };

    await updateDoc(docRef, {
      ...updates,
      updatedAt: now,
      activityHistory: [newActivity, ...existingHistory]
    });
  } else {
    await updateDoc(docRef, {
      ...updates,
      updatedAt: now
    });
  }
}

/**
 * Delete a lead document from Firestore
 */
export async function deleteLeadDocument(userId: string, leadId: string): Promise<void> {
  if (!userId || !leadId) throw new Error('User ID and Lead ID are required for deletion');
  const docRef = doc(db, 'users', userId, 'leads', leadId);
  await deleteDoc(docRef);
}

/**
 * Seed initial sample leads into Firestore for a user
 */
export async function seedUserSampleLeads(userId: string, customLeads?: Lead[]): Promise<Lead[]> {
  if (!userId) throw new Error('User must be authenticated to seed sample leads');

  const leadsToSeed = customLeads && customLeads.length > 0 ? customLeads : INITIAL_SAMPLE_LEADS;
  const batch = writeBatch(db);
  const seededLeads: Lead[] = [];

  for (const sample of leadsToSeed) {
    const leadId = sample.id || `lead-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const now = sample.createdAt || new Date().toISOString();

    const activity: LeadActivityItem = {
      id: `act-${Date.now()}-${Math.random()}`,
      timestamp: now,
      type: 'created',
      description: `Inbound inquiry qualified with initial score ${sample.score} (${sample.classification}).`,
      actor: 'AI Intake Engine'
    };

    const leadRecord: Lead = {
      ...sample,
      id: leadId,
      userId,
      createdAt: now,
      updatedAt: now,
      activityHistory: sample.activityHistory || [activity]
    };

    const docRef = doc(db, 'users', userId, 'leads', leadId);
    batch.set(docRef, leadRecord);
    seededLeads.push(leadRecord);
  }

  await batch.commit();
  return seededLeads;
}

/**
 * Reset all user leads back to fresh sample leads
 */
export async function resetUserLeadsToSample(userId: string): Promise<Lead[]> {
  if (!userId) throw new Error('User must be authenticated');

  // 1. Delete all existing leads
  const leadsRef = getLeadsCollection(userId);
  const snapshot = await getDocs(leadsRef);
  const deleteBatch = writeBatch(db);
  snapshot.forEach((docSnap) => {
    deleteBatch.delete(docSnap.ref);
  });
  await deleteBatch.commit();

  // 2. Re-seed with fresh sample leads
  return await seedUserSampleLeads(userId);
}

/**
 * Get or initialize user profile and notification settings
 */
export async function getUserProfileDoc(userId: string): Promise<UserProfile | null> {
  if (!userId) return null;
  const userRef = doc(db, 'users', userId);
  const snap = await getDoc(userRef);
  if (snap.exists()) {
    return snap.data() as UserProfile;
  }
  return null;
}

/**
 * Save / update user profile settings
 */
export async function saveUserProfileDoc(userId: string, data: Partial<UserProfile>): Promise<void> {
  if (!userId) return;
  const userRef = doc(db, 'users', userId);
  await setDoc(userRef, data, { merge: true });
}
