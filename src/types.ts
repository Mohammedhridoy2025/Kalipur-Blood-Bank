export interface Donor {
  fullName: string;
  bloodGroup: string;
  phoneNumber: string;
  union: string;
  ward: string;
  village: string;
  lastDonationDate?: string;
  available: boolean;
  isBlocked: boolean;
  isVerified?: boolean;
  role: "donor" | "admin";
  createdAt?: string;
  updatedAt?: string;
  daysSinceDonation?: number | null;
  maskedPhoneNumber?: string;
}

export interface EmergencyRequest {
  id?: string;
  patientName: string;
  bloodGroup: string;
  hospital: string;
  location?: string;
  phoneNumber: string;
  neededDate: string;
  details?: string;
  status: "active" | "resolved";
  createdAt: string;
}

export interface SystemSettings {
  metaTitle: string;
  metaDescription: string;
  googleVerificationCode?: string;
  analyticsCode?: string;
  unions: string[];
  updatedAt?: string;
}

export interface AdminStats {
  totalDonors: number;
  blockedDonors: number;
  availableDonors: number;
  registeredToday: number;
  groupCounts: Record<string, number>;
}

export interface DonationLog {
  id: string;
  donorPhone: string;
  donorName: string;
  bloodGroup: string;
  donationDate: string;
  bagsCount: number;
  patientName: string;
  location: string;
  details?: string;
  createdAt?: string;
}
