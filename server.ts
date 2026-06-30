import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { initializeApp } from "firebase/app";
import {
  initializeFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  limit,
  setLogLevel,
} from "firebase/firestore";

// Read Firebase Config
// Local: uses firebase-applet-config.json
// Vercel/Production: uses FIREBASE_CONFIG env var (JSON string)
let firebaseConfig: any;

const firebaseConfigEnv = process.env.FIREBASE_CONFIG;
if (firebaseConfigEnv) {
  try {
    firebaseConfig = JSON.parse(firebaseConfigEnv);
  } catch (e) {
    console.error("Critical: FIREBASE_CONFIG is set but not valid JSON");
    process.exit(1);
  }
} else {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (!fs.existsSync(configPath)) {
    console.error("Critical: firebase-applet-config.json is missing AND FIREBASE_CONFIG env var is not set!");
    process.exit(1);
  }
  firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
}


// Initialize Firebase
const firebaseApp = initializeApp(firebaseConfig);
setLogLevel("error");

// Force long polling to avoid gRPC listen stream cancellations and permission flow interruptions in proxy environment
const db = initializeFirestore(firebaseApp, {
  experimentalForceLongPolling: true,
}, firebaseConfig.firestoreDatabaseId);

const DONORS_COL = "donors";
const EMERGENCY_COL = "emergency_requests";
const SETTINGS_COL = "system_settings";
const OTP_RESETS_COL = "otp_resets";
const PASSWORD_RESETS_COL = "password_resets";

export async function startServer(shouldListen = true) {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Password hashing utility using built-in crypto
  function hashPassword(password: string): string {
    return crypto.createHash("sha256").update(password).digest("hex");
  }

  // Check and seed default systems parameters
  async function ensureDefaultSettings() {
    try {
      const settingDocRef = doc(db, SETTINGS_COL, "default");
      const settingDoc = await getDoc(settingDocRef);
      if (!settingDoc.exists()) {
        await setDoc(settingDocRef, {
          metaTitle: "কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক - Homna Blood Bank",
          metaDescription: "হোমনা উপজেলা এবং এর আশেপাশের এলাকার রক্তদাতাদের একটি সুসংগঠিত ডাটাবেজ। রক্তদানে বাঁচবে প্রাণ, আপনার রক্তে হাসবে মুখ!",
          googleVerificationCode: "",
          analyticsCode: "",
          unions: [
            "হোমনা পৌরসভা",
            "মাথাভাঙ্গা",
            "ঘাগুটিয়া",
            "আছাদপুর",
            "চন্দনপুর",
            "ভাষানিয়া",
            "নিলখী",
            "ঘারমোড়া",
            "জয়পুর",
            "দুলালপুর",
            "আলগীরচর"
          ],
          updatedAt: new Date().toISOString()
        });
        console.log("Database successfully seeded with default union settings.");
      }
    } catch (e) {
      console.error("Failed to seed default settings:", e);
    }

    try {
      // Check and seed default admin user if not exists
      const adminDocRef = doc(db, DONORS_COL, "01912345678");
      const adminDoc = await getDoc(adminDocRef);
      if (!adminDoc.exists()) {
        await setDoc(adminDocRef, {
          fullName: "সুপার অ্যাডমিন (Super Admin)",
          bloodGroup: "O+",
          phoneNumber: "01912345678",
          union: "হোমনা পৌরসভা",
          ward: "১",
          village: "কালিপুর",
          lastDonationDate: "",
          password: hashPassword("admin123"),
          available: true,
          isBlocked: false,
          role: "admin",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        console.log("Database successfully seeded with default admin donor.");
      }
    } catch (e) {
      console.error("Failed to seed default admin donor:", e);
    }
  }
  await ensureDefaultSettings();

  // Helper: auto-update availability if last donation was more than 3 months (90 days) ago
  function checkEligibility(donor: any): { isEligible: boolean; daysSinceDonation: number | null } {
    if (!donor.lastDonationDate) {
      return { isEligible: true, daysSinceDonation: null };
    }
    const lastDate = new Date(donor.lastDonationDate);
    const currentDate = new Date();
    const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return {
      isEligible: diffDays >= 90,
      daysSinceDonation: diffDays
    };
  }

  // --- API ROUTES ---

  // 1. Web Settings & SEO Metadata
  app.get("/api/settings", async (req, res) => {
    try {
      const docRef = doc(db, SETTINGS_COL, "default");
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        res.json(snap.data());
      } else {
        res.status(404).json({ error: "Settings not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const { metaTitle, metaDescription, googleVerificationCode, analyticsCode, unions } = req.body;
      const docRef = doc(db, SETTINGS_COL, "default");
      await setDoc(docRef, {
        metaTitle: metaTitle || "কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক",
        metaDescription: metaDescription || "",
        googleVerificationCode: googleVerificationCode || "",
        analyticsCode: analyticsCode || "",
        unions: unions || [],
        updatedAt: new Date().toISOString()
      }, { merge: true });
      res.json({ success: true, message: "Settings updated successfully" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 2. Register Donor
  app.post("/api/register", async (req, res) => {
    try {
      const { fullName, bloodGroup, phoneNumber, union, ward, village, lastDonationDate, password } = req.body;

      if (!fullName || !bloodGroup || !phoneNumber || !union || !ward || !village || !password) {
        return res.status(400).json({ error: "All required fields must be provided" });
      }

      // Check if donor with phone number already exists
      const donorDocRef = doc(db, DONORS_COL, phoneNumber);
      const existingDonor = await getDoc(donorDocRef);
      if (existingDonor.exists()) {
        return res.status(400).json({ error: "এই মোবাইল নম্বরটি দিয়ে ইতোমধ্যে রেজিস্ট্রেশন করা হয়েছে" });
      }

      const eligibility = checkEligibility({ lastDonationDate });
      const isAvailable = lastDonationDate ? eligibility.isEligible : true;

      const newDonor = {
        fullName,
        bloodGroup,
        phoneNumber,
        union,
        ward,
        village,
        lastDonationDate: lastDonationDate || "",
        password: hashPassword(password),
        available: isAvailable,
        isBlocked: false,
        isVerified: false,
        role: "donor",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await setDoc(donorDocRef, newDonor);
      
      const { password: _, ...secureProfile } = newDonor;
      res.json({ success: true, user: secureProfile });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Expose Firebase config for client-side Firebase Phone Auth
  app.get("/api/firebase-config", (req, res) => {
    try {
      res.json({
        apiKey: firebaseConfig.apiKey || "",
        authDomain: firebaseConfig.authDomain || "",
        projectId: firebaseConfig.projectId || "",
        storageBucket: firebaseConfig.storageBucket || "",
        messagingSenderId: firebaseConfig.messagingSenderId || "",
        appId: firebaseConfig.appId || ""
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 3. Login
  app.post("/api/login", async (req, res) => {
    try {
      const { phoneNumber, password } = req.body;
      if (!phoneNumber || !password) {
        return res.status(400).json({ error: "মোবাইল নম্বর এবং পাসওয়ার্ড প্রদান করুন" });
      }

      const donorDocRef = doc(db, DONORS_COL, phoneNumber);
      const donorSnap = await getDoc(donorDocRef);

      if (!donorSnap.exists()) {
        return res.status(400).json({ error: "মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়" });
      }

      const donorData = donorSnap.data();

      if (donorData.isBlocked) {
        return res.status(403).json({ error: "আপনার অ্যাকাউন্টটি সাময়িকভাবে ব্লক করা হয়েছে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।" });
      }

      if (hashPassword(password) !== donorData.password) {
        return res.status(400).json({ error: "মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়" });
      }

      const { password: _, ...secureProfile } = donorData;
      res.json({ success: true, user: secureProfile });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 3a. New Forgot Password - Request from Chatbot
  app.post("/api/forgot-password/request", async (req, res) => {
    try {
      const { phoneNumber } = req.body;
      if (!phoneNumber) {
        return res.status(400).json({ error: "মোবাইল নম্বরটি প্রদান করা আবশ্যক।" });
      }

      const rawPhone = phoneNumber.trim().replace(/\s+/g, "");

      // Verify that this donor exists
      const donorDocRef = doc(db, DONORS_COL, rawPhone);
      const donorSnap = await getDoc(donorDocRef);
      if (!donorSnap.exists()) {
        return res.status(444).json({ error: "এই মোবাইল নম্বর দিয়ে কোনো ডোনার বা কো-অর্ডিনেটর নিবন্ধিত নেই।" });
      }

      const donorData = donorSnap.data();
      if (donorData.isBlocked) {
        return res.status(403).json({ error: "আপনার অ্যাকাউন্টটি ব্লক করা রয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।" });
      }

      // Add reset request in password_resets collection
      const resetReqDocRef = doc(db, PASSWORD_RESETS_COL, rawPhone);
      await setDoc(resetReqDocRef, {
        phoneNumber: rawPhone,
        fullName: donorData.fullName,
        bloodGroup: donorData.bloodGroup,
        status: "pending",
        createdAt: new Date().toISOString()
      }, { merge: true });

      res.json({
        success: true,
        message: "আপনার পাসওয়ার্ড রিসেটের অনুরোধ সফলভাবে পাঠানো হয়েছে।"
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 3b. Admin API - List password resets
  app.get("/api/admin/password-resets", async (req, res) => {
    try {
      const collectionRef = collection(db, PASSWORD_RESETS_COL);
      const snap = await getDocs(collectionRef);
      const results: any[] = [];
      snap.forEach((doc) => {
        results.push({ id: doc.id, ...doc.data() });
      });

      // Sort by createdAt descending
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json(results);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 3c. Admin API - Approve/Reset user's password to default '123456'
  app.post("/api/admin/password-resets/:phoneNumber/reset", async (req, res) => {
    try {
      const { phoneNumber } = req.params;
      const rawPhone = phoneNumber.trim().replace(/\s+/g, "");

      const donorDocRef = doc(db, DONORS_COL, rawPhone);
      const donorSnap = await getDoc(donorDocRef);
      if (!donorSnap.exists()) {
        return res.status(404).json({ error: "ডোনার প্রোফাইল পাওয়া যায়নি।" });
      }

      // Reset password update to hashed "123456"
      await updateDoc(donorDocRef, {
        password: hashPassword("123456"),
        updatedAt: new Date().toISOString()
      });

      // Update state in password resets requests
      const resetDocRef = doc(db, PASSWORD_RESETS_COL, rawPhone);
      const resetSnap = await getDoc(resetDocRef);
      if (resetSnap.exists()) {
        await updateDoc(resetDocRef, {
          status: "resolved",
          resolvedAt: new Date().toISOString()
        });
      }

      res.json({
        success: true,
        message: "পাসওয়ার্ড সফলভাবে ডিফল্ট (123456) করে দেওয়া হয়েছে।"
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 3d. Admin API - Delete reset request records
  app.delete("/api/admin/password-resets/:phoneNumber", async (req, res) => {
    try {
      const { phoneNumber } = req.params;
      const rawPhone = phoneNumber.trim().replace(/\s+/g, "");

      const resetDocRef = doc(db, PASSWORD_RESETS_COL, rawPhone);
      await deleteDoc(resetDocRef);

      res.json({ success: true, message: "অনুরোধটি সফলভাবে মুছে ফেলা হয়েছে।" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 4. Update Profile
  app.post("/api/donor/update", async (req, res) => {
    try {
      const { phoneNumber, newPhoneNumber, fullName, bloodGroup, union, ward, village, lastDonationDate, password, available } = req.body;

      if (!phoneNumber) {
        return res.status(400).json({ error: "Missing identity reference" });
      }

      const donorDocRef = doc(db, DONORS_COL, phoneNumber);
      const donorSnap = await getDoc(donorDocRef);
      if (!donorSnap.exists()) {
        return res.status(404).json({ error: "Donor profile not found" });
      }

      const existingData = donorSnap.data();
      const targetNewPhone = newPhoneNumber ? newPhoneNumber.trim().replace(/\s+/g, "") : phoneNumber;

      // If phone number is changing
      if (targetNewPhone !== phoneNumber) {
        // Validate Bangladeshi mobile number
        if (!/^01[3-9]\d{8}$/.test(targetNewPhone)) {
          return res.status(400).json({ error: "সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)!" });
        }
        
        // Uniqueness check
        const newDocRef = doc(db, DONORS_COL, targetNewPhone);
        const newSnap = await getDoc(newDocRef);
        if (newSnap.exists()) {
          return res.status(400).json({ error: "এই মোবাইল নম্বরটি ইতোমধ্যে অন্য একজন দাতা ব্যবহার করছেন!" });
        }

        const updates: any = {
          ...existingData,
          phoneNumber: targetNewPhone,
          updatedAt: new Date().toISOString()
        };

        if (fullName) updates.fullName = fullName;
        if (bloodGroup) updates.bloodGroup = bloodGroup;
        if (union) updates.union = union;
        if (ward) updates.ward = ward;
        if (village) updates.village = village;
        if (lastDonationDate !== undefined) updates.lastDonationDate = lastDonationDate;
        if (available !== undefined) updates.available = available;
        if (password) updates.password = hashPassword(password);

        await setDoc(newDocRef, updates);
        await deleteDoc(donorDocRef);

        // Update donation logs
        const logsRef = collection(db, "donation_logs");
        const logSnap = await getDocs(logsRef);
        logSnap.forEach(async (logDoc) => {
          if (logDoc.data().donorPhone === phoneNumber) {
            await updateDoc(doc(db, "donation_logs", logDoc.id), { donorPhone: targetNewPhone });
          }
        });

        const { password: _, ...secureProfile } = updates;
        return res.json({ success: true, user: secureProfile });
      }

      // No phone number change, do standard update
      const updates: any = {
        updatedAt: new Date().toISOString()
      };

      if (fullName) updates.fullName = fullName;
      if (bloodGroup) updates.bloodGroup = bloodGroup;
      if (union) updates.union = union;
      if (ward) updates.ward = ward;
      if (village) updates.village = village;
      if (lastDonationDate !== undefined) updates.lastDonationDate = lastDonationDate;
      if (available !== undefined) updates.available = available;
      if (password) updates.password = hashPassword(password);

      await updateDoc(donorDocRef, updates);

      const finalSnap = await getDoc(donorDocRef);
      const { password: _, ...secureProfile } = finalSnap.data()!;
      res.json({ success: true, user: secureProfile });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 5. Public Search & Filtering (with phone protection)
  app.get("/api/donors", async (req, res) => {
    try {
      const { bloodGroup, bloodGroups, union, unions, ward, wards, search, available } = req.query;

      const donorsRef = collection(db, DONORS_COL);
      const snap = await getDocs(donorsRef);
      let results: any[] = [];

      snap.forEach((doc) => {
        const data = doc.data();
        if (!data.isBlocked) {
          results.push(data);
        }
      });

      // 1. Filter Blood Groups (support singular bloodGroup and comma-separated/array bloodGroups)
      let targetBloodGroups: string[] = [];
      if (bloodGroup) {
        targetBloodGroups.push((bloodGroup as string).toLowerCase());
      }
      if (bloodGroups) {
        if (Array.isArray(bloodGroups)) {
          targetBloodGroups.push(...bloodGroups.map(bg => (bg as string).toLowerCase()));
        } else {
          targetBloodGroups.push(...(bloodGroups as string).split(",").map(bg => bg.trim().toLowerCase()));
        }
      }
      // Remove any empty values
      targetBloodGroups = targetBloodGroups.filter(Boolean);

      if (targetBloodGroups.length > 0) {
        results = results.filter((d) => 
          targetBloodGroups.includes(d.bloodGroup.toLowerCase())
        );
      }

      // 2. Filter Unions (support singular union and comma-separated/array unions)
      let targetUnions: string[] = [];
      if (union) {
        targetUnions.push((union as string).toLowerCase());
      }
      if (unions) {
        if (Array.isArray(unions)) {
          targetUnions.push(...unions.map(u => (u as string).toLowerCase()));
        } else {
          targetUnions.push(...(unions as string).split(",").map(u => u.trim().toLowerCase()));
        }
      }
      targetUnions = targetUnions.filter(Boolean);

      if (targetUnions.length > 0) {
        results = results.filter((d) => 
          targetUnions.includes(d.union.toLowerCase())
        );
      }

      // 3. Filter Wards (support singular ward and comma-separated/array wards)
      let targetWards: string[] = [];
      if (ward) {
        targetWards.push(ward.toString());
      }
      if (wards) {
        if (Array.isArray(wards)) {
          targetWards.push(...wards.map(w => w.toString()));
        } else {
          targetWards.push(...(wards as string).split(",").map(w => w.trim().toString()));
        }
      }
      targetWards = targetWards.filter(Boolean);

      if (targetWards.length > 0) {
        results = results.filter((d) => 
          targetWards.includes(d.ward.toString())
        );
      }

      // 4. Live search by name / village
      if (search) {
        const q = (search as string).toLowerCase();
        results = results.filter(
          (d) => d.fullName.toLowerCase().includes(q) || d.village.toLowerCase().includes(q)
        );
      }

      // Safe mask and dynamic availability calculations (3-month threshold)
      let sanitizedResults = results.map((donor) => {
        const eligibility = checkEligibility(donor);
        const { password: _, ...secureProfile } = donor;
        
        // If last donation was >90 days, we auto-qualify them as active available.
        const livesEligible = eligibility.isEligible;

        const computedAvailable = donor.lastDonationDate 
          ? (donor.available || livesEligible) 
          : donor.available;

        return {
          ...secureProfile,
          available: computedAvailable,
          daysSinceDonation: eligibility.daysSinceDonation,
          // Mask phone number for public scraping immunity
          maskedPhoneNumber: donor.phoneNumber.substring(0, 5) + "******" + donor.phoneNumber.substring(11)
        };
      });

      // 5. Filter by Availability (derived after auto-eligibility check)
      if (available === "true") {
        sanitizedResults = sanitizedResults.filter(d => d.available === true);
      } else if (available === "false") {
        sanitizedResults = sanitizedResults.filter(d => d.available === false);
      }

      res.json(sanitizedResults);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 6. Reveal Phone Number (Interactive "View Number" anti-bot validation)
  app.get("/api/donors/:phoneNumber/reveal", async (req, res) => {
    try {
      const { phoneNumber } = req.params;
      const donorDocRef = doc(db, DONORS_COL, phoneNumber);
      const snap = await getDoc(donorDocRef);
      if (snap.exists()) {
        const data = snap.data();
        if (data.isBlocked) {
          return res.status(403).json({ error: "দাতার প্রোফাইলটি ব্লক করা রয়েছে" });
        }
        res.json({ phoneNumber: data.phoneNumber });
      } else {
        res.status(404).json({ error: "Donor profile not found" });
      }
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 7. Emergency Requests (Publicly read, created by donors or admins)
  app.get("/api/emergency-requests", async (req, res) => {
    try {
      const colRef = collection(db, EMERGENCY_COL);
      const snap = await getDocs(colRef);
      const list: any[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        list.push({ id: doc.id, ...d });
      });
      // Sort by creation date descending
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/emergency-requests", async (req, res) => {
    try {
      const { patientName, bloodGroup, hospital, location, phoneNumber, neededDate, details } = req.body;
      if (!patientName || !bloodGroup || !hospital || !phoneNumber || !neededDate) {
        return res.status(400).json({ error: "আবশ্যকীয় তথ্যগুলো পূরণ করুন" });
      }

      const requestDoc = {
        patientName,
        bloodGroup,
        hospital,
        location: location || "",
        phoneNumber,
        neededDate,
        details: details || "",
        status: "active",
        createdAt: new Date().toISOString()
      };

      const docRef = doc(collection(db, EMERGENCY_COL));
      await setDoc(docRef, requestDoc);
      res.json({ success: true, id: docRef.id, ...requestDoc });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/emergency-requests/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const docRef = doc(db, EMERGENCY_COL, id);
      await deleteDoc(docRef);
      res.json({ success: true, message: "Emergency request successfully deleted" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 8. Admin Management & Dashboard stats
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const donorsRef = collection(db, DONORS_COL);
      const snap = await getDocs(donorsRef);
      const list: any[] = [];
      snap.forEach((doc) => list.push(doc.data()));

      const totalDonors = list.length;
      const blockedDonors = list.filter(d => d.isBlocked).length;
      const availableDonors = list.filter(d => {
        const eligibility = checkEligibility(d);
        const autoAvailable = d.lastDonationDate ? (d.available || eligibility.isEligible) : d.available;
        return !d.isBlocked && autoAvailable;
      }).length;

      // Group Counts
      const groupCounts: Record<string, number> = {
        "A+": 0, "A-": 0, "B+": 0, "B-": 0, "AB+": 0, "AB-": 0, "O+": 0, "O-": 0
      };
      list.forEach(d => {
        const group = d.bloodGroup.toUpperCase();
        if (groupCounts[group] !== undefined) {
          groupCounts[group]++;
        }
      });

      // Daily registered count (today in local format)
      const todayStr = new Date().toISOString().substring(0, 10);
      const registeredToday = list.filter(d => d.createdAt && d.createdAt.substring(0, 10) === todayStr).length;

      res.json({
        totalDonors,
        blockedDonors,
        availableDonors,
        registeredToday,
        groupCounts
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Admin gets all donors with dynamic unmasked stats
  app.get("/api/admin/donors", async (req, res) => {
    try {
      const donorsRef = collection(db, DONORS_COL);
      const snap = await getDocs(donorsRef);
      const list: any[] = [];
      snap.forEach((doc) => {
        const d = doc.data();
        const eligibility = checkEligibility(d);
        const { password: _, ...secureProfile } = d;
        const livesEligible = eligibility.isEligible;
        const computedAvailable = d.lastDonationDate ? (d.available || livesEligible) : d.available;
        list.push({
          ...secureProfile,
          available: computedAvailable,
          daysSinceDonation: eligibility.daysSinceDonation
        });
      });
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Admin edits single donor
  app.put("/api/admin/donors/:phoneNumber", async (req, res) => {
    try {
      const { phoneNumber } = req.params;
      const updates = req.body;
      const docRef = doc(db, DONORS_COL, phoneNumber);

      const currentSnap = await getDoc(docRef);
      if (!currentSnap.exists()) {
        return res.status(404).json({ error: "Donor profile not found" });
      }

      const existingData = currentSnap.data();
      const targetNewPhone = updates.phoneNumber ? updates.phoneNumber.trim().replace(/\s+/g, "") : phoneNumber;

      // If phone number is changing
      if (targetNewPhone !== phoneNumber) {
        // Validate Bangladeshi mobile number
        if (!/^01[3-9]\d{8}$/.test(targetNewPhone)) {
          return res.status(400).json({ error: "সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)!" });
        }
        
        // Uniqueness check
        const newDocRef = doc(db, DONORS_COL, targetNewPhone);
        const newSnap = await getDoc(newDocRef);
        if (newSnap.exists()) {
          return res.status(400).json({ error: "এই মোবাইল নম্বরটি ইতোমধ্যে অন্য একজন দাতা ব্যবহার করছেন!" });
        }

        const mergedFields = {
          ...existingData,
          ...updates,
          phoneNumber: targetNewPhone,
          updatedAt: new Date().toISOString()
        };

        await setDoc(newDocRef, mergedFields);
        await deleteDoc(docRef);

        // Update donation logs
        const logsRef = collection(db, "donation_logs");
        const logSnap = await getDocs(logsRef);
        logSnap.forEach(async (logDoc) => {
          if (logDoc.data().donorPhone === phoneNumber) {
            await updateDoc(doc(db, "donation_logs", logDoc.id), { donorPhone: targetNewPhone });
          }
        });

        // Update password resets if any
        const resetRef = doc(db, "password_resets", phoneNumber);
        const resetSnap = await getDoc(resetRef);
        if (resetSnap.exists()) {
          const resetData = resetSnap.data();
          await setDoc(doc(db, "password_resets", targetNewPhone), { ...resetData, phoneNumber: targetNewPhone });
          await deleteDoc(resetRef);
        }

        return res.json({ success: true, message: "Donor updated and phone number changed successfully", user: mergedFields });
      }

      // No phone number change, do standard update
      await updateDoc(docRef, {
        fullName: updates.fullName || existingData.fullName,
        bloodGroup: updates.bloodGroup || existingData.bloodGroup,
        union: updates.union || existingData.union,
        ward: updates.ward || existingData.ward,
        village: updates.village || existingData.village,
        lastDonationDate: updates.lastDonationDate !== undefined ? updates.lastDonationDate : existingData.lastDonationDate,
        available: updates.available !== undefined ? updates.available : existingData.available,
        isBlocked: updates.isBlocked !== undefined ? updates.isBlocked : existingData.isBlocked,
        isVerified: updates.isVerified !== undefined ? updates.isVerified : existingData.isVerified,
        role: updates.role || existingData.role,
        updatedAt: new Date().toISOString()
      });

      res.json({ success: true, message: "Donor updated successfully" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/admin/donors/:phoneNumber", async (req, res) => {
    try {
      const { phoneNumber } = req.params;
      const docRef = doc(db, DONORS_COL, phoneNumber);
      await deleteDoc(docRef);
      res.json({ success: true, message: "Donor successfully deleted" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Bulk creation of blood donors
  app.post("/api/admin/donors/bulk", async (req, res) => {
    try {
      const { donors } = req.body;
      if (!donors || !Array.isArray(donors)) {
        return res.status(400).json({ error: "রক্তদাতাদের সঠিক তালিকা প্রদান করুন" });
      }

      const results = {
        successCount: 0,
        errors: [] as string[]
      };

      for (const donor of donors) {
        const { fullName, bloodGroup, phoneNumber, union, ward, village, lastDonationDate, password } = donor;
        if (!fullName || !bloodGroup || !phoneNumber || !union || !ward || !village) {
          results.errors.push(`${fullName || 'বেনামী'}: আবশ্যকীয় তথ্য প্রদান সয়মপূর্ণ নয়`);
          continue;
        }

        // Clean phone number from leading whitespaces
        const cleanPhone = phoneNumber.toString().trim();
        const phoneRegex = /^(01[3-9]\d{8})$/;
        if (!phoneRegex.test(cleanPhone)) {
          results.errors.push(`নাম "${fullName}" (মোবাইল নম্বর ${cleanPhone}): সঠিক ১১-সংখ্যার নম্বর নয়`);
          continue;
        }

        try {
          const donorDocRef = doc(db, DONORS_COL, cleanPhone);
          const existingDonor = await getDoc(donorDocRef);
          if (existingDonor.exists()) {
            results.errors.push(`মোবাইল নম্বর ${cleanPhone}: এই নম্বরটি দিয়ে ইতোমধ্যে জনৈক রক্তদাতা নিবন্ধিত রয়েছেন`);
            continue;
          }

          const defaultPass = password ? password.toString() : "123456";
          const newDoc = {
            fullName,
            bloodGroup,
            phoneNumber: cleanPhone,
            union,
            ward: ward.toString(),
            village,
            lastDonationDate: lastDonationDate || "",
            password: hashPassword(defaultPass),
            available: lastDonationDate ? checkEligibility({ lastDonationDate }).isEligible : true,
            isBlocked: false,
            isVerified: donor.isVerified !== undefined ? donor.isVerified : false,
            role: "donor",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          await setDoc(donorDocRef, newDoc);
          results.successCount++;
        } catch (innerErr: any) {
          results.errors.push(`নাম "${fullName}" (${cleanPhone}): সংরক্ষণ করার সময় ত্রুটি ঘটেছে (${innerErr.message})`);
        }
      }

      res.json({
        success: true,
        successCount: results.successCount,
        errors: results.errors
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // 9. Donation Logs & Records
  app.post("/api/admin/donation-logs", async (req, res) => {
    try {
      const { donorPhone, donationDate, bagsCount, patientName, location, details } = req.body;
      if (!donorPhone || !donationDate) {
        return res.status(400).json({ error: "রক্তদাতার মোবাইল নম্বর ও রক্তদানের তারিখ অবশ্যই প্রদান করতে হবে।" });
      }

      const donorDocRef = doc(db, DONORS_COL, donorPhone);
      const donorSnap = await getDoc(donorDocRef);
      if (!donorSnap.exists()) {
        return res.status(404).json({ error: "প্রদত্ত মোবাইল নম্বরের কোনো রক্তদাতা খুঁজে পাওয়া যায়নি।" });
      }
      const donorData = donorSnap.data();

      const logId = doc(collection(db, "donation_logs")).id;
      const logDocRef = doc(db, "donation_logs", logId);
      const logData = {
        id: logId,
        donorPhone,
        donorName: donorData.fullName,
        bloodGroup: donorData.bloodGroup,
        donationDate,
        bagsCount: Number(bagsCount) || 1,
        patientName: patientName || "",
        location: location || "",
        details: details || "",
        createdAt: new Date().toISOString()
      };
      await setDoc(logDocRef, logData);

      const currentLastDonation = donorData.lastDonationDate || "";
      if (donationDate >= currentLastDonation) {
        await updateDoc(donorDocRef, {
          lastDonationDate: donationDate,
          available: false,
          updatedAt: new Date().toISOString()
        });
      }

      res.json({ success: true, message: "রক্তদান লগ সফলভাবে যুক্ত করা হয়েছে।", data: logData });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/admin/donation-logs", async (req, res) => {
    try {
      const logsRef = collection(db, "donation_logs");
      const snap = await getDocs(logsRef);
      const list: any[] = [];
      snap.forEach((doc) => {
        list.push(doc.data());
      });
      list.sort((a, b) => b.donationDate.localeCompare(a.donationDate));
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/admin/donation-logs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const docRef = doc(db, "donation_logs", id);
      await deleteDoc(docRef);
      res.json({ success: true, message: "রক্তদান রেকর্ড সম্পন্নভাবে মুছে ফেলা হয়েছে।" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/donation-logs/:phoneNumber", async (req, res) => {
    try {
      const { phoneNumber } = req.params;
      const logsRef = collection(db, "donation_logs");
      const snap = await getDocs(logsRef);
      const list: any[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        if (data.donorPhone === phoneNumber) {
          list.push(data);
        }
      });
      list.sort((a, b) => b.donationDate.localeCompare(a.donationDate));
      res.json(list);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // AI Assistant Grounding - provides QA on blood donation parameters and quick calculations
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message } = req.body;
      if (!message) {
        return res.status(400).json({ error: "বার্তা প্রদান করুন" });
      }

      const donorsRef = collection(db, DONORS_COL);
      const snap = await getDocs(donorsRef);
      const count = snap.size;

      // Simulated local intelligence or automated rules to answer common questions in Bengali
      let response = `কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংকে আপনাকে স্বাগতম। আপনি কি জানেন আমাদের ডেটাবেজে বর্তমানে মোট ${count} জন রক্তদাতা নিবন্ধিত আছেন? রক্তদানে কোন সাহায্যের প্রয়োজন হলে দয়া করে জানাতে পারেন।`;

      const msg = message.toLowerCase();
      if (msg.includes("রক্তদানের উপকারিতা") || msg.includes("উপকারিতা") || msg.includes("benefit")) {
        response = `রক্তদানের অনেক চমৎকার স্বাস্থ্য উপকারিতা রয়েছে:\n১. রক্ত প্রবাহ সচল রাখে ও হৃদরোগের ঝুঁকি কমায়।\n২. দেহে নতুন রক্তকণিকা (Red Blood Cells) তৈরির প্রক্রিয়া তরান্বিত হয়।\n৩. দেহের ক্ষতিকর কোলেস্টেরল মাত্রা কমাতে সাহায্য করে।\n৪. রক্তদানের পূর্বে বিনামূল্যে স্বাস্থ্য পরীক্ষা ও রক্তের গ্রুপ জানা যায়।\n৫. সবচেয়ে বড় কথা, আপনার মূল্যবান রক্ত একটি মুমূর্ষু মানুষের জীবন বাঁচাতে পারে!`;
      } else if (msg.includes("কারা রক্ত দিতে পারবে") || msg.includes("যোগ্যতা") || msg.includes("eligibility")) {
        response = `রক্তদানের কিছু সাধারণ নির্দেশিকা ও যোগ্যতা:\n১. বয়স ১৮ থেকে ৬০ বছরের মধ্যে হতে হবে।\n২. ওজন কমপক্ষে ৪৫ কেজি বা ৪৭ কেজির উপর হওয়া ভালো।\n৩. রক্তচাপ এবং শরীরের তাপমাত্রা স্বাভাবিক থাকতে হবে।\n৪. কোনো জটিল রোগ যেমন জন্ডিস, ম্যালেরিয়া বা হৃদরোগ না থাকলে।\n৫. নারীদের ক্ষেত্রে গর্ভাবস্থা বা পিরিয়ডের সময় ব্যতীত।\n৬. সর্বশেষ রক্তদানের পর কমপক্ষে ৩ মাস বা ৯০ দিন অতিবাহিত হতে হবে।`;
      } else if (msg.includes("৩ মাস") || msg.includes("কতদিন পর পর") || msg.includes("frequency")) {
        response = `একজন সুস্থ মানুষ প্রতি ৩ মাস (৯০ দিন) পর পর নিরাপদে রক্তদান করতে পারেন। আমাদের কালিপুর ব্লাড ব্যাংক সফটওয়্যারে ডোনার বা অ্যাডমিন যখনই 'সর্বশেষ রক্তদানের তারিখ' আপডেট করে, ৩ মাস সম্পন্ন হওয়া মাত্রই সিস্টেম থেকে ডোনার ড্যাশবোর্ডে স্ট্যাটাস অটোমেটিক 'রক্ত দিতে প্রস্তুত (Available)' করে দেওয়া হয়!`;
      } else if (msg.includes("হেল্প") || msg.includes("সাহায্য") || msg.includes("help") || msg.includes("নিয়ম")) {
        response = `আমাদের অ্যাপ-ওয়েবসাইটের প্রধান সুবিধাগুলো নিম্নরূপ:\n- **হোমপেজ**: রক্তের গ্রুপ সিলেক্ট করে হোমনা উপজেলার নির্দিষ্ট ইউনিয়ন ও ওয়ার্ড ভিত্তিতে সার্চ করতে পারবেন।\n- **রেজিস্ট্রেশন**: একজন রক্তদাতা হিসেবে খুব সহজে আপনার মোবাইল নাম্বার ও পাসওয়ার্ড দিয়ে সাইন-আপ করতে পারবেন।\n- **ডোনার প্রোফাইল**: নিজের কাজের ধরণ ও লাস্ট ডোনেশন ডেট আপডেট করতে পারবেন।\n- **জরুরি নোটিশ**: কোনো রোগীর ব্লাড প্রয়োজন হলে জরুরি রিকোয়েস্ট তৈরি করতে পারবেন।\n- **অ্যাডমিন প্যানেল**: অনুমোদিত অ্যাডমিন কাইন্ডলি নির্দিষ্ট পাসওয়ার্ড ও ফোন নম্বর দিয়ে লগইন করে সম্পূর্ণ ডোনার ম্যানেজ করতে পারবেন।`;
      }

      res.json({ reply: response });
    } catch (e: any) {
      res.status(500).json({ reply: "দুঃখিত, এই মুহূর্তে আমি প্রশ্নের উত্তর দিতে পারছি না। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।" });
    }
  });


  // --- SITEMAP & ROBOTS.TXT FOR SEARCH ENGINES ---
  app.get("/sitemap.xml", async (req, res) => {
    try {
      const host = req.get("host");
      const protocol = req.protocol;
      const baseUrl = `${protocol}://${host}`;

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;

      res.header("Content-Type", "application/xml");
      res.send(sitemap);
    } catch (e: any) {
      res.status(500).send("Error generating sitemap");
    }
  });

  app.get("/robots.txt", (req, res) => {
    const host = req.get("host");
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;
    
    const robots = `User-agent: *
Allow: /

Sitemap: ${baseUrl}/sitemap.xml`;
    
    res.header("Content-Type", "text/plain");
    res.send(robots);
  });


  // --- VITE MIDDLEWARE OR STATIC SERVER ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve other static files normally
    app.use(express.static(distPath, { index: false }));
    
    // For index.html or fallback, fetch settings and inject SEO dynamically
    app.get("*", async (req, res) => {
      try {
        const indexPath = path.join(distPath, "index.html");
        if (!fs.existsSync(indexPath)) {
          return res.status(404).send("Application build not found");
        }
        
        let html = fs.readFileSync(indexPath, "utf8");

        // Fetch live SEO and metadata from Firestore
        const settingsRef = doc(db, SETTINGS_COL, "default");
        const settingsSnap = await getDoc(settingsRef);

        let title = "কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক - Homna Blood Bank";
        let description = "হোমনা উপজেলা এবং এর আশেপাশের এলাকার রক্তদাতাদের একটি সুসংগঠিত ডাটাবেজ। রক্তদানে বাঁচবে প্রাণ, আপনার রক্তে হাসবে মুখ!";
        let googleVerificationCode = "";
        let analyticsCode = "";

        if (settingsSnap.exists()) {
          const s = settingsSnap.data();
          if (s.metaTitle) title = s.metaTitle;
          if (s.metaDescription) description = s.metaDescription;
          if (s.googleVerificationCode) googleVerificationCode = s.googleVerificationCode;
          if (s.analyticsCode) analyticsCode = s.analyticsCode;
        }

        const hostUrl = req.protocol + "://" + req.get("host") + req.originalUrl;

        // Perform server-side search engine substitutions
        html = html.replace("<title>কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক</title>", `<title>${title}</title>`);
        
        // Dynamically inject Open Graph properties, canonical, description and verification code
        let injectedMeta = `
    <!-- Live SEO Server Injection -->
    <meta name="description" content="${description}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${hostUrl}" />
    <link rel="canonical" href="${hostUrl}" />
        `;

        if (googleVerificationCode) {
          html = html.replace(`id="gsc-meta"`, `id="gsc-meta" content="${googleVerificationCode}"`);
        }

        if (analyticsCode) {
          injectedMeta += `
    <!-- Global site tag (gtag.js) - Google Analytics -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${analyticsCode}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${analyticsCode}');
    </script>
          `;
        }

        html = html.replace("</head>", `${injectedMeta}\n  </head>`);

        res.send(html);
      } catch (err) {
        console.error("Error inject-serving index.html in production fallback:", err);
        res.sendFile(path.join(distPath, "index.html"));
      }
    });
  }

  if (shouldListen) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running at http://0.0.0.0:${PORT}`);
    });
  }
  return app;
}

if (!process.env.VERCEL) {
  startServer(true).catch(console.error);
}
