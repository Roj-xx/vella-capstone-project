export const milestoneAwaiting = [
  { id: "maria-santos", name: "Maria Santos", level: 7, progress: "8 of 8", verifiedDonations: 8, date: "May 19, 2026" },
  { id: "ramon-villanueva", name: "Ramon Villanueva", level: 7, progress: "8 of 8", verifiedDonations: 8, date: "May 25, 2026" },
  { id: "teresa-lim", name: "Teresa Lim", level: 6, progress: "8 of 8", verifiedDonations: 8, date: "May 19, 2026" },
];

export const milestoneVerified = [
  { id: "jose-dela-cruz", name: "Jose Dela Cruz", level: 6, progress: "8 of 8", verifiedDonations: 8, date: "May 14, 2026" },
  { id: "ana-reyes", name: "Ana Reyes", level: 5, progress: "8 of 8", verifiedDonations: 8, date: "May 08, 2026" },
  { id: "carlo-mendoza", name: "Carlo Mendoza", level: 4, progress: "8 of 8", verifiedDonations: 8, date: "April 27, 2026" },
];

// TODO: replace with real donation-history data when the Rewards API is available.
const mariaDonationHistory = [
  { id: "maria-donation-8", date: "2026-05-19", type: "donation_drive", title: "Provincial Blood Donation Drive", location: "Boac Gymnasium", municipality: "Boac", verifiedByRole: "PHO Admin", sequenceNo: 8 },
  { id: "maria-donation-7", date: "2026-02-10", type: "blood_request", title: "Blood Request #BR-2026-014", location: "Marinduque Provincial Hospital", municipality: "Boac", verifiedByRole: "Hospital Staff", sequenceNo: 7 },
  { id: "maria-donation-6", date: "2025-11-12", type: "donation_drive", title: "Bayanihan Blood Drive", location: "Gasan Town Plaza", municipality: "Gasan", verifiedByRole: "PHO Admin", sequenceNo: 6 },
  { id: "maria-donation-5", date: "2025-07-18", type: "donation_drive", title: "Summer Lifesavers Blood Drive", location: "Boac Municipal Hall", municipality: "Boac", verifiedByRole: "PHO Admin", sequenceNo: 5 },
  { id: "maria-donation-4", date: "2025-03-05", type: "blood_request", title: "Blood Request #BR-2025-006", location: "Marinduque Provincial Hospital", municipality: "Boac", verifiedByRole: "Hospital Staff", sequenceNo: 4 },
  { id: "maria-donation-3", date: "2024-09-22", type: "donation_drive", title: "Marinduque Community Blood Drive", location: "Gasan Sports Complex", municipality: "Gasan", verifiedByRole: "PHO Admin", sequenceNo: 3 },
  { id: "maria-donation-2", date: "2024-04-14", type: "blood_request", title: "Blood Request #BR-2024-003", location: "Boac District Hospital", municipality: "Boac", verifiedByRole: "Hospital Staff", sequenceNo: 2 },
  { id: "maria-donation-1", date: "2024-01-07", type: "donation_drive", title: "New Year Blood Donation Drive", location: "Boac Gymnasium", municipality: "Boac", verifiedByRole: "PHO Admin", sequenceNo: 1 },
];

// These shared mock events let every donor currently shown in the Gallooner
// tabs open a populated review timeline. Replace them with donor-specific API
// records when donation history becomes available.
const donorsWithHistory = [
  "maria-santos", "ramon-villanueva", "teresa-lim",
  "jose-dela-cruz", "ana-reyes", "carlo-mendoza",
];

export const donationHistory = donorsWithHistory.flatMap((donorId) =>
  mariaDonationHistory.map((record) => ({
    ...record,
    id: donorId === "maria-santos" ? record.id : `${donorId}-${record.sequenceNo}`,
    donorId,
  }))
);

// TODO: replace with event and Gallooner data from the recognition service.
export const recognitionEvent = {
  id: "national-blood-donor-month-2027",
  title: "National Blood Donor Month Recognition",
  startsAt: "2027-07-25T14:00:00",
  venue: "Marinduque Provincial Hospital Auditorium",
  rsvpDeadline: "2027-07-18",
};

export const initialGallooners = [
  { id: "jose-dela-cruz", name: "Jose Dela Cruz", level: 6, verifiedAt: "2026-05-14", invited: true, invitedAt: "2026-11-01T09:10:00", rsvpStatus: "accepted", respondedAt: "2026-11-03T10:45:00", reminderCount: 0, lastRemindedAt: null },
  { id: "ana-reyes", name: "Ana Reyes", level: 5, verifiedAt: "2026-05-08", invited: true, invitedAt: "2026-11-01T09:10:00", rsvpStatus: "accepted", respondedAt: "2026-11-04T14:20:00", reminderCount: 0, lastRemindedAt: null },
  { id: "carlo-mendoza", name: "Carlo Mendoza", level: 4, verifiedAt: "2026-04-27", invited: true, invitedAt: "2026-11-01T09:10:00", rsvpStatus: "accepted", respondedAt: "2026-11-05T08:05:00", reminderCount: 0, lastRemindedAt: null },
  { id: "daniel-reyes", name: "Daniel Reyes", level: 7, verifiedAt: "2026-04-19", invited: true, invitedAt: "2026-11-02T11:25:00", rsvpStatus: "accepted", respondedAt: "2026-11-06T16:10:00", reminderCount: 0, lastRemindedAt: null },
  { id: "irene-santos", name: "Irene Santos", level: 6, verifiedAt: "2026-04-07", invited: true, invitedAt: "2026-11-02T11:25:00", rsvpStatus: "accepted", respondedAt: "2026-11-08T09:35:00", reminderCount: 0, lastRemindedAt: null },
  { id: "rafael-lim", name: "Rafael Lim", level: 6, verifiedAt: "2026-03-22", invited: true, invitedAt: "2026-11-03T13:00:00", rsvpStatus: "accepted", respondedAt: "2026-11-09T12:00:00", reminderCount: 0, lastRemindedAt: null },
  { id: "sofia-cruz", name: "Sofia Cruz", level: 5, verifiedAt: "2026-03-11", invited: true, invitedAt: "2026-11-03T13:00:00", rsvpStatus: "accepted", respondedAt: "2026-11-11T17:40:00", reminderCount: 0, lastRemindedAt: null },
  { id: "mateo-garcia", name: "Mateo Garcia", level: 5, verifiedAt: "2026-02-16", invited: true, invitedAt: "2026-11-04T08:30:00", rsvpStatus: "accepted", respondedAt: "2026-11-13T10:15:00", reminderCount: 0, lastRemindedAt: null },
  { id: "luz-morales", name: "Luz Morales", level: 4, verifiedAt: "2026-02-03", invited: true, invitedAt: "2026-11-04T08:30:00", rsvpStatus: "accepted", respondedAt: "2026-11-15T15:25:00", reminderCount: 0, lastRemindedAt: null },
  { id: "isabel-flores", name: "Isabel Flores", level: 6, verifiedAt: "2026-01-29", invited: true, invitedAt: "2026-11-05T10:00:00", rsvpStatus: "declined", respondedAt: "2026-11-07T11:20:00", reminderCount: 0, lastRemindedAt: null },
  { id: "luis-mendoza", name: "Luis Mendoza", level: 5, verifiedAt: "2026-01-12", invited: true, invitedAt: "2026-11-05T10:00:00", rsvpStatus: "declined", respondedAt: "2026-11-12T13:50:00", reminderCount: 0, lastRemindedAt: null },
  { id: "emilio-garcia", name: "Emilio Garcia", level: 4, verifiedAt: "2025-12-18", invited: true, invitedAt: "2026-11-06T09:00:00", rsvpStatus: "no_response", respondedAt: null, reminderCount: 1, lastRemindedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() },
  { id: "rosa-villanueva", name: "Rosa Villanueva", level: 5, verifiedAt: "2025-12-02", invited: true, invitedAt: "2026-11-06T09:00:00", rsvpStatus: "no_response", respondedAt: null, reminderCount: 0, lastRemindedAt: null },
  { id: "nina-valdez", name: "Nina Valdez", level: 4, verifiedAt: "2025-11-20", invited: true, invitedAt: "2026-11-07T14:15:00", rsvpStatus: "no_response", respondedAt: null, reminderCount: 2, lastRemindedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
];

export const leaderboardData = {
  "Overall XP": {
    allTime: {
      podium: [
        { name: "SunnyDrop", xp: 933 }, { name: "RedRiver27", xp: 829 }, { name: "Maya_D", xp: 721 },
      ],
      ranks: [
        { rank: 4, name: "Ari_P", xp: 718, level: 6 }, { rank: 4, name: "Nico_C", xp: 718, level: 6 },
        { rank: 6, name: "Liza_M", xp: 690, level: 6 }, { rank: 7, name: "Dev_R", xp: 674, level: 6 },
        { rank: 8, name: "Tala_K", xp: 655, level: 5 },
      ],
    },
    monthly: {
      podium: [{ name: "SunnyDrop", xp: 233 }, { name: "Ari_P", xp: 189 }, { name: "Maya_D", xp: 171 }],
      ranks: [
        { rank: 4, name: "RedRiver27", xp: 168, level: 6 }, { rank: 5, name: "Liza_M", xp: 155, level: 6 },
        { rank: 6, name: "Nico_C", xp: 148, level: 6 }, { rank: 7, name: "Dev_R", xp: 132, level: 6 },
        { rank: 8, name: "Tala_K", xp: 119, level: 5 },
      ],
    },
  },
  "Blood Donations": {
    allTime: { podium: [{ name: "RedRiver27", xp: 32 }, { name: "SunnyDrop", xp: 28 }, { name: "Maya_D", xp: 24 }], ranks: [
      { rank: 4, name: "Ari_P", xp: 22, level: 6 }, { rank: 5, name: "Nico_C", xp: 21, level: 6 }, { rank: 6, name: "Liza_M", xp: 19, level: 6 }, { rank: 7, name: "Dev_R", xp: 18, level: 6 }, { rank: 8, name: "Tala_K", xp: 16, level: 5 },
    ] },
    monthly: { podium: [{ name: "SunnyDrop", xp: 4 }, { name: "Maya_D", xp: 3 }, { name: "RedRiver27", xp: 3 }], ranks: [
      { rank: 4, name: "Ari_P", xp: 2, level: 6 }, { rank: 5, name: "Liza_M", xp: 2, level: 6 }, { rank: 6, name: "Nico_C", xp: 1, level: 6 }, { rank: 7, name: "Dev_R", xp: 1, level: 6 }, { rank: 8, name: "Tala_K", xp: 1, level: 5 },
    ] },
  },
  Referrals: {
    allTime: { podium: [{ name: "Maya_D", xp: 120 }, { name: "SunnyDrop", xp: 108 }, { name: "Ari_P", xp: 96 }], ranks: [
      { rank: 4, name: "RedRiver27", xp: 84, level: 6 }, { rank: 5, name: "Liza_M", xp: 78, level: 6 }, { rank: 6, name: "Nico_C", xp: 74, level: 6 }, { rank: 7, name: "Dev_R", xp: 68, level: 6 }, { rank: 8, name: "Tala_K", xp: 62, level: 5 },
    ] },
    monthly: { podium: [{ name: "Maya_D", xp: 30 }, { name: "Ari_P", xp: 24 }, { name: "SunnyDrop", xp: 18 }], ranks: [
      { rank: 4, name: "RedRiver27", xp: 18, level: 6 }, { rank: 5, name: "Nico_C", xp: 12, level: 6 }, { rank: 6, name: "Liza_M", xp: 12, level: 6 }, { rank: 7, name: "Dev_R", xp: 6, level: 6 }, { rank: 8, name: "Tala_K", xp: 6, level: 5 },
    ] },
  },
  Learning: {
    allTime: { podium: [{ name: "SunnyDrop", xp: 360 }, { name: "Maya_D", xp: 330 }, { name: "RedRiver27", xp: 300 }], ranks: [
      { rank: 4, name: "Ari_P", xp: 276, level: 6 }, { rank: 5, name: "Nico_C", xp: 252, level: 6 }, { rank: 6, name: "Liza_M", xp: 240, level: 6 }, { rank: 7, name: "Dev_R", xp: 228, level: 6 }, { rank: 8, name: "Tala_K", xp: 216, level: 5 },
    ] },
    monthly: { podium: [{ name: "RedRiver27", xp: 90 }, { name: "SunnyDrop", xp: 72 }, { name: "Maya_D", xp: 60 }], ranks: [
      { rank: 4, name: "Ari_P", xp: 54, level: 6 }, { rank: 5, name: "Liza_M", xp: 48, level: 6 }, { rank: 6, name: "Nico_C", xp: 42, level: 6 }, { rank: 7, name: "Dev_R", xp: 36, level: 6 }, { rank: 8, name: "Tala_K", xp: 30, level: 5 },
    ] },
  },
};

export const donors = [
  { id: "maria-santos", name: "Maria Santos", level: 7, xp: 1020, donations: 8, status: "Awaiting verification" },
  { id: "ramon-villanueva", name: "Ramon Villanueva", level: 7, xp: 965, donations: 8, status: "Awaiting verification" },
  { id: "jose-dela-cruz", name: "Jose Dela Cruz", level: 6, xp: 885, donations: 8, status: "Verified" },
  { id: "ana-reyes", name: "Ana Reyes", level: 5, xp: 650, donations: 5, status: "In progress · 5 of 8" },
  { id: "carlo-mendoza", name: "Carlo Mendoza", level: 4, xp: 370, donations: 3, status: "In progress · 3 of 8" },
  { id: "liza-torres", name: "Liza Torres", level: 4, xp: 340, donations: 3, status: "In progress · 3 of 8" },
  { id: "dev-pascual", name: "Dev Pascual", level: 3, xp: 285, donations: 2, status: "In progress · 2 of 8" },
  { id: "tala-mendoza", name: "Tala Mendoza", level: 3, xp: 240, donations: 2, status: "Verified" },
];
