import { readPdf } from "../components/modals/EducationalContent/readPdf";
import { learnImageSrc } from "../components/modals/EducationalContent/coverImage";
import DonorYouTube from "../components/modals/EducationalContent/DonorYouTube";
import { youtubeVideoId } from "../components/modals/EducationalContent/youtube";
import WebsiteImport from "../components/modals/EducationalContent/WebsiteImport";
import ModuleBuilder from "../components/modals/EducationalContent/ModuleBuilder";
import { useState, useRef, useLayoutEffect, useEffect } from "react";
import api from "../services/api";
import {
  AnimatePresence,
  motion as Motion,
  useReducedMotion,
} from "framer-motion";
import {
  FiHeart,
  FiDroplet,
  FiHelpCircle,
  FiCompass,
  FiArrowRight,
  FiArrowLeft,
  FiChevronDown,
  FiX,
  FiPlayCircle,
  FiMenu,
  FiBell,
} from "react-icons/fi";
import LearnDialog from "../components/modals/EducationalContent/LearnDialog";
import {
  FiBookOpen,
  FiLayers,
  FiCheckCircle,
  FiEdit3,
  FiSearch,
  FiPlus,
  FiSmartphone,
} from "react-icons/fi";

const initialRecords = [
  {
    id: "m0",
    parent: "",
    type: "Module",
    title: "Did You Know?",
    status: "Published",
    category: "Learn",
    order: 1,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "A fresh blood fact to explore",
  },
  {
    id: "m1",
    parent: "",
    type: "Module",
    title: "Featured Topics",
    status: "Published",
    category: "Learn",
    order: 2,
    date: "2026-11-24",
    locked: false,
    image: "learn_quick_quiz.jpg",
    summary: "",
  },
  {
    id: "m2",
    parent: "",
    type: "Module",
    title: "Learning Library",
    status: "Published",
    category: "Learn",
    order: 3,
    date: "2026-11-24",
    locked: false,
    image: "learn_blood_type.jpg",
    summary:
      "Search a topic, open a visual lesson, then check what you learned.",
  },
  {
    id: "m3",
    parent: "",
    type: "Module",
    title: "When Blood Saves Lives",
    status: "Published",
    category: "Learn",
    order: 4,
    date: "2026-11-24",
    locked: false,
    image: "learn_cancer_treatment.jpg",
    summary: "",
  },
  {
    id: "m4",
    parent: "",
    type: "Module",
    title: "What Is Blood Made Of?",
    status: "Published",
    category: "Blood science",
    order: 5,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "Explore the four main components",
  },
  {
    id: "m5",
    parent: "",
    type: "Module",
    title: "Blood Type Explorer",
    status: "Published",
    category: "Blood science",
    order: 6,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "See what ABO and Rh labels describe",
  },
  {
    id: "m6",
    parent: "",
    type: "Module",
    title: "Eligibility Guide",
    status: "Published",
    category: "Learn",
    order: 7,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "Three key things to know before donating",
  },
  {
    id: "m7",
    parent: "",
    type: "Module",
    title: "Before & After You Donate",
    status: "Published",
    category: "Learn",
    order: 8,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "A simple checklist to help you feel prepared",
  },
  {
    id: "m8",
    parent: "",
    type: "Module",
    title: "Blood Type Compatibility",
    status: "Published",
    category: "Blood science",
    order: 9,
    date: "2026-11-24",
    locked: true,
    image: "",
    summary: "",
  },
  {
    id: "m9",
    parent: "",
    type: "Module",
    title: "Your Donation Journey",
    status: "Published",
    category: "Learn",
    order: 10,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "A simple guide from arrival to recovery",
  },
  {
    id: "m10",
    parent: "",
    type: "Module",
    title: "Where Does a Donation Go?",
    status: "Published",
    category: "Learn",
    order: 11,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "Follow a donation through the blood supply",
  },
  {
    id: "m11",
    parent: "",
    type: "Module",
    title: "Types of Donation",
    status: "Published",
    category: "Learn",
    order: 12,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "",
  },
  {
    id: "m12",
    parent: "",
    type: "Module",
    title: "Explore Donation Types",
    status: "Published",
    category: "Learn",
    order: 13,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "Compare whole blood, platelets and plasma",
  },
  {
    id: "m13",
    parent: "",
    type: "Module",
    title: "Myths vs. Facts",
    status: "Published",
    category: "Learn",
    order: 14,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "",
  },
  {
    id: "m14",
    parent: "",
    type: "Module",
    title: "First-Time Donor Guide",
    status: "Published",
    category: "Learn",
    order: 15,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "A calm walkthrough, one step at a time",
  },
  {
    id: "m15",
    parent: "",
    type: "Module",
    title: "Knowledge Check",
    status: "Published",
    category: "Learn",
    order: 16,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "Short questions to help you remember",
  },
  {
    id: "m16",
    parent: "",
    type: "Module",
    title: "Your Learning Journey",
    status: "Published",
    category: "Learn",
    order: 17,
    date: "2026-11-24",
    locked: true,
    image: "",
    summary: "Read, quiz, and earn XP.",
  },
  {
    id: "m17",
    parent: "",
    type: "Module",
    title: "Frequently Asked Questions",
    status: "Published",
    category: "Learn",
    order: 18,
    date: "2026-11-24",
    locked: false,
    image: "",
    summary: "Quick answers for new donors",
  },
  {
    id: "lesson-components",
    parent: "m2",
    type: "Lesson",
    title: "What Is in Blood?",
    status: "Published",
    category: "Blood basics",
    order: 1,
    date: "2026-11-24",
    minutes: 3,
    image: "learn_blood_type.jpg",
    summary:
      "Meet the components that carry oxygen, fight infection and help stop bleeding.",
    sections: [
      "Blood is made of a liquid part called plasma and cells that travel through it. Red cells carry oxygen around the body. White cells help the body respond to infection, while platelets help form clots.",
      "Donated blood may be separated into components such as red cells, platelets and plasma. This lets a care team provide the component a patient needs. The medical team decides which product is appropriate.",
    ],
    takeaway:
      "A donation can be separated into components for different patient needs.",
    source: "WHO: Blood products — Blood donation",
    url: "https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood",
    quiz: "lesson-components-quiz",
  },
  {
    id: "lesson-components-quiz",
    parent: "lesson-components",
    type: "Quiz",
    title: "What Is in Blood? quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "Which component helps blood clot?",
        options: ["Red cells", "Platelets", "Plasma"],
        answer: 1,
        explanation: "Platelets help form clots and control bleeding.",
      },
      {
        prompt: "Why can donated blood be separated into components?",
        options: [
          "To match different patient needs",
          "To change a person’s blood type",
          "To remove the need for screening",
        ],
        answer: 0,
        explanation: "Different patients may need different blood components.",
      },
    ],
  },
  {
    id: "m2-who-blood-products-blood-donation",
    parent: "m2",
    type: "Source",
    title: "WHO: Blood products — Blood donation",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    source: "WHO: Blood products — Blood donation",
    url: "https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood",
  },
  {
    id: "lesson-donation-safety",
    parent: "m2",
    type: "Lesson",
    title: "How Blood Is Kept Safe",
    status: "Published",
    category: "Safety",
    order: 3,
    date: "2026-11-24",
    minutes: 4,
    image: "learn_donation_journey.jpg",
    summary: "Learn why donor screening, testing and careful handling matter.",
    sections: [
      "Before donation, trained staff ask health questions and check whether it is safe for you to donate that day. Answer honestly and privately. Screening protects both the donor and the person who may receive the blood.",
      "After collection, donations are tested for transfusion-transmissible infections and processed under the blood service’s quality system. Blood is only released for use when it meets the required standards.",
    ],
    takeaway:
      "Screening and testing are essential parts of a safe blood supply.",
    source: "WHO: Blood safety and availability",
    url: "https://www.who.int/news-room/fact-sheets/detail/blood-safety-and-availability",
    quiz: "lesson-donation-safety-quiz",
  },
  {
    id: "lesson-donation-safety-quiz",
    parent: "lesson-donation-safety",
    type: "Quiz",
    title: "How Blood Is Kept Safe quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "Why does staff ask health questions before donation?",
        options: [
          "To protect the donor and recipient",
          "To assign a permanent blood type",
          "To skip donation testing",
        ],
        answer: 0,
        explanation: "Donor selection helps protect both people involved.",
      },
      {
        prompt: "When are donations screened for infections?",
        options: [
          "Before they are used",
          "Only after transfusion",
          "Only when a patient asks",
        ],
        answer: 0,
        explanation: "WHO recommends screening donations before use.",
      },
    ],
  },
  {
    id: "m2-who-blood-safety-and-availability",
    parent: "m2",
    type: "Source",
    title: "WHO: Blood safety and availability",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    source: "WHO: Blood safety and availability",
    url: "https://www.who.int/news-room/fact-sheets/detail/blood-safety-and-availability",
  },
  {
    id: "lesson-blood-types",
    parent: "m2",
    type: "Lesson",
    title: "ABO and Rh Blood Groups",
    status: "Published",
    category: "Blood types",
    order: 5,
    date: "2026-11-24",
    minutes: 3,
    image: "learn_blood_type.jpg",
    summary:
      "Understand the A, B, AB and O groups, plus positive and negative Rh.",
    sections: [
      "The ABO group is based on markers called antigens on red blood cells. A and B have different markers, AB has both, and O has neither A nor B. The Rh factor is another marker; a person may be Rh positive or Rh negative.",
      "Knowing a blood group is useful, but it does not replace compatibility testing. Before a transfusion, health professionals check that the blood product is suitable for the specific patient and situation.",
    ],
    takeaway:
      "ABO and Rh are important, but clinical compatibility checks still matter.",
    source: "NHS: Blood groups",
    url: "https://www.nhs.uk/conditions/blood-groups/",
    quiz: "lesson-blood-types-quiz",
  },
  {
    id: "lesson-blood-types-quiz",
    parent: "lesson-blood-types",
    type: "Quiz",
    title: "ABO and Rh Blood Groups quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "What does the Rh sign describe?",
        options: [
          "A separate red-cell marker",
          "The amount of plasma",
          "A platelet count",
        ],
        answer: 0,
        explanation: "The plus or minus sign refers to the Rh(D) marker.",
      },
      {
        prompt: "Does knowing ABO/Rh alone replace pre-transfusion testing?",
        options: ["Yes", "No"],
        answer: 1,
        explanation:
          "Clinicians perform additional compatibility checks before transfusion.",
      },
    ],
  },
  {
    id: "m2-nhs-blood-groups",
    parent: "m2",
    type: "Source",
    title: "NHS: Blood groups",
    status: "Published",
    category: "Donation",
    order: 6,
    date: "2026-11-24",
    source: "NHS: Blood groups",
    url: "https://www.nhs.uk/conditions/blood-groups/",
  },
  {
    id: "lesson-why-donations",
    parent: "m2",
    type: "Lesson",
    title: "Who May Need Blood?",
    status: "Published",
    category: "Patient stories",
    order: 7,
    date: "2026-11-24",
    minutes: 3,
    image: "learn_childbirth.jpg",
    summary:
      "See how donations support care during emergencies and ongoing treatment.",
    sections: [
      "Blood may be needed during childbirth complications, serious injuries, surgery and treatment for some illnesses. The component and amount needed depend on the patient’s condition and the clinical team’s decision.",
      "Hospitals need a dependable supply because blood products have limited storage times. Regular voluntary donations help blood services plan for everyday care as well as unexpected emergencies.",
    ],
    takeaway:
      "A steady donor community helps hospitals respond to many kinds of care.",
    source: "WHO: Blood products — Blood donation",
    url: "https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood",
    quiz: "lesson-why-donations-quiz",
  },
  {
    id: "lesson-why-donations-quiz",
    parent: "lesson-why-donations",
    type: "Quiz",
    title: "Who May Need Blood? quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "Who decides which blood component a patient needs?",
        options: [
          "The clinical care team",
          "The donor",
          "A blood-type chart by itself",
        ],
        answer: 0,
        explanation: "The patient’s care team makes that decision.",
      },
      {
        prompt: "Why do blood services need regular donations?",
        options: [
          "Blood products have limited storage times",
          "Blood can be stored forever",
          "Only one blood type is used",
        ],
        answer: 0,
        explanation:
          "A regular supply helps meet ongoing and unexpected needs.",
      },
    ],
  },
  {
    id: "lesson-donation-journey",
    parent: "m2",
    type: "Lesson",
    title: "From Donation to Patient",
    status: "Published",
    category: "Donation journey",
    order: 8,
    date: "2026-11-24",
    minutes: 4,
    image: "learn_donation_journey.jpg",
    summary:
      "Follow the steps after collection, from processing through transfusion.",
    sections: [
      "A donation visit includes registration, a private health screening, collection and a short recovery period. Staff guide each step and can answer questions before you decide whether to donate.",
      "After collection, the blood service labels, tests and processes the donation. Components are stored under controlled conditions and distributed to hospitals. Clinical staff verify the product and patient match before transfusion.",
    ],
    takeaway:
      "Careful checks happen at several stages before donated blood reaches a patient.",
    source: "WHO: Blood transfusion safety",
    url: "https://www.who.int/health-topics/blood-transfusion-safety",
    quiz: "lesson-donation-journey-quiz",
  },
  {
    id: "lesson-donation-journey-quiz",
    parent: "lesson-donation-journey",
    type: "Quiz",
    title: "From Donation to Patient quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "What happens before collection?",
        options: [
          "Donor registration and health screening",
          "Immediate transfusion",
          "A blood type change",
        ],
        answer: 0,
        explanation: "Registration and screening are part of a donation visit.",
      },
      {
        prompt: "Who verifies compatibility before transfusion?",
        options: ["Clinical staff", "The donor", "The map app"],
        answer: 0,
        explanation: "Clinical teams verify the product and patient match.",
      },
    ],
  },
  {
    id: "m2-who-blood-transfusion-safety",
    parent: "m2",
    type: "Source",
    title: "WHO: Blood transfusion safety",
    status: "Published",
    category: "Donation",
    order: 9,
    date: "2026-11-24",
    source: "WHO: Blood transfusion safety",
    url: "https://www.who.int/health-topics/blood-transfusion-safety",
  },
  {
    id: "lesson-donor-preparation",
    parent: "m2",
    type: "Lesson",
    title: "Prepare for a Donation",
    status: "Published",
    category: "Donor wellbeing",
    order: 10,
    date: "2026-11-24",
    minutes: 3,
    image: "learn_quick_quiz.jpg",
    summary: "Simple ways to look after yourself before and after donating.",
    sections: [
      "Before a donation, follow the instructions from your local blood service. Arrive feeling well, eat as advised, drink fluids and bring an accepted ID. If you feel unwell or have questions about medicines, tell the screening staff.",
      "After donation, take the rest period offered by staff, have refreshments and follow their aftercare advice. Avoid strenuous activity for the period they recommend. If you feel unwell later, contact the donation service or a health professional.",
    ],
    takeaway:
      "Your local blood service gives the final preparation and aftercare guidance.",
    source: "WHO: Who can give blood?",
    url: "https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood",
    quiz: "lesson-donor-preparation-quiz",
  },
  {
    id: "lesson-donor-preparation-quiz",
    parent: "lesson-donor-preparation",
    type: "Quiz",
    title: "Prepare for a Donation quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "What should you do if you feel unwell on donation day?",
        options: [
          "Tell screening staff",
          "Hide it so you can donate",
          "Skip the screening questions",
        ],
        answer: 0,
        explanation: "Tell staff so they can advise you safely.",
      },
      {
        prompt: "Whose preparation instructions should you follow?",
        options: [
          "Your local blood service",
          "A quiz result only",
          "An online compatibility chart",
        ],
        answer: 0,
        explanation: "Local blood services provide the applicable guidance.",
      },
    ],
  },
  {
    id: "m2-who-who-can-give-blood",
    parent: "m2",
    type: "Source",
    title: "WHO: Who can give blood?",
    status: "Published",
    category: "Donation",
    order: 11,
    date: "2026-11-24",
    source: "WHO: Who can give blood?",
    url: "https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood",
  },
  {
    id: "m1-test-your-blood-knowledge",
    parent: "m1",
    type: "Featured topic",
    title: "Test Your Blood Knowledge",
    status: "Published",
    category: "Quick quiz",
    order: 1,
    date: "2026-11-24",
    summary: "A quick challenge to get started",
    minutes: 2,
    image: "learn_quick_quiz.jpg",
    featured: true,
    quiz: "m15-blood-basics-quiz",
  },
  {
    id: "m1-blood-type-explained",
    parent: "m1",
    type: "Featured topic",
    title: "Blood Type Explained",
    status: "Published",
    category: "Science",
    order: 2,
    date: "2026-11-24",
    summary: "What your type says about you",
    minutes: 3,
    image: "learn_blood_type.jpg",
    featured: true,
  },
  {
    id: "m1-the-donation-journey",
    parent: "m1",
    type: "Featured topic",
    title: "The Donation Journey",
    status: "Published",
    category: "Health",
    order: 3,
    date: "2026-11-24",
    summary: "What happens from start to finish",
    minutes: 4,
    image: "learn_donation_journey.jpg",
    featured: true,
  },
  {
    id: "m3-emergency-surgery",
    parent: "m3",
    type: "Patient story",
    title: "Emergency surgery",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "Blood can be needed during urgent operations. Surgical teams may need compatible blood ready for patients who lose blood during an operation. Donated blood helps hospitals prepare for unexpected needs.",
    image: "learn_cancer_treatment.jpg",
  },
  {
    id: "m3-childbirth-complications",
    parent: "m3",
    type: "Patient story",
    title: "Childbirth complications",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "A safe supply supports mothers and newborns. Some childbirth complications involve serious blood loss. A ready blood supply helps care teams respond while they focus on the mother and baby.",
    image: "learn_childbirth.jpg",
  },
  {
    id: "m3-accident-trauma",
    parent: "m3",
    type: "Patient story",
    title: "Accident trauma",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "A single emergency can need many donors. People with severe injuries may need prompt transfusion support. Donated blood stored by hospitals helps make that care possible.",
    image: "learn_accident_trauma.jpg",
  },
  {
    id: "m3-cancer-treatment",
    parent: "m3",
    type: "Patient story",
    title: "Cancer treatment",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "Some treatments rely on donated blood components. People receiving cancer treatment may need red cells or platelets as part of their care. Their medical team decides what is appropriate.",
    image: "learn_emergency_surgery.jpg",
  },
  {
    id: "m11-whole-blood",
    parent: "m11",
    type: "Donation type",
    title: "Whole blood",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "About 10–15 min Many patients The most common donation. Red cells, plasma and platelets are separated so each component can help a different patient.",
    image: "",
  },
  {
    id: "m11-plasma",
    parent: "m11",
    type: "Donation type",
    title: "Plasma",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "About 45 min Burn and trauma care Plasma carries proteins and clotting factors. Apheresis equipment collects plasma and returns other components to you.",
    image: "",
  },
  {
    id: "m11-platelets",
    parent: "m11",
    type: "Donation type",
    title: "Platelets",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "About 90 min Cancer treatment Platelets help blood clot. They are collected through apheresis and are often used for people receiving intensive treatment.",
    image: "",
  },
  {
    id: "m11-double-red-cells",
    parent: "m11",
    type: "Donation type",
    title: "Double red cells",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "About 30 min People needing red cells Apheresis collects two units of red cells and returns plasma and platelets. Availability and eligibility vary by donation center.",
    image: "",
  },
  {
    id: "m13-you-cannot-donate-blood-if-you-have-a-tattoo",
    parent: "m13",
    type: "Myth or fact",
    title: "You cannot donate blood if you have a tattoo.",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "Myth. This is not always true. Waiting periods may depend on local rules and how the tattoo was done. Ask your donation center.",
    image: "",
  },
  {
    id: "m13-donated-blood-is-tested-before-it-is-used",
    parent: "m13",
    type: "Myth or fact",
    title: "Donated blood is tested before it is used.",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "Fact. Blood donations are screened and tested under local standards before they can be released for transfusion.",
    image: "",
  },
  {
    id: "m13-a-healthy-adult-can-donate-every-day",
    parent: "m13",
    type: "Myth or fact",
    title: "A healthy adult can donate every day.",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "Myth. Donation intervals are required so your body has time to recover. The interval depends on donation type and local policy.",
    image: "",
  },
  {
    id: "m13-one-donation-can-be-separated-into-components",
    parent: "m13",
    type: "Myth or fact",
    title: "One donation can be separated into components.",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "Fact. Whole blood can be processed into red cells, plasma and platelets for different patient needs.",
    image: "",
  },
  {
    id: "m0-one-donation-different-needs",
    parent: "m0",
    type: "Fact",
    title: "One donation, different needs",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "Whole blood can be separated into components such as red cells, platelets, and plasma for patients with different needs.",
  },
  {
    id: "m0-safety-starts-with-screening",
    parent: "m0",
    type: "Fact",
    title: "Safety starts with screening",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "A private health conversation helps staff decide whether donation is safe for you and the blood supply that day.",
  },
  {
    id: "m0-blood-needs-regular-donors",
    parent: "m0",
    type: "Fact",
    title: "Blood needs regular donors",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "Blood products have limited storage periods, so blood services rely on a steady supply of voluntary donations.",
  },
  {
    id: "m0-every-visit-has-a-recovery-step",
    parent: "m0",
    type: "Fact",
    title: "Every visit has a recovery step",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "Donation staff provide a rest period and aftercare guidance before you leave.",
  },
  {
    id: "m6-age-requirement",
    parent: "m6",
    type: "Eligibility entry",
    title: "Age requirement",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "Many centers accept donors from 18 to 65 years old. Minimum and maximum age rules vary by location.",
  },
  {
    id: "m6-minimum-weight",
    parent: "m6",
    type: "Eligibility entry",
    title: "Minimum weight",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "A common example is at least 50 kg (110 lbs). Your donation center will confirm its current requirement.",
  },
  {
    id: "m6-good-health-status",
    parent: "m6",
    type: "Eligibility entry",
    title: "Good health status",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "You should feel well on the day. Staff review recent illness, medicines and other factors privately.",
  },
  {
    id: "m17-how-long-does-a-whole-blood-donation-take",
    parent: "m17",
    type: "FAQ",
    title: "How long does a whole blood donation take?",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "The donation itself is often around 10–15 minutes. Registration, screening and recovery make the full visit longer.",
  },
  {
    id: "m17-does-donating-blood-hurt",
    parent: "m17",
    type: "FAQ",
    title: "Does donating blood hurt?",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "You may feel a brief pinch when the needle is inserted. Tell staff if you feel uncomfortable at any point.",
  },
  {
    id: "m17-what-should-i-bring",
    parent: "m17",
    type: "FAQ",
    title: "What should I bring?",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "Bring an accepted photo ID, drink water, and follow your donation center’s current preparation guidance.",
  },
  {
    id: "m17-can-i-donate-if-i-take-medicine",
    parent: "m17",
    type: "FAQ",
    title: "Can I donate if I take medicine?",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "Many medicines do not prevent donation, but some do. Share the medication with screening staff for an individual review.",
  },
  {
    id: "m9-registration",
    parent: "m9",
    type: "Timeline step",
    title: "Registration",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "~5 min · Sign in and share basic health information with the donation team.",
  },
  {
    id: "m9-screening",
    parent: "m9",
    type: "Timeline step",
    title: "Screening",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "~10 min · A staff member checks your health, answers questions and confirms whether it is safe to donate today.",
  },
  {
    id: "m9-donation",
    parent: "m9",
    type: "Timeline step",
    title: "Donation",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "~10 min · Relax while trained staff collect your donation. The length can vary by donation type.",
  },
  {
    id: "m9-recovery",
    parent: "m9",
    type: "Timeline step",
    title: "Recovery",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "~15 min · Enjoy a snack and drink, and take a few minutes to rest before leaving.",
  },
  {
    id: "m4-red-cells",
    parent: "m4",
    type: "Guide entry",
    title: "Red cells",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "Carry oxygen from the lungs to the body and return carbon dioxide to the lungs.",
  },
  {
    id: "m4-white-cells",
    parent: "m4",
    type: "Guide entry",
    title: "White cells",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "Help the immune system recognize and respond to infections and other threats.",
  },
  {
    id: "m4-platelets",
    parent: "m4",
    type: "Guide entry",
    title: "Platelets",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "Small cell fragments that gather at damaged blood vessels and help form a clot.",
  },
  {
    id: "m4-plasma",
    parent: "m4",
    type: "Guide entry",
    title: "Plasma",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "The liquid portion that carries cells, proteins, nutrients and other substances.",
  },
  {
    id: "m12-whole-blood",
    parent: "m12",
    type: "Guide entry",
    title: "Whole blood",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "A collection of whole blood can be processed into red cells, plasma and platelets. A donation center decides which collection options are available.",
  },
  {
    id: "m12-platelets",
    parent: "m12",
    type: "Guide entry",
    title: "Platelets",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "Platelets help control bleeding. During platelet apheresis, a separator collects platelets and returns other blood components to the donor.",
  },
  {
    id: "m12-plasma",
    parent: "m12",
    type: "Guide entry",
    title: "Plasma",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "Plasma is the liquid portion of blood. It contains proteins and other substances and may be collected directly through apheresis.",
  },
  {
    id: "m10-donation",
    parent: "m10",
    type: "Guide entry",
    title: "Donation",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "A trained collection team welcomes the donor and collects the selected donation type.",
  },
  {
    id: "m10-testing",
    parent: "m10",
    type: "Guide entry",
    title: "Testing",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "Samples are tested and reviewed under the blood service’s safety procedures.",
  },
  {
    id: "m10-processing",
    parent: "m10",
    type: "Guide entry",
    title: "Processing",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "Depending on the collection, blood may be separated into components for different patient needs.",
  },
  {
    id: "m10-storage-supply",
    parent: "m10",
    type: "Guide entry",
    title: "Storage & supply",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "Suitable components are stored and managed by the blood service until requested by a hospital.",
  },
  {
    id: "m10-matching-care",
    parent: "m10",
    type: "Guide entry",
    title: "Matching & care",
    status: "Published",
    category: "Donation",
    order: 5,
    date: "2026-11-24",
    summary:
      "The hospital checks compatibility and the clinical team decides which component is appropriate for the patient.",
  },
  {
    id: "m14-choose-a-donation-center",
    parent: "m14",
    type: "Guide entry",
    title: "Choose a donation center",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary:
      "Find a licensed, convenient center and check its current appointment and donation options.",
  },
  {
    id: "m14-complete-the-screening",
    parent: "m14",
    type: "Guide entry",
    title: "Complete the screening",
    status: "Published",
    category: "Donation",
    order: 2,
    date: "2026-11-24",
    summary:
      "Staff will ask about your health and review whether donating is appropriate that day. Answer honestly and privately.",
  },
  {
    id: "m14-meet-the-collection-team",
    parent: "m14",
    type: "Guide entry",
    title: "Meet the collection team",
    status: "Published",
    category: "Donation",
    order: 3,
    date: "2026-11-24",
    summary:
      "A trained staff member explains the collection and helps you get comfortable. Speak up if you have questions.",
  },
  {
    id: "m14-take-time-to-recover",
    parent: "m14",
    type: "Guide entry",
    title: "Take time to recover",
    status: "Published",
    category: "Donation",
    order: 4,
    date: "2026-11-24",
    summary:
      "Follow the team’s recovery instructions before leaving. Let staff know if you feel unwell.",
  },
  {
    id: "m7-review-the-instructions-from-your-donation-center",
    parent: "m7",
    type: "Checklist item",
    title: "Review the instructions from your donation center.",
    status: "Published",
    category: "Before your visit",
    order: 1,
    date: "2026-11-24",
  },
  {
    id: "m7-bring-the-identification-and-information-the-center-requests",
    parent: "m7",
    type: "Checklist item",
    title: "Bring the identification and information the center requests.",
    status: "Published",
    category: "Before your visit",
    order: 2,
    date: "2026-11-24",
  },
  {
    id: "m7-tell-the-screening-team-about-your-health-medicines-and-recent-travel",
    parent: "m7",
    type: "Checklist item",
    title:
      "Tell the screening team about your health, medicines and recent travel.",
    status: "Published",
    category: "Before your visit",
    order: 3,
    date: "2026-11-24",
  },
  {
    id: "m7-take-a-short-rest-and-follow-the-staff-s-aftercare-guidance",
    parent: "m7",
    type: "Checklist item",
    title: "Take a short rest and follow the staff’s aftercare guidance.",
    status: "Published",
    category: "After donation",
    order: 4,
    date: "2026-11-24",
  },
  {
    id: "m7-have-refreshments-and-fluids-as-advised-by-the-donation-team",
    parent: "m7",
    type: "Checklist item",
    title: "Have refreshments and fluids as advised by the donation team.",
    status: "Published",
    category: "After donation",
    order: 5,
    date: "2026-11-24",
  },
  {
    id: "m7-ask-staff-what-to-do-if-you-feel-unwell-or-have-a-concern-later",
    parent: "m7",
    type: "Checklist item",
    title: "Ask staff what to do if you feel unwell or have a concern later.",
    status: "Published",
    category: "After donation",
    order: 6,
    date: "2026-11-24",
  },
  {
    id: "m5-abo-and-rh-labels",
    parent: "m5",
    type: "Guide entry",
    title: "ABO and Rh labels",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    summary: "See what ABO and Rh labels describe.",
  },
  {
    id: "m15-blood-basics-quiz",
    parent: "m15",
    type: "Quiz",
    title: "Blood basics quiz",
    status: "Published",
    category: "Donation",
    order: 1,
    date: "2026-11-24",
    questions: [
      {
        prompt: "Which part of blood helps it clot?",
        options: ["Red cells", "Platelets", "Plasma", "Antibodies"],
        answer: 1,
        explanation: "Platelets help form clots and control bleeding.",
      },
      {
        prompt: "Which blood type is a universal red cell donor?",
        options: ["AB+", "A-", "O-", "B+"],
        answer: 2,
        explanation:
          "O negative red cells can generally be given to any ABO/Rh type in emergency settings, subject to clinical protocols.",
      },
      {
        prompt: "What should you do after donating?",
        options: [
          "Leave immediately",
          "Rest and have a snack",
          "Exercise hard",
          "Skip fluids",
        ],
        answer: 1,
        explanation:
          "Rest, have refreshments and follow the staff’s aftercare guidance.",
      },
    ],
  },
  {
    id: "components-check",
    parent: "m4",
    type: "Quiz",
    title: "What Is Blood Made Of? quiz",
    category: "Blood science",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "Which blood component carries oxygen around the body?",
        options: ["Red cells", "White cells", "Platelets"],
        answer: 0,
        explanation: "Red cells carry oxygen from the lungs to the body.",
      },
      {
        prompt: "Which component helps the body fight infection?",
        options: ["Plasma", "White cells", "Red cells"],
        answer: 1,
        explanation: "White cells are part of the immune system.",
      },
      {
        prompt: "Which component helps control bleeding?",
        options: ["Platelets", "Red cells", "Plasma"],
        answer: 0,
        explanation: "Platelets gather at an injury and help form a clot.",
      },
    ],
  },
  {
    id: "blood-types-check",
    parent: "m5",
    type: "Quiz",
    title: "Blood Type Explorer quiz",
    category: "Blood science",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "What do the A and B markers describe?",
        options: ["Antigens on red cells", "Plasma color", "Platelet count"],
        answer: 0,
        explanation:
          "ABO blood groups depend on A and B antigens on red blood cells.",
      },
      {
        prompt: "Which type is commonly called the universal red-cell donor?",
        options: ["AB+", "O−", "A+"],
        answer: 1,
        explanation:
          "O negative red cells may be used in emergencies under clinical protocols.",
      },
      {
        prompt: "What should happen before a transfusion?",
        options: [
          "Compatibility testing",
          "Choose by appearance",
          "Skip blood typing",
        ],
        answer: 0,
        explanation:
          "Hospitals perform compatibility testing to choose suitable blood.",
      },
    ],
  },
  {
    id: "donation-types-check",
    parent: "m12",
    type: "Quiz",
    title: "Explore Donation Types quiz",
    category: "Learn",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "What happens to a whole-blood donation?",
        options: [
          "It may be separated into components",
          "It is always used as one unit",
          "It becomes platelets only",
        ],
        answer: 0,
        explanation:
          "Whole blood can be processed into red cells, plasma, and platelets.",
      },
      {
        prompt: "Which donation collects platelets?",
        options: ["Apheresis", "Whole blood only", "A blood-type test"],
        answer: 0,
        explanation:
          "Apheresis can collect platelets while returning other components.",
      },
      {
        prompt: "Who decides which collection options are available?",
        options: ["The donation center", "The donor app", "The recipient"],
        answer: 0,
        explanation:
          "The donation center determines which collection options are available.",
      },
    ],
  },
  {
    id: "preparation-check",
    parent: "m7",
    type: "Quiz",
    title: "Before & After You Donate quiz",
    category: "Learn",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "What should you do before visiting a donation center?",
        options: [
          "Review the center’s instructions",
          "Skip the screening",
          "Avoid asking questions",
        ],
        answer: 0,
        explanation:
          "Review the center’s instructions and bring any requested information.",
      },
      {
        prompt: "What should you tell the screening team?",
        options: [
          "Health changes and medicines",
          "Only your blood type",
          "Nothing unless asked twice",
        ],
        answer: 0,
        explanation:
          "Share health, medication, and recent travel information with staff.",
      },
      {
        prompt: "What is a good after-donation step?",
        options: [
          "Rest and follow staff guidance",
          "Exercise hard right away",
          "Skip fluids",
        ],
        answer: 0,
        explanation:
          "Rest, have refreshments, and follow the donation team’s aftercare guidance.",
      },
    ],
  },
  {
    id: "pathway-check",
    parent: "m10",
    type: "Quiz",
    title: "Where Does a Donation Go? quiz",
    category: "Learn",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "What happens before blood collection?",
        options: ["Donor screening", "Immediate transfusion", "No preparation"],
        answer: 0,
        explanation:
          "Staff review your health and eligibility before collection.",
      },
      {
        prompt: "Why is donated blood tested and processed?",
        options: [
          "To prepare it safely for patients",
          "To determine the donor’s age",
          "To change its blood type",
        ],
        answer: 0,
        explanation:
          "Testing and processing help prepare donations for patient care.",
      },
      {
        prompt: "What should you do if you have a concern during the visit?",
        options: [
          "Ask the donation staff",
          "Ignore it",
          "Leave without telling anyone",
        ],
        answer: 0,
        explanation:
          "Trained donation staff can answer questions and guide you through the visit.",
      },
    ],
  },
  {
    id: "first-donation-check",
    parent: "m14",
    type: "Quiz",
    title: "First-Time Donor Guide quiz",
    category: "Learn",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "Who can guide you through a first donation?",
        options: ["Trained donation staff", "A social media post", "No one"],
        answer: 0,
        explanation: "Donation staff explain each step and answer questions.",
      },
      {
        prompt: "What is important during the health screening?",
        options: [
          "Answer honestly",
          "Hide recent health changes",
          "Guess at every answer",
        ],
        answer: 0,
        explanation: "Honest answers help staff assess donor safety.",
      },
      {
        prompt: "What should you do after donating?",
        options: [
          "Rest and follow aftercare advice",
          "Leave immediately",
          "Skip refreshments",
        ],
        answer: 0,
        explanation:
          "Take a short rest and follow the team’s aftercare guidance.",
      },
    ],
  },
  {
    id: "eligibility-check",
    parent: "m6",
    type: "Quiz",
    title: "Eligibility Guide quiz",
    category: "Learn",
    order: 99,
    status: "Published",
    date: "2026-11-24",
    questions: [
      {
        prompt: "Who makes the final decision about whether you can donate?",
        options: [
          "A quick online self-check",
          "Donation center staff",
          "A family member",
        ],
        answer: 1,
        explanation:
          "The self-check is only preliminary. Donation center staff assess each donor.",
      },
      {
        prompt: "What should you do if you feel unwell on donation day?",
        options: [
          "Tell the screening staff",
          "Keep it to yourself",
          "Donate as usual",
        ],
        answer: 0,
        explanation:
          "Tell staff about illness, medicines, and recent health changes so they can assess you safely.",
      },
      {
        prompt: "Why can a recent tattoo or piercing affect eligibility?",
        options: [
          "It may require a waiting period",
          "It changes your blood type",
          "It never affects donation",
        ],
        answer: 0,
        explanation:
          "A waiting period may apply; rules vary by location, so confirm with the donation center.",
      },
    ],
  },
];

const types = [...new Set(initialRecords.map((r) => r.type))];
const builderTypes = ["Module", "Quiz", "Myth or fact"];
const previewPlayback = new Map();
const statuses = ["Draft", "Published", "Unpublished"];
const images = [...new Set(initialRecords.map((r) => r.image).filter(Boolean))];
const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-xs hover:bg-slate-50";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[linear-gradient(to_right,#C80017_0%,#870013_51%,#6B0101_100%)] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:brightness-95 disabled:opacity-50";
const local =
  "Prototype only. Changes stay in this session and do not sync to Mobile.";
const ordered = (rows) => [...rows].sort((a, b) => a.order - b.order);
function published(record, records, seen = new Set()) {
  if (!record || record.status !== "Published" || seen.has(record.id))
    return false;
  seen.add(record.id);
  return (
    !record.parent ||
    published(
      records.find((r) => r.id === record.parent),
      records,
      seen,
    )
  );
}
function Field({ label, children }) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
      {label}
      {children}
    </label>
  );
}
const itemGuides = {
  FAQ: ["Question", "Answer", "What should I ask before my first visit?", "Give the short answer first, then add useful context.", "Write one question in the words a donor would use. Answer it directly using a reviewed source."],
  Fact: ["Fact title", "Fact text", "One donation, different needs", "Write one fact in one or two sentences.", "Share one clear idea a donor can remember. Add a source so the information can be checked."],
  "Featured topic": ["Topic title", "Topic introduction", "Explore blood donation", "Tell donors what they will learn when they open this topic.", "Use a clear title and one short introduction. Explain why the topic is useful to a donor."],
  "Patient story": ["Story title", "Patient story", "Why donated blood mattered", "Introduce the situation, describe what happened, and end with one takeaway.", "Write the story in chronological order and use only details you have permission to share."],
  Lesson: ["Lesson title", "Short description", "Blood Components Explained", "Say what donors will learn from this lesson.", "Introduce one topic, explain it in short paragraphs, and finish with one key takeaway."],
  "Guide entry": ["Step or topic", "What donors should know", "Preparing for your visit", "Describe what happens or what donors should check at this stage.", "Keep this entry focused on one stage or idea. Use your source to support factual claims."],
  "Eligibility entry": ["Eligibility topic", "Educational explanation", "What the screening team checks", "Explain what donors can ask the donation center about this topic.", "Use reviewed guidance from the donation center. Explain how to find the current requirements."],
  "Checklist item": ["Checklist item", "Helpful detail (optional)", "Check the center’s appointment instructions", "Add a brief explanation if this step needs one.", "Put the action donors need to take in the title. Keep it short enough to scan in a checklist."],
  "Timeline step": ["Stage title", "What happens at this stage", "Arrival and check-in", "Describe what donors will see or do at this point in the visit.", "Name one stage and explain it in the order it happens. Use the source for center-specific details."],
  "Donation type": ["Donation type", "What donors can expect", "Platelet donation", "Describe what is collected and what donors can ask the center.", "Explain the collection in plain language and credit your source."],
  "Myth or fact": ["Statement", "Explanation", "Write one statement donors can classify.", "Explain why it is a myth or fact based on your source.", "Use a single statement. Select its correct classification and give an explanation for the feedback card."],
  Source: ["Source title", "Why this source is useful (optional)", "Donation center’s donor guide", "Describe what this source supports.", "Credit the organization and link directly to the material used for the module."],
};

function Editor({ initial, records, save, close, contextual = false }) {
  const [record, setRecord] = useState(() => ({
    ...initial,
    summary: initial.type === "Myth or fact" ? (initial.summary || "").replace(/^(Myth|Fact)[.:]\s*/i, "") : initial.summary || "",
    category: initial.category === "Learn" ? "" : initial.category,
  }));
  const [classification, setClassification] = useState(() => initial.summary?.match(/^(Myth|Fact)[.:]/i)?.[1]?.toLowerCase() || "");
  const [error, setError] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const reduce = useReducedMotion();
  const existing = records.some((item) => item.id === initial.id);
  const [titleLabel, bodyLabel, titleExample, bodyExample, guide] = itemGuides[record.type] || itemGuides["Guide entry"];
  const plainBody = ["Checklist item", "Source"].includes(record.type);
  const isMyth = record.type === "Myth or fact";
  const isLesson = record.type === "Lesson";
  const parents = records.filter((item) => item.type === "Module" && !item.locked);
  const parent = parents.find((item) => item.id === record.parent);
  const change = (key, value) => setRecord((current) => ({ ...current, [key]: value }));
  const invalidUrl = record.url && !/^https?:\/\/[^\s/]+/i.test(record.url);
  const material = {
    ...record,
    title: record.title.trim(),
    summary: isMyth && classification
      ? classification[0].toUpperCase() + classification.slice(1) + ". " + record.summary.trim()
      : record.summary.trim(),
    order: Number(record.order) || 1,
    minutes: Number(record.minutes) || 0,
    date: record.date,
  };
  function submit(event) {
    event.preventDefault();
    const status = event.nativeEvent.submitter?.value || record.status;
    if (!material.title || !parent) return setError("Enter a title and choose the module this item belongs to.");
    if (invalidUrl) return setError("Enter a source URL beginning with https:// or http://.");
    if (status === "Published") {
      if (!plainBody && !record.summary.trim()) return setError("Complete “" + bodyLabel + "” before publishing.");
      if (isMyth && !classification) return setError("Choose Myth or Fact before publishing.");
      if (isLesson && !record.sections?.some((text) => text.trim())) return setError("Add at least one reading paragraph before publishing.");
      if (record.type === "Source" && !record.url) return setError("Add the source link before publishing.");
    }
    save({ ...material, status, date: new Date().toLocaleDateString("en-CA") });
  }
  const field = (key, label, options = {}) => (
    <Field label={label}><input className={input} value={record[key] ?? ""} onChange={(event) => change(key, event.target.value)} {...options} /></Field>
  );
  return <>
    <LearnDialog title={(existing ? "Edit " : "Add ") + record.type.toLowerCase()} close={close}>
      <form className="space-y-4" onSubmit={submit}>
        <div className="rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-slate-700">
          <strong className="block text-rose-900">{parent?.title || record.category || "Learn content"}</strong>
          <p className="mt-1">{guide}</p>
        </div>
        {!parent || existing || !initial.parent ? (
          <Field label="Module *"><select className={input} value={record.parent || ""} required onChange={(event) => {
            const selected = parents.find((item) => item.id === event.target.value);
            setRecord((current) => ({ ...current, parent: event.target.value, category: selected?.category || current.category, order: Math.max(0, ...records.filter((item) => item.parent === event.target.value).map((item) => item.order)) + 1 }));
          }}>
            <option value="">Choose a module</option>
            {parents.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select></Field>
        ) : null}
        {field("title", titleLabel + " *", { required: true, placeholder: titleExample })}
        {isMyth && <Field label="Correct classification">
          <select className={input} value={classification} onChange={(event) => setClassification(event.target.value)}>
            <option value="">Choose Myth or Fact</option><option value="myth">Myth</option><option value="fact">Fact</option>
          </select>
        </Field>}
        <Field label={bodyLabel + (!plainBody && record.status === "Published" ? " *" : "")}>
          <textarea rows={record.type === "Patient story" ? 6 : 4} className={input} placeholder={bodyExample} value={record.summary} onChange={(event) => change("summary", event.target.value)} />
        </Field>
        {isLesson && <>
          <Field label="Reading paragraphs">
            <textarea rows={5} className={input} placeholder="Introduce the topic in the first paragraph. Use a new line for each new section." value={(record.sections || []).join("\n")} onChange={(event) => change("sections", event.target.value.split("\n"))} />
          </Field>
          {field("takeaway", "Key takeaway", { placeholder: "The main idea donors should remember" })}
        </>}
        {field("url", "Source link", { type: "url", placeholder: "https://…" })}
        <details>
          <summary className="learn-disclosure">Attribution and display settings</summary>
          <div className="grid gap-3 p-2 sm:grid-cols-2">
            {field("source", "Source / attribution")}
            {field("minutes", "Estimated minutes", { type: "number", min: 0 })}
            {field("order", "Display order", { type: "number", min: 1, required: true })}
            <Field label="Illustration">
              <select className={input} value={record.image || ""} onChange={(event) => change("image", event.target.value)}>
                <option value="">No illustration</option>
                {record.image && !images.includes(record.image) && <option value={record.image}>Current illustration</option>}
                {images.map((image) => <option key={image} value={image}>{image.replace("learn_", "").replace(".jpg", "").replaceAll("_", " ")}</option>)}
              </select>
            </Field>
            {record.image && <img src={learnImageSrc(record.image)} alt="Selected illustration" className="h-24 rounded-lg object-cover" />}
            <Field label="Editorial review"><select className={input} value={record.review || ""} onChange={(event) => change("review", event.target.value)}><option value="">Awaiting review</option><option>Reviewed</option></select></Field>
            {isLesson && <Field label="Related quiz"><select className={input} value={record.quiz || ""} onChange={(event) => change("quiz", event.target.value)}><option value="">None</option>{records.filter((item) => item.type === "Quiz").map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(record.featured)} onChange={(event) => change("featured", event.target.checked)} />Featured</label>
          </div>
        </details>
        {!contextual && <Field label="Publication status"><select className={input} value={record.status} onChange={(event) => change("status", event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></Field>}
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
          <button type="button" className={button} onClick={close}>Cancel</button>
          <button type="button" className={button} onClick={() => setPreviewOpen(true)} disabled={Boolean(invalidUrl)}>Preview as Donor</button>
          {contextual ? <>
            <button type="submit" value="Draft" className={button}>Save as draft</button>
            <button type="submit" value="Published" className={primary}>Publish {record.type.toLowerCase()}</button>
          </> : <button type="submit" className={primary}>{record.status === "Draft" ? "Save as draft" : "Save " + record.type.toLowerCase()}</button>}
        </div>
      </form>
    </LearnDialog>
    <AnimatePresence>
      {previewOpen && <Motion.div key="item-preview" exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }}>
        <Preview records={[...records.filter((item) => item.id !== record.id), { ...material, parent: "", status: "Published" }]} start={record.id} close={() => setPreviewOpen(false)} authorReview />
      </Motion.div>}
    </AnimatePresence>
  </>;
}

const moduleCategories = {
  "Reading & stories": ["m0", "m1", "m2", "m3"],
  "Blood science": ["m4", "m5", "m8"],
  "Donor preparation": ["m6", "m7", "m9", "m10", "m14"],
  "Donation types": ["m11", "m12"],
  "Practice & answers": ["m13", "m15", "m16", "m17"],
};
function seedCatalog() {
  return initialRecords.map((record) => {
    const group = Object.entries(moduleCategories).find(
      ([, ids]) => ids.includes(record.id) || ids.includes(record.parent),
    );
    return group && ["Learn", "Donation"].includes(record.category)
      ? { ...record, category: group[0] }
      : record;
  });
}

function mythCard(record) {
  if (record.builderTemplate === "Myth vs. fact") {
    const section = (name) =>
      record.sections?.[(record.sectionRoles || record.sectionNames)?.indexOf(name)]?.trim() || "";
    const statement = section("Common misconception");
    const explanation = section("Factual explanation");
    return statement && explanation ? {
      statement,
      explanation: [explanation, ...(record.sections || []).filter((_, index) =>
        !["Common misconception", "Factual explanation"].includes((record.sectionRoles || record.sectionNames)?.[index])
      )].filter((text) => text?.trim()).join("\n\n"),
      isFact: Boolean(record.mythIsFact),
    } : null;
  }
  const answer = record.summary?.match(/^(Myth|Fact)[.:]\s*/i);
  return answer ? {
    statement: record.title,
    explanation: record.summary.slice(answer[0].length),
    isFact: answer[1].toLowerCase() === "fact",
  } : null;
}

function DonorMythCards({ cards }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(null);
  const gesture = useRef(null);
  const card = cards[index % (cards.length || 1)];
  if (!card) return <p className="rounded-xl bg-rose-50 p-4 text-sm">Add a statement and factual explanation to preview the card.</p>;
  const correct = answer === card.isFact;
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-600">Swipe left for myth · right for fact</p>
      <div
        key={index}
        className={"lh-enter flex min-h-[148px] touch-pan-y flex-col justify-center rounded-[18px] border p-5 text-center " +
          (answer === null ? "border-rose-200 bg-[#fff7f8]" : correct ? "border-emerald-500 bg-[#e9f8ef]" : "border-rose-400 bg-rose-50")}
        onPointerDown={(event) => {
          if (answer !== null || !event.isPrimary || event.button !== 0) return;
          gesture.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { gesture.current = null; }}
        onPointerUp={(event) => {
          if (gesture.current === null) return;
          const distance = event.clientX - gesture.current;
          gesture.current = null;
          if (Math.abs(distance) >= 65) setAnswer(distance > 0);
        }}
      >
        <strong className="leading-snug">{card.statement}</strong>
        {answer !== null && (
          <div role="status" className="mt-3">
            <strong className={correct ? "text-emerald-800" : "text-rose-800"}>{correct ? "Correct!" : "Not quite"}</strong>
            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed">{card.explanation}</p>
          </div>
        )}
      </div>
      {answer === null ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={button} onClick={() => setAnswer(false)}>× Myth</button>
          <button type="button" className={primary} onClick={() => setAnswer(true)}>✓ Fact</button>
        </div>
      ) : (
        <button type="button" className={primary + " w-full"} onClick={() => { setIndex(index + 1); setAnswer(null); }}>
          {cards.length > 1 ? "Next card" : "Try again"}
        </button>
      )}
    </div>
  );
}

function DonorFaq({ question, answer }) {
  return (
    <details className="rounded-xl border border-slate-100 bg-white p-2">
      <summary className="learn-disclosure">{question}</summary>
      <p className="whitespace-pre-line px-3 pb-2 text-sm leading-relaxed">{answer}</p>
    </details>
  );
}

function DonorDonationTypes({ records, initialId }) {
  const entries = records.filter((record) => record.type === "Guide entry");
  const [active, setActive] = useState(initialId || entries[0]?.id);
  const reduce = useReducedMotion();
  return <div className="space-y-2">
    {entries.map((entry) => {
      const expanded = active === entry.id;
      const tag = { "Whole blood": "One visit", Platelets: "Apheresis", Plasma: "Apheresis" }[entry.title];
      return <div key={entry.id} className={"overflow-hidden rounded-[15px] border " + (expanded ? "border-rose-200 bg-[#fff7f7]" : "border-slate-200 bg-white")}>
        <button type="button" aria-expanded={expanded} className="flex w-full items-center gap-3 px-3 py-3 text-left text-sm font-semibold" onClick={() => setActive(entry.id)}>
          <FiDroplet aria-hidden="true" className="shrink-0 text-rose-700" size={20} />
          <span className="flex-1">{entry.title}</span>
          {tag && <small className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{tag}</small>}
          <FiChevronDown aria-hidden="true" className={"text-rose-800 motion-safe:transition-transform " + (expanded ? "rotate-180" : "")} />
        </button>
        <AnimatePresence initial={false}>
          {expanded && <Motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.22 }}
            className="overflow-hidden"
          >
            <p className="pb-3 pl-11 pr-3 text-xs leading-relaxed text-slate-700">{entry.summary}</p>
          </Motion.div>}
        </AnimatePresence>
      </div>;
    })}
  </div>;
}

function DonorSection({ module, children, navigate }) {
  const [active, setActive] = useState(0);
  const entry = children[active % Math.max(children.length, 1)];
  const [searchLesson, setSearchLesson] = useState("");
  const [subject, setSubject] = useState("All");
  const library = module.id === "m2";
  const matches = children.filter(
    (r) =>
      r.type !== "Source" &&
      (!library ||
        (r.type === "Lesson" &&
          (subject === "All" ||
            (subject === "Donation"
              ? [
                  "Patient stories",
                  "Donation journey",
                  "Donor wellbeing",
                ].includes(r.category)
              : r.category === subject)) &&
          (r.title + " " + r.summary)
            .toLowerCase()
            .includes(searchLesson.toLowerCase()))),
  );
  const cards = ["m1", "m2", "m3", "m11"].includes(module.id);
  return (
    <section
      id={"donor-" + module.id}
      className="scroll-mt-20 space-y-3 rounded-2xl bg-white p-4 shadow-sm"
    >
      <h4 className="font-extrabold text-slate-900">{module.title}</h4>
      {module.summary && (
        <p className="text-xs text-slate-600">{module.summary}</p>
      )}
      {youtubeVideoId(module.videoUrl || "") && (
        <button type="button" className={button} onClick={() => navigate(module.id)}>Watch &amp; Learn</button>
      )}
      {library && (
        <>
          <input
            aria-label="Search reading lessons"
            placeholder="Search blood, safety, donation…"
            value={searchLesson}
            onChange={(e) => setSearchLesson(e.target.value)}
            className={input}
          />
          <div className="flex gap-2 overflow-x-auto">
            {["All", "Blood basics", "Blood types", "Donation", "Safety"].map(
              (s) => (
                <button
                  key={s}
                  aria-pressed={subject === s}
                  onClick={() => setSubject(s)}
                  className={
                    "shrink-0 rounded-full px-3 py-1 text-xs " +
                    (s === subject
                      ? "bg-rose-800 text-white"
                      : "border border-slate-200")
                  }
                >
                  {s}
                </button>
              ),
            )}
          </div>
          {!matches.length && <p>No lessons match that search.</p>}
        </>
      )}
      {module.locked ? (
        <p className="text-xs text-slate-500">Managed by the mobile app</p>
      ) : cards ? (
        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
          {matches.map((r) => (
            <button
              key={r.id}
              onClick={() => navigate(r.id)}
              className="w-44 shrink-0 snap-start overflow-hidden rounded-xl border border-rose-100 text-left"
            >
              {r.image && (
                <img
                  alt=""
                  src={learnImageSrc(r.image)}
                  className="h-24 w-full object-cover"
                />
              )}
              <span className="block p-3">
                <small className="text-rose-800">{r.category}</small>
                <strong className="block text-sm">{r.title}</strong>
                {library && (
                  <span className="mt-2 block text-xs leading-relaxed text-slate-600">
                    {r.summary} · {r.minutes} min
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      ) : module.id === "m12" ? (
        <>
          <DonorDonationTypes records={children} />
          {children.filter((entry) => entry.type === "Quiz").map((entry) => (
            <button type="button" key={entry.id} className={button} onClick={() => navigate(entry.id)}>{entry.title}</button>
          ))}
        </>
      ) : module.id === "m17" ? (
        children.map((r) => <DonorFaq key={r.id} question={r.title} answer={r.summary} />)
      ) : module.id === "m7" ? (
        children.map((r) =>
          r.type === "Checklist item" ? (
            <label key={r.id} className="flex gap-2 text-sm">
              <input type="checkbox" />
              {r.title}
            </label>
          ) : (
            <button
              key={r.id}
              className={button}
              onClick={() => navigate(r.id)}
            >
              {r.title}
            </button>
          ),
        )
      ) : module.id === "m13" || module.builderTemplate === "Myth vs. fact" ? (
        <DonorMythCards cards={(module.id === "m13" ? children : [module]).map(mythCard).filter(Boolean)} />
      ) : entry ? (
        <>
          <div className="flex gap-2 overflow-x-auto">
            {children.map((r, i) => (
              <button
                key={r.id}
                aria-pressed={entry.id === r.id}
                onClick={() => setActive(i)}
                className={
                  "shrink-0 rounded-full px-3 py-1 text-xs font-bold " +
                  (entry.id === r.id
                    ? "bg-rose-800 text-white"
                    : "bg-rose-50 text-rose-900")
                }
              >
                {["m9", "m10", "m14"].includes(module.id)
                  ? i + 1
                  : r.type === "Quiz"
                    ? "Quiz"
                    : r.title}
              </button>
            ))}
          </div>
          <strong className="block text-sm">{entry.title}</strong>
          <p className="lh-enter text-sm leading-relaxed" key={entry.id}>
            {entry.summary}
          </p>
          {entry.type === "Quiz" && (
            <button className={primary} onClick={() => navigate(entry.id)}>
              Start quiz
            </button>
          )}
        </>
      ) : (
        <button className={button} onClick={() => navigate(module.id)}>
          Read module
        </button>
      )}
    </section>
  );
}

const subjects = [
  {
    name: "Reading & stories",
    detail: "Illustrated lessons, featured topics and patient stories.",
    icon: FiBookOpen,
    color: "#7B0017", glow: "#F80034",
    image: "learn_childbirth.jpg",
  },
  {
    name: "Blood science",
    detail: "Meet blood components and explore ABO and Rh groups.",
    icon: FiDroplet,
    color: "#B20053", glow: "#FF005D",
    image: "learn_blood_type.jpg",
  },
  {
    name: "Donor preparation",
    detail: "Follow a visit from preparation through recovery.",
    icon: FiCompass,
    color: "#CC0000", glow: "#FF9640",
    image: "learn_donation_journey.jpg",
  },
  {
    name: "Donation types",
    detail: "Explore whole blood, plasma and platelet donation.",
    icon: FiHeart,
    color: "#920094", glow: "#FF006F",
    image: "learn_emergency_surgery.jpg",
  },
  {
    name: "Practice & answers",
    detail: "Check your knowledge, uncover myths and find answers.",
    icon: FiHelpCircle,
    color: "#750000", glow: "#FF233D",
    image: "learn_quick_quiz.jpg",
  },
];
const moduleChildTypes = {
  m0: "Fact", m1: "Featured topic", m2: "Lesson", m3: "Patient story",
  m4: "Guide entry", m5: "Guide entry", m6: "Eligibility entry",
  m7: "Checklist item", m9: "Timeline step", m10: "Guide entry",
  m11: "Donation type", m12: "Guide entry", m13: "Myth or fact",
  m14: "Guide entry", m15: "Quiz", m17: "FAQ",
};

function childType(record) {
  return record.type === "Lesson" ? "Quiz" : moduleChildTypes[record.id] || "Lesson";
}

function LearningHub({ records, preview, add, edit }) {
  const watchLabel = "Watch & Learn";
  const [subject, choose] = useState(""),
    [term, search] = useState(""),
    [moduleId, enter] = useState("");
  const region = useRef(null);
  const draftRecords = records.filter((r) => r.status === "Draft");
  const draftAncestors = new Set();
  const byId = new Map(records.map((record) => [record.id, record]));
  for (const draft of draftRecords) {
    let parent = draft.parent;
    while (parent && !draftAncestors.has(parent)) {
      draftAncestors.add(parent);
      parent = byId.get(parent)?.parent;
    }
  }
  const visible = ordered(records.filter((r) =>
    r.status === "Draft" || draftAncestors.has(r.id) || published(r, records),
  ));
  function category(r, seen = new Set()) {
    const fallback = r.category || "Uncategorized";
    if (seen.has(r.id)) return fallback;
    seen.add(r.id);
    if (!r.parent)
      return (
        subjects.find((s) => moduleCategories[s.name].includes(r.id))?.name ||
        fallback
      );
    const parent = visible.find((x) => x.id === r.parent);
    return parent ? category(parent, seen) : fallback;
  }
  const names = [
    ...new Set([
      ...subjects.map((s) => s.name),
      ...visible.filter((r) => !r.parent).map((r) => category(r)),
    ]),
  ];
  const info = (name) =>
    name === watchLabel ? { detail: "Watch donor education videos and try their linked quizzes." } :
    subjects.find((s) => s.name === name) || {
      name,
      detail: "Explore published modules and reading materials.",
      icon: FiBookOpen,
      color: "#7B0017", glow: "#F80034",
      image: "learn_donation_journey.jpg",
    };
  const module = visible.find((r) => r.id === moduleId);
  const watchView = subject === watchLabel;
  const videoLessons = visible.filter((r) => r.type === "Module" && (youtubeVideoId(r.videoUrl || "") || r.watchLesson));
  const list = visible.filter(
    (r) =>
      (!subject || (watchView ? videoLessons.includes(r) : category(r) === subject)) &&
      (!module || r.parent === module.id) &&
      (term.trim()
        ? (r.title + " " + (r.summary || ""))
            .toLowerCase()
            .includes(term.trim().toLowerCase())
        : module || !r.parent),
  );
  const move = (name, id = "") => {
    choose(name);
    enter(id);
    search("");
    region.current?.scrollIntoView({ block: "start" });
  };
  const open = (r) => {
    if (watchView && !published(r, records)) edit(r);
    else if (watchView) preview(r.id);
    else if (r.type === "Module" && !r.locked)
      move(category(r), r.id);
    else if (published(r, records)) preview(r.id);
    else if (!r.locked) edit(r);
  };
  return (
    <section className="space-y-5" ref={region}>
      {!subject && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {names.map((name, i) => {
            const s = info(name);
            return (
              <button
                key={name}
                className="lh-subject text-left"
                style={{
                  "--accent": s.color,
                  "--glow": s.glow,
                  "--delay": i * 35 + "ms",
                }}
                onClick={() => move(name)}
              >
                <span className="grid size-10 place-items-center rounded-xl bg-white/20"><s.icon size={23} aria-hidden="true" /></span>
                <h3 className="mt-4 font-bold">{name}</h3>
                <p className="my-2 text-sm text-white/95">{s.detail}</p>
                <span className="mt-auto flex items-center justify-between pt-2 text-xs font-bold">
                  {
                    visible.filter((r) => !r.parent && category(r) === name)
                      .length
                  }{" "}
                  modules
                  {draftRecords.some((r) => category(r) === name) && (
                    <span className="rounded-full bg-white/20 px-2 py-1">
                      Drafts ({draftRecords.filter((r) => category(r) === name).length})
                    </span>
                  )}
                  <FiArrowRight />
                </span>
              </button>
            );
          })}
        </div>
      )}
      {!subject && (
        <button type="button" onClick={() => move(watchLabel)} className="flex w-full items-center gap-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-left hover:border-rose-400 hover:bg-rose-50">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#870013] text-white"><FiPlayCircle size={23} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><strong className="block text-slate-950">{watchLabel}</strong><span className="text-sm text-slate-600">Find video lessons and open them in Donor Preview.</span></span>
          <span className="hidden text-sm font-semibold text-rose-900 sm:inline">{videoLessons.length} {videoLessons.length === 1 ? "video lesson" : "video lessons"}</span>
          <FiArrowRight aria-hidden="true" className="shrink-0 text-rose-900" />
        </button>
      )}
      {subject && (
        <header className="lh-enter overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <nav aria-label="Learning breadcrumb" className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5 text-sm font-medium text-slate-600 sm:px-6">
            <button
              type="button"
              aria-label={module ? "Back to category" : "Back to learning hub"}
              className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-800"
              onClick={() => move(module ? subject : "")}
            >
              <FiArrowLeft aria-hidden="true" />
            </button>
            <button type="button" className="px-1 py-1 hover:text-rose-800 hover:underline" onClick={() => move("")}>Learning hub</button>
            {module && (
              <>
                <span aria-hidden="true" className="text-slate-400">/</span>
                <button type="button" className="px-1 py-1 hover:text-rose-800 hover:underline" onClick={() => move(subject)}>{subject}</button>
              </>
            )}
          </nav>
          <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0 space-y-1.5">
              <h2 className="break-words text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl">{module?.title || subject}</h2>
              {(module?.summary || !module) && (
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">{module ? module.summary : info(subject).detail}</p>
              )}
            </div>
            {watchView && (
              <button type="button" className={primary} onClick={() => add("Module", "Reading & stories", "", true)}>
                <FiPlus aria-hidden="true" /> Add video lesson
              </button>
            )}
            {module && !module.locked && (
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {module?.status === "Draft" && (
                  <button type="button" className={button} onClick={() => edit(module)}>Continue editing draft</button>
                )}
                {published(module, records) && (module.sections?.some((text) => text.trim()) || module.body || module.quiz || module.videoUrl) && (
                  <button type="button" className={button} onClick={() => preview(module.id)}>Preview as Donor</button>
                )}
                <button
                  type="button"
                  className={primary + " min-h-11 min-w-11 !p-2.5"}
                  aria-label={"Add " + childType(module).toLowerCase()}
                  title={"Add " + childType(module).toLowerCase()}
                  onClick={() => add(childType(module), subject, module.id)}
                >
                  <FiPlus size={20} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </header>
      )}
      <label className="learn-search flex items-center gap-3 rounded-xl border border-slate-300 bg-white px-4">
        <FiSearch />
        <input
          className="w-full py-3"
          placeholder={watchView ? "Search video lessons" : "Search lessons, guides and questions"}
          aria-label="Search learning hub"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {!subject && !term && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Featured learning</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {visible
              .filter((r) => r.featured)
              .map((r) => (
                <button
                  key={r.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 text-left"
                  onClick={() => open(r)}
                >
                  {r.image && (
                    <img
                      className="h-20 w-20 rounded-lg object-cover"
                      alt=""
                      src={learnImageSrc(r.image)}
                    />
                  )}
                  <span>
                    <small>{r.category}</small>
                    <strong className="block">{r.title}</strong>
                  </span>
                </button>
              ))}
          </div>
        </section>
      )}
      {(subject || term) && (
        <div
          key={subject + moduleId}
          className={watchView ? "lh-enter grid gap-4 lg:grid-cols-2" : "lh-enter grid gap-3 sm:grid-cols-2"}
        >
          {list.map((r) => {
            if (watchView) {
              const videoId = youtubeVideoId(r.videoUrl || "");
              return (
                <button
                  key={r.id}
                  type="button"
                  className="group grid h-28 min-w-0 grid-cols-[36%_minmax(0,1fr)] overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-800 sm:h-32"
                  onClick={() => open(r)}
                >
                  <span className="relative grid min-h-0 place-items-center overflow-hidden bg-gradient-to-br from-[#870013] to-slate-950">
                    {videoId && (
                      <img
                        key={videoId}
                        src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        onError={(event) => { event.currentTarget.hidden = true; }}
                        className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                      />
                    )}
                    <span className="relative grid size-12 place-items-center rounded-full bg-slate-950/65 text-white ring-1 ring-white/40 transition-colors group-hover:bg-[#870013]">
                      <FiPlayCircle size={27} aria-hidden="true" />
                    </span>
                  </span>
                  <span className="learn-video-panel flex min-w-0 flex-col justify-center px-3 sm:px-5">
                    <strong className="block truncate text-base leading-snug text-slate-900" title={r.title}>{r.title}</strong>
                    {r.summary && <span className="mt-1 block truncate text-sm text-slate-600" title={r.summary}>{r.summary}</span>}
                    {r.status !== "Published" && (
                      <span className="mt-2 self-start rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900">{r.status}</span>
                    )}
                  </span>
                </button>
              );
            }
            return (
            <div key={r.id} className="flex min-w-0 items-start gap-2 rounded-xl border border-slate-200 bg-white p-4">
            <button
              className="min-w-0 flex-1 text-left"
              onClick={() => open(r)}
            >
              {module ? (
                r.minutes ? <small className="text-slate-600">{r.minutes} min</small> : null
              ) : (
                <small className="text-rose-800">
                  {r.type === "Module" && Object.values(moduleCategories).some((ids) => ids.includes(r.id)) ? "Section" : r.type}
                  {r.minutes ? " · " + r.minutes + " min" : ""}
                </small>
              )}
              {r.status !== "Published" && (
                <span className="ml-2 rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900">{r.status}</span>
              )}
              {draftRecords.some((draft) => draft.parent === r.id) && (
                <span className="ml-2 text-xs font-semibold text-amber-900">
                  Drafts ({draftRecords.filter((draft) => draft.parent === r.id).length})
                </span>
              )}
              <strong className="my-1 block">{r.title} →</strong>
              <span className="text-sm text-slate-600">
                {r.summary || category(r)}
              </span>
            </button>
            {module && !r.locked && r.type === "Lesson" && (
              <button
                type="button"
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-rose-100 bg-rose-50 text-rose-800 hover:bg-rose-100"
                aria-label={"Add " + childType(r).toLowerCase() + " to " + r.title}
                title={"Add " + childType(r).toLowerCase()}
                onClick={() => add(childType(r), category(r), r.id)}
              >
                <FiPlus aria-hidden="true" />
              </button>
            )}
            </div>
            );
          })}
          {!list.length && (
            <p>
              {watchView && !term.trim() ? "No video lessons yet. Use Add video lesson to get started." : module && !term.trim() ? "No items in this section yet. Use + to add one." : "No topics match this search."}{" "}
              <button className="underline" onClick={() => move("")}>
                Browse all categories
              </button>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
const heroGlassAction =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-bold text-white shadow-sm backdrop-blur-md hover:bg-white/25";

const learnStyles = `
.learn-disclosure{display:flex;align-items:center;gap:10px;min-height:42px;padding:9px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;color:#334155;font-size:.875rem;font-weight:700;cursor:pointer;list-style:none}
.learn-disclosure::-webkit-details-marker{display:none}
.learn-disclosure::after{content:"";margin-left:auto;width:8px;height:8px;border-right:2px solid #870013;border-bottom:2px solid #870013;transform:rotate(45deg);transition:transform .16s ease;flex:none}
.learn-disclosure:hover,details[open]>.learn-disclosure{border-color:#f0bec9;background:#fff1f4;color:#870013}
details[open]>.learn-disclosure::after{transform:rotate(225deg)}
details[open]>.learn-disclosure{margin-bottom:6px}
@media(prefers-reduced-motion:reduce){.learn-disclosure::after{transition:none}}
.learn-dialog.learn-dialog-glass{background:radial-gradient(ellipse at 85% 14%,#fac0d59e,transparent 56%),radial-gradient(ellipse at 12% 88%,#ffd1ba85,transparent 50%),#fff8facc;backdrop-filter:blur(24px)}
.learn-dialog.learn-dialog-glass::backdrop{background:#27101fd1;backdrop-filter:blur(32px)}
.learn-dialog.learn-dialog-glass[data-leaving=true]{animation:learn-preview-close .18s ease-in both}
@keyframes learn-preview-close{to{opacity:0;transform:translateY(12px) scale(.97)}}
.learn-dialog-glass .learn-phone{height:min(calc(92dvh - 9rem),800px)}
.learn-summary-card{position:relative;isolation:isolate;overflow:hidden}
.learn-summary-card::before,.learn-summary-card::after{content:"";position:absolute;pointer-events:none;z-index:-1;inset:-35% -12% -35% 38%;mask-image:linear-gradient(to right,transparent,#0008 25%,#000 60%);animation:learn-bokeh 5.5s ease-in-out infinite alternate}
.learn-summary-card::before{background:radial-gradient(ellipse at 59% 39%,#f46a8bd4,transparent 54%),radial-gradient(ellipse at 80% 68%,#ffabbfdc,transparent 49%);animation-delay:var(--bokeh-delay)}
.learn-summary-card::after{background:radial-gradient(ellipse at 69% 62%,#ec527b88,transparent 51%),radial-gradient(ellipse at 86% 31%,#ffd5b895,transparent 36%);animation-duration:7.5s;animation-direction:alternate-reverse;animation-delay:var(--bokeh-delay)}
@keyframes learn-bokeh{0%{transform:translate(-13%,-17%) scale(.94)}50%{transform:translate(6%,13%) scale(1.13)}100%{transform:translate(15%,-8%) scale(1.02)}}
@media(prefers-reduced-motion:reduce){.learn-summary-card::before,.learn-summary-card::after{animation:none}}
.learn-hero-photos{position:absolute;inset:0 0 0 12%;z-index:-2;pointer-events:none;overflow:hidden;border-radius:inherit;mask-image:linear-gradient(to right,transparent 0%,#0006 30%,black 68%)}
.learn-hero-photos img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:70% 48%}
.learn-hero-photos img:nth-child(2){opacity:0;animation:learn-hero-second 24s ease-in-out infinite}
.learn-hero-photos img:nth-child(3){opacity:0;animation:learn-hero-third 24s ease-in-out infinite}
.learn-hero-shade{position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;background:linear-gradient(90deg,#361321 0%,#361321eb 30%,#361321ae 64%,#260a1590 100%)}
@keyframes learn-hero-second{0%,23%,70%,100%{opacity:0}34%,59%{opacity:1}}
@keyframes learn-hero-third{0%,54%,99%,100%{opacity:0}65%,88%{opacity:1}}
@media(prefers-reduced-motion:reduce){.learn-hero-photos img:nth-child(n+2){animation:none}}
@font-face{font-family:LearnGoogle;src:url('/learn/GoogleSans-Regular.ttf')}@font-face{font-family:LearnGoogle;font-weight:700;src:url('/learn/GoogleSans-Bold.ttf')}
.learn-hub button,.learn-dialog button{transition:transform .12s,background .16s,box-shadow .16s;cursor:pointer}
.learn-hub button:active,.learn-dialog button:active{transform:scale(.98)}
.learn-hub :focus-visible,.learn-dialog :focus-visible{outline:3px solid #870013;outline-offset:2px}
.learn-hub .learn-search:focus-within{border-color:#870013;box-shadow:0 0 0 2px #87001326}
.learn-hub .learn-search input:focus-visible{outline:none}
@media(forced-colors:active){.learn-hub .learn-search:focus-within{outline:2px solid Highlight;outline-offset:2px}}
.lh-subject{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;min-height:168px;padding:18px;background:var(--accent);color:white;border-radius:16px;box-shadow:0 1px 3px #0002;animation:learn-rise .28s backwards;animation-delay:var(--delay)}
.lh-subject::before,.lh-subject::after{content:"";position:absolute;pointer-events:none;z-index:-1}
.lh-subject::before{inset:-48%;background:radial-gradient(ellipse at 70% 38%,var(--glow),transparent 45%),radial-gradient(ellipse at 31% 65%,#ff3266,transparent 36%),radial-gradient(ellipse at 28% 22%,#430016,transparent 48%);animation:learn-mesh 7s ease-in-out infinite alternate;animation-delay:calc(-35 * var(--delay))}
.lh-subject::after{inset:0;background:linear-gradient(120deg,#18000d80,#18000d38);z-index:-1}
@keyframes learn-mesh{0%{transform:translate(-19%,-10%) rotate(-12deg)}50%{transform:translate(5%,12%) rotate(3deg)}100%{transform:translate(20%,-7%) rotate(14deg)}}
.learn-video-panel{position:relative;isolation:isolate;overflow:hidden;background:white}
.learn-video-panel::before{content:"";position:absolute;z-index:-1;pointer-events:none;inset:-38% -30%;background:radial-gradient(ellipse at 76% 38%,#fda4af9c,transparent 38%),radial-gradient(ellipse at 67% 84%,#fecdd3bf,transparent 43%),radial-gradient(ellipse at 94% 66%,#f8717166,transparent 34%);animation:learn-mesh 6s ease-in-out infinite alternate}
@media(prefers-reduced-motion:reduce){.learn-video-panel::before{animation:none}}
@media(prefers-reduced-motion:reduce){.lh-subject::before{animation:none}}
.lh-subject:hover{transform:translateY(-3px);box-shadow:0 6px 14px #15203612}.lh-enter{animation:learn-rise .26s ease-out}
.learn-dialog{animation:learn-rise .25s ease-out}.learn-dialog::backdrop{background:#16203080;animation:learn-fade .24s}.learn-dialog[data-leaving=true]{animation:learn-rise .18s ease-in reverse both}.learn-dialog[data-leaving=true]::backdrop{animation:learn-fade .18s reverse both}
.learn-phone{font-family:LearnGoogle,sans-serif;position:relative;margin:auto;width:min(100%,390px);height:min(76dvh,800px);display:flex;flex-direction:column;border:3px solid #30323b;border-radius:26px;overflow:hidden;background:#f7f7f7}
.learn-screen{min-height:0;flex:1;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
@keyframes learn-rise{from{opacity:0;transform:translateY(10px) scale(.978)}to{opacity:1;transform:none}}@keyframes learn-fade{from{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.learn-hub *,.learn-dialog *,.learn-dialog,.learn-dialog::backdrop{animation-duration:.001ms!important;animation-delay:0s!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}
`;
function PreviewOrder({item, siblings, move, children}) {
  const index=siblings.findIndex(r=>r.id===item.id);
  const transfer="application/x-vella-learn";
  return <div className="rounded-xl border border-dashed border-rose-300 bg-white p-2"
    onDragOver={e=>{if(e.dataTransfer.types.includes(transfer))e.preventDefault()}}
    onDrop={e=>{e.preventDefault();const source=e.dataTransfer.getData(transfer);if(siblings.some(r=>r.id===source))move(source,item.id)}}>
    <div className="mb-1 flex items-center justify-between gap-2 text-xs text-slate-600"><span draggable onDragStart={e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData(transfer,item.id)}} className="cursor-grab rounded bg-rose-50 px-2 py-2 font-semibold">⠿ Drag to reorder</span>
    <span><button type="button" className="px-2 py-1 disabled:opacity-30" aria-label={"Move "+item.title+" up"} disabled={index<1} onClick={()=>move(item.id,siblings[index-1].id)}>↑</button>
    <button type="button" className="px-2 py-1 disabled:opacity-30" aria-label={"Move "+item.title+" down"} disabled={index===siblings.length-1} onClick={()=>move(item.id,siblings[index+1].id)}>↓</button></span></div>{children}</div>;
}
function DonorQuiz({ questions }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const question = questions[index];
  const answer = answers[index];
  const answered = answer !== undefined;
  const correct = answered && answer === question?.answer;
  const score = answers.filter((choice, i) => choice === questions[i]?.answer).length;
  if (!questions.length) return <p className="rounded-xl bg-rose-50 p-3 text-sm">Add questions to preview this quiz.</p>;
  if (!question) {
    const passingScore = Math.ceil(questions.length * 0.8);
    return (
      <section className="lh-enter rounded-2xl border border-rose-100 bg-rose-50 p-5 text-center">
        <h4 className="text-lg font-bold">{score >= passingScore ? "Quiz passed!" : "Quiz complete"}</h4>
        <p role="status" className="my-2 text-sm">{score} of {questions.length} correct · {passingScore} needed to pass</p>
        <button type="button" className={primary} onClick={() => { setIndex(0); setAnswers([]); }}>Try again</button>
      </section>
    );
  }
  return (
    <section className="space-y-3" aria-label="Quiz">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
        <span>Question {index + 1} of {questions.length}</span>
        <span>{Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100)}%</span>
      </div>
      <progress aria-label="Quiz progress" className="block h-2 w-full accent-[#c80017]" max={questions.length} value={index + (answered ? 1 : 0)} />
      <div key={index} className="lh-enter space-y-2.5">
        <h4 className="text-base font-bold leading-snug">{question.prompt}</h4>
        {question.options.map((option, i) => {
          const right = answered && i === question.answer;
          const wrong = answered && i === answer && !right;
          return (
            <button
              type="button"
              key={i}
              disabled={answered}
              onClick={() => setAnswers((previous) => previous.length === index ? [...previous, i] : previous)}
              className={"flex min-h-11 w-full items-center justify-between gap-3 rounded-[14px] border px-3.5 py-3 text-left text-sm font-semibold motion-safe:transition-colors motion-safe:duration-[220ms] disabled:cursor-default " +
                (right ? "border-emerald-600 bg-[#e9f8ef] text-emerald-900" : wrong ? "border-rose-500 bg-rose-50 text-rose-900" : "border-slate-200 bg-white text-slate-700 enabled:hover:bg-rose-50")}
            >
              {option}
              {right && <><FiCheckCircle aria-hidden="true" className="shrink-0 text-emerald-700" /><span className="sr-only">Correct answer</span></>}
              {wrong && <><FiX aria-hidden="true" className="shrink-0 text-rose-700" /><span className="sr-only">Incorrect answer</span></>}
            </button>
          );
        })}
        {answered && (
          <div className="lh-enter space-y-3">
            <div role="status" className={"rounded-xl border p-3 text-sm " + (correct ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-rose-200 bg-rose-50 text-rose-900")}>
              <strong>{correct ? "Correct!" : "Not quite"}</strong>
              <p className="mt-1 leading-relaxed">{question.explanation}</p>
            </div>
            <button type="button" className={primary + " w-full"} onClick={() => setIndex(index + 1)}>
              {index + 1 === questions.length ? "See results" : "Next question"} <FiArrowRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function Preview({ records, start, close, updateRecords, authorReview=false }) {
  const [editing,setEditing]=useState(false);
  function updateText(record,key,value,paragraph){
    if(record.locked)return;
    updateRecords(all=>all.map(r=>r.id===record.id?{...r,[key]:paragraph===undefined?value:r.sections.map((text,i)=>i===paragraph?value:text),date:new Date().toLocaleDateString("en-CA")}:r));
  }
  function textField(record,key,paragraph){
    const value=paragraph===undefined?record[key]:record.sections[paragraph];
    if(!editing || record.locked)return value;
    return <textarea aria-label={paragraph===undefined?"Edit "+key:"Edit paragraph "+(paragraph+1)} rows={1} value={value||""} placeholder={"Add "+key} style={{fieldSizing:"content"}} className="block w-full resize-y rounded border border-dashed border-rose-300 bg-rose-50/30 px-1.5 py-1 [font:inherit]" onChange={e=>updateText(record,key,e.target.value,paragraph)} onBlur={()=>{if(key==="title" && !value.trim())updateText(record,key,"Untitled "+record.type.toLowerCase())}}/>;
  }
  function move(source,target){
    if(source===target)return;
    updateRecords(all=>{
      const item=all.find(r=>r.id===source),dest=all.find(r=>r.id===target);
      if(!item||!dest||item.locked||dest.locked||item.parent!==dest.parent)return all;
      const siblings=ordered(all.filter(r=>r.parent===item.parent));
      const movable=siblings.filter(r=>!r.locked && published(r,all) && (r.parent || r.id!=="m0"));
      const from=movable.findIndex(r=>r.id===source),to=movable.findIndex(r=>r.id===target);
      if(from<0||to<0)return all;
      movable.splice(to,0,movable.splice(from,1)[0]);
      const ids=new Set(movable.map(r=>r.id));let cursor=0;
      const positions=new Map(siblings.map((r,i)=>[ids.has(r.id)?movable[cursor++].id:r.id,i+1]));
      return all.map(r=>positions.has(r.id)?{...r,order:positions.get(r.id)}:r);
    });
  }
  const [id, open] = useState(start),
    [query, search] = useState(""),
    [category, filter] = useState("");
  const [index, step] = useState(0);
  const visible = ordered(records.filter((r) => published(r, records)));
  const selected = visible.find((r) => r.id === id);
  const videoId = youtubeVideoId(selected?.videoUrl || "");
  const directQuiz = selected?.type === "Quiz"
    ? selected
    : selected?.builderTemplate === "Knowledge check" && !videoId && !selected.sections?.some((text) => text.trim())
      ? visible.find((r) => r.id === selected.quiz && r.type === "Quiz")
      : null;
  const sheet = useRef(null),
    feed = useRef(null),
    goingBack = useRef(false),
    backAnimation = useRef(null),
    history = useRef([]),
    opener = useRef(null);
  const reduce = useReducedMotion();
  useLayoutEffect(() => {
    if (id) {
      sheet.current?.focus({ preventScroll: true });
      sheet.current?.scrollTo(0, 0);
    } else {
      opener.current?.focus({ preventScroll: true });
    }
    if (goingBack.current && !reduce) {
      const screen = id ? sheet.current : feed.current;
      screen?.animate(
        [{ opacity: 0, transform: "translateX(-10px)" }, { opacity: 1, transform: "translateX(0)" }],
        { duration: 190, easing: "ease-out" },
      );
    }
    goingBack.current = false;
  }, [id, reduce]);
  function closePreview() {
    backAnimation.current?.cancel();
    backAnimation.current = null;
    close();
  }
  function back() {
    if (backAnimation.current) return;
    const returnToPrevious = () => {
      goingBack.current = true;
      open(history.current.pop() || "");
      step(0);
    };
    if (reduce || !sheet.current) {
      returnToPrevious();
      return;
    }
    const animation = sheet.current.animate(
      [{ opacity: 1, transform: "translateX(0)" }, { opacity: 0, transform: "translateX(12px)" }],
      { duration: 130, easing: "ease-in", fill: "forwards" },
    );
    backAnimation.current = animation;
    animation.finished.then(() => {
      if (backAnimation.current !== animation) return;
      backAnimation.current = null;
      returnToPrevious();
    }).catch(() => {});
  }
  const navigate = (key) => {
    if (!id) opener.current = document.activeElement;
    history.current.push(id);
    open(key);
    step(0);
  };
  const list = selected
    ? visible.filter((r) => r.parent === id)
    : visible.filter(
        (r) =>
          (query || category || !r.parent) &&
          (!category || r.category === category) &&
          r.title.toLowerCase().includes(query.toLowerCase()),
      );
  const facts = visible.filter((r) => r.parent === "m0" && r.type === "Fact");
  const fact = facts[index % Math.max(1, facts.length)];
  const showMythCards = !editing && (
    selected?.builderTemplate === "Myth vs. fact" ||
    selected?.id === "m13" ||
    (selected?.type === "Myth or fact" && mythCard(selected))
  );
  const donationExplorer = !editing && (selected?.id === "m12" || selected?.parent === "m12");
  const donationModule = donationExplorer && visible.find((record) => record.id === "m12");
  const donationEntries = donationModule ? visible.filter((record) => record.parent === donationModule.id) : [];
  const readingSections = (selected?.sections || [])
    .map((text, index) => ({ text, index }))
    .filter(({ text }) => editing || text.trim());
  const faqItem = !editing && selected?.type === "FAQ";
  const faqTemplate = !editing && selected?.builderTemplate === "FAQ";
  const faqQuestion = faqTemplate && readingSections.find(({ index }) => selected.sectionNames?.[index] === "Question");
  const faqAnswer = faqTemplate && readingSections.find(({ index }) => selected.sectionNames?.[index] === "Answer");
  const faqDetail = faqTemplate && readingSections.find(({ index }) => selected.sectionNames?.[index] === "Additional explanation");
  const faqSections = faqQuestion && faqAnswer
    ? readingSections.filter(({ index }) => ![faqQuestion.index, faqAnswer.index, faqDetail?.index].includes(index))
    : readingSections;

  return (
    <LearnDialog glass={authorReview} title="Donor preview" narrow close={closePreview} dismiss={id && (!directQuiz || !authorReview || id !== start) ? back : closePreview}>
      {!authorReview && !directQuiz && (
        <div className="mb-2 flex items-center justify-end gap-2 px-2">
          {editing && <small role="status" className="mr-auto">Edits saved in this session</small>}
          <button aria-pressed={editing} className={editing ? primary : button} onClick={() => setEditing(value => !value)}>{editing ? "Done editing" : "Edit preview"}</button>
        </div>
      )}
      <div className="learn-phone">
        {directQuiz ? (
          <div ref={sheet} tabIndex={-1} className="learn-screen space-y-4 bg-white px-4 py-4">
            {(!authorReview || id !== start) && (
              <button type="button" className={button} onClick={back}>
                <FiArrowLeft aria-hidden="true" /> Back
              </button>
            )}
            <h3 className="text-xl font-bold">{selected.type === "Quiz" ? directQuiz.title : selected.title}</h3>
            <DonorQuiz key={directQuiz.id} questions={directQuiz.questions || []} />
          </div>
        ) : <>
        <div ref={feed} className="learn-screen" hidden={Boolean(selected)}>
          <div className="relative overflow-hidden rounded-b-[30px] bg-gradient-to-br from-[#7b0924] via-[#bb173b] to-[#ec5269] p-5 text-white">
            <div className="relative">
              <div className="mb-5 flex items-center gap-3">
                <img
                  alt="VELLA"
                  className="mr-auto size-9 object-contain"
                  src="/learn/vella_logo.png"
                />
                <FiBell aria-hidden />
                <FiMenu aria-hidden />
              </div>
              <p className="text-xs font-bold tracking-widest">
                VELLA LEARNING LAB
              </p>
              <h3 className="my-2 text-3xl font-black">
                Knowledge
                <br />
                Saves Lives
              </h3>
              <p className="text-sm">
                Explore blood science, donation, and the care behind every unit.
              </p>
            </div>
          </div>
          <div className="space-y-4 p-4">
            <h4 className="font-bold">Jump into a topic</h4>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {[
                ["Lessons", "m2"],
                ["Blood basics", "m4"],
                ["Eligibility", "m6"],
                ["Quick quiz", "m15"],
              ]
                .filter(([, key]) => visible.some((r) => r.id === key))
                .map(([label, key]) => (
                  <button
                    key={key}
                    className={button + " shrink-0 rounded-full"}
                    onClick={() => {
                      if (key === "m15") {
                        const quiz = visible.find(
                          (r) => r.parent === key && r.type === "Quiz",
                        );
                        if (quiz) {
                          navigate(quiz.id);
                          return;
                        }
                      }
                      search("");
                      filter("");
                      requestAnimationFrame(() =>
                        document
                          .getElementById("donor-" + key)
                          ?.scrollIntoView({ block: "start" }),
                      );
                    }}
                  >
                    {label}
                  </button>
                ))}
            </div>
            {fact && (
              <aside className="space-y-2 rounded-xl bg-rose-50 p-4">
                <h4 className="font-bold">Did You Know?</h4>
                <strong className="text-sm">{textField(fact,"title")}</strong>
                <p className="text-sm">{textField(fact,"summary")}</p>
                {facts.length > 1 && (
                  <button className={button} onClick={() => step(index + 1)}>
                    Next fact
                  </button>
                )}
              </aside>
            )}
            <details>
              <summary className="learn-disclosure">
                Find published topics
              </summary>
              <input
                aria-label="Search published topics"
                className={input}
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Search Learn"
              />
              <select
                aria-label="Published topic category"
                className={input}
                value={category}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">All categories</option>
                {[...new Set(visible.map((r) => r.category))].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </details>
            {!query &&
              !category &&
              visible
                .filter((r) => !r.parent && r.id !== "m0")
                .map(module=>{
                  const children=visible.filter(r=>r.parent===module.id);
                  const section=<DonorSection key={module.id} module={module} children={children} navigate={navigate}/>;
                  if(!editing || module.locked)return section;
                  return <PreviewOrder key={module.id} item={module} siblings={visible.filter(r=>!r.parent&&!r.locked&&r.id!=="m0")} move={move}>
                    <button className={button} onClick={()=>navigate(module.id)}>Edit {module.title}</button>{section}
                  </PreviewOrder>;
                })}{" "}
            {list
              .filter(
                (r) =>
                  !selected && (query || category) && r.id !== selected?.quiz,
              )
              .map((r) => (
                <button
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-rose-300"
                  key={r.id}
                  onClick={() => navigate(r.id)}
                >
                  {r.image && (
                    <img
                      alt=""
                      className="size-14 rounded-lg object-cover"
                      src={learnImageSrc(r.image)}
                    />
                  )}
                  <span className="flex-1">
                    <small className="text-slate-500">
                      {r.locked ? "System-managed" : r.category}
                    </small>
                    <strong className="block">{r.title}</strong>
                  </span>
                  ›
                </button>
              ))}
            {!list.length &&
              (!selected ||
                (selected.type === "Module" &&
                  !selected.locked &&
                  !selected.sections?.length)) && (
                <p>No published topics to show.</p>
              )}
          </div>
        </div>
          {selected && (
            <Motion.section
              key={selected.id}
              ref={sheet}
              onAnimationComplete={() =>
                sheet.current?.focus({ preventScroll: true })
              }
              tabIndex={-1}
              aria-label={selected.title}
              className="learn-screen space-y-4 bg-white px-4 py-4"
              initial={{ y: reduce ? 0 : 8, opacity: reduce ? 1 : 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: reduce ? 0 : 0.25 }}
            >
              <button className={button} onClick={back}>
                ← Back
              </button>
              {donationModule ? (
                <section className="space-y-3 rounded-2xl border border-slate-100 bg-white p-3">
                  <h3 className="text-lg font-bold">{donationModule.title}</h3>
                  <p className="text-xs text-slate-600">{donationModule.summary}</p>
                  <DonorDonationTypes records={donationEntries} initialId={selected.parent === donationModule.id ? selected.id : undefined} />
                  {donationEntries.filter((entry) => entry.type === "Quiz").map((entry) => (
                    <button type="button" key={entry.id} className={button} onClick={() => navigate(entry.id)}>{entry.title}</button>
                  ))}
                </section>
              ) : <>
              {selected.image && (
                <img
                  alt=""
                  className="h-36 w-full rounded-xl object-cover"
                  src={learnImageSrc(selected.image)}
                />
              )}
              <small>
                {selected.type} · {selected.category}
              </small>
              <h3 className="text-2xl font-bold">{faqItem ? "Frequently Asked Questions" : textField(selected,"title")}</h3>
              {!faqItem && (!showMythCards || selected.type !== "Myth or fact") && <p>{textField(selected,"summary")}</p>}
              {videoId && <DonorYouTube key={videoId} videoId={videoId} playback={previewPlayback} />}
              {faqItem && <DonorFaq question={selected.title || "Question"} answer={selected.summary || "Add an answer to preview this FAQ."} />}
              {faqQuestion && faqAnswer && <DonorFaq question={faqQuestion.text} answer={[
                faqAnswer.text,
                faqDetail?.text,
              ].filter(Boolean).join("\n\n")} />}
              {(selected.body || (editing && "body" in selected)) && <p>{textField(selected,"body")}</p>}
              {showMythCards && (
                <DonorMythCards
                  cards={(selected.id === "m13" ? list : [selected]).map(mythCard).filter(Boolean)}
                />
              )}
              {!showMythCards && faqSections.length > 1 && (
                <details className="rounded-lg bg-slate-50 p-3">
                  <summary className="learn-disclosure">In this reading</summary>
                  {faqSections.map(({ text, index: i }, position) => (
                    <button
                      key={i}
                      className="block py-2 text-left text-sm"
                      onClick={() =>
                        document
                          .getElementById("learn-section-" + i)
                          ?.scrollIntoView({ block: "center" })
                      }
                    >
                      {position + 1}. {selected.sectionNames?.[i] || text.split(/\s+/).slice(0, 8).join(" ")}
                    </button>
                  ))}
                </details>
              )}
              {!showMythCards && faqSections.map(({ index: i }) => (
                <p
                  id={"learn-section-" + i}
                  className="whitespace-pre-line text-sm leading-6"
                  key={i}
                >
                  {selected.sectionNames?.[i] && <strong className="mb-1 block">{selected.sectionNames[i]}</strong>}{textField(selected,"sections",i)}
                </p>
              ))}
              {(selected.takeaway || (editing && "takeaway" in selected)) && (
                <aside className="rounded-xl bg-rose-50 p-3 text-sm">
                  <strong>Key takeaway</strong>
                  <p>{textField(selected,"takeaway")}</p>
                </aside>
              )}
              {selected.url && (
                <a
                  className="block text-sm text-red-800 underline"
                  target="_blank"
                  rel="noreferrer"
                  href={selected.url}
                >
                  {selected.source || "Open source"} ↗
                </a>
              )}
              {!selected.url && selected.source && <p>{selected.source}</p>}
              {selected.locked && (
                <p className="text-sm">
                  System-managed · Read-only in this preview.
                </p>
              )}
              {selected.type !== "Module" && !selected.review && (
                <p className="text-xs text-slate-600">
                  Educational sample · Awaiting editorial review.
                </p>
              )}
              {selected.quiz && visible.some((x) => x.id === selected.quiz) && (
                <button
                  className={primary}
                  onClick={() => navigate(selected.quiz)}
                >
                  Take lesson quiz
                </button>
              )}
              {list.filter(r=>r.id!==selected.quiz && !(showMythCards && r.type === "Myth or fact")).map(r=>{
                const link=<button className={button+" w-full"} key={r.id} onClick={()=>navigate(r.id)}>{r.title} →</button>;
                return editing && !r.locked?<PreviewOrder key={r.id} item={r} siblings={list.filter(x=>!x.locked&&x.id!==selected.quiz)} move={move}>{link}</PreviewOrder>:link;
              })}              {selected.type === "Lesson" && (
                <div className="flex justify-between gap-2">
                  {[-1, 1].map((offset) => {
                    const lessons = visible.filter(
                        (r) =>
                          r.type === "Lesson" && r.parent === selected.parent,
                      ),
                      next =
                        lessons[lessons.findIndex((r) => r.id === id) + offset];
                    return (
                      next && (
                        <button
                          className={button}
                          key={offset}
                          onClick={() => navigate(next.id)}
                        >
                          {offset < 0 ? "Previous lesson" : "Next lesson"}
                        </button>
                      )
                    );
                  })}
                </div>
              )}
              </>}
            </Motion.section>
          )}
        </>}
      </div>
    </LearnDialog>
  );
}

// Applies saved server records over the built-in catalog (deleted ids drop out).
function mergeSaved(seed, saved) {
  const byId = new Map(seed.map((record) => [record.id, record]));
  for (const record of saved) {
    if (record.deleted) byId.delete(record.id);
    else byId.set(record.id, record);
  }
  return [...byId.values()];
}

const snapshotOf = (records) => new Map(records.map((record) => [record.id, JSON.stringify(record)]));

export default function EducationalContent() {
  const [rows, setRows] = useState(seedCatalog),
    savedRef = useRef(null),
    [syncError, setSyncError] = useState(""),
    [dialog, show] = useState(null),
    [workspace, setWorkspace] = useState("hub"),
    [notice, notify] = useState(""),
    [libraryTab,setLibraryTab] = useState("library"),
    [recentDraft,setRecentDraft] = useState("");
  const [query, search] = useState(""),
    [type, setType] = useState(""),
    [cat, setCat] = useState(""),
    [status, setStatus] = useState("");

  // Load saved content once; until then nothing is sent to the server.
  useEffect(() => {
    let active = true;
    api.get("/learn/content/all")
      .then((response) => {
        if (!active) return;
        const merged = mergeSaved(seedCatalog(), response.data?.data || []);
        savedRef.current = snapshotOf(merged);
        setRows(merged);
      })
      .catch(() => {
        if (!active) return;
        savedRef.current = snapshotOf(seedCatalog());
        setSyncError("Couldn't load saved Learn content. Changes will still be saved.");
      });
    return () => { active = false; };
  }, []);

  // Save changed records shortly after edits (inline edits change on every key).
  useEffect(() => {
    const saved = savedRef.current;
    if (!saved) return undefined;
    const current = snapshotOf(rows);
    const upserts = rows.filter((record) => saved.get(record.id) !== current.get(record.id));
    const removals = [...saved.keys()].filter((id) => !current.has(id));
    if (!upserts.length && !removals.length) return undefined;
    const timer = window.setTimeout(() => {
      api.put("/learn/content", { upserts, removals })
        .then(() => {
          upserts.forEach((record) => saved.set(record.id, current.get(record.id)));
          removals.forEach((id) => saved.delete(id));
          setSyncError("");
        })
        .catch((error) => setSyncError(error?.response?.data?.message || "Couldn't save Learn content. Your last change is not live yet."));
    }, 600);
    return () => window.clearTimeout(timer);
  }, [rows]);

  const modules = rows.filter((r) => r.type === "Module");
  const drafts = rows.filter((r) => r.status === "Draft");
  const filtered = ordered(
    rows.filter(
      (r) =>
        (libraryTab === "drafts" ? r.status === "Draft" : !type || type === r.type || (type === "Lessons and quizzes" && ["Lesson", "Quiz"].includes(r.type))) &&
        (!cat || cat === r.category) &&
        (libraryTab === "drafts" || !status || status === r.status) &&
        (r.title + " " + (r.summary || ""))
          .toLowerCase()
          .includes(query.toLowerCase()),
    ),
  );
  if(libraryTab === "drafts") filtered.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0) || (b.date||"").localeCompare(a.date||""));
  function commit(record, builderQuiz, builderQuizId) {
    record = {...record,savedAt:Math.max(0,...rows.map(r=>r.savedAt||0))+1};
    const siblings = ordered(
      rows.filter((r) => r.id !== record.id && r.parent === record.parent),
    );
    siblings.splice(
      Math.min(siblings.length, Math.max(0, record.order - 1)),
      0,
      record,
    );
    setRows([
      ...rows.filter((r) => r.id !== record.id && r.id !== builderQuizId && r.parent !== record.parent),
      ...(builderQuiz?[builderQuiz]:[]),
      ...siblings.map((r, i) => ({ ...r, order: i + 1 })),
    ]);
    show({ mode: "saved", record });
    if (record.status === "Draft") setRecentDraft(record.id);
  }
  function save(record) {
    if(["Module", "Quiz"].includes(record.type) && record.status==="Published"){show({mode:"edit",record:rows.find(r=>r.id===record.id)||record});return}
    if (
      rows.some((r) => r.id === record.id && r.status === "Published") &&
      record.status !== "Published"
    )
      show({ mode: "confirm", record });
    else commit(record);
  }
  const [importing, setImporting] = useState(false);
  const pdfInput = useRef(null);
  const importMenu = useRef(null);
  const importTrigger = useRef(null);

  function closeImportMenu() {
    importTrigger.current?.focus();
    if (importMenu.current) importMenu.current.open = false;
  }
  async function importPdf(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const pages = await readPdf(file);
      const pdfText = file.name + " " + pages.join(" ");
      const category = /\b(?:eligibility|aftercare|first donation|donor preparation)\b/i.test(pdfText) ? "Donor preparation"
        : /\b(?:abo|rh factor|blood types?)\b/i.test(pdfText) ? "Blood science"
        : /\b(?:apheresis|whole blood|platelet donation|plasma donation)\b/i.test(pdfText) ? "Donation types"
        : "Reading & stories";
      show({
        mode: "edit",
        record: {
          id: crypto.randomUUID(),
          type: "Module",
          parent: "",
          status: "Draft",
          order: modules.length + 1,
          category,
          categorySuggested: true,
          title: file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " "),
          summary: "",
          source: file.name,
          sections: pages,
          minutes: Math.max(
            1,
            Math.ceil(pages.join(" ").split(/\s+/).length / 200),
          ),
        },
      });
    } catch (e) {
      notify(
        e.name === "PasswordException"
          ? "Choose an unlocked PDF."
          : e.message || "Could not read this PDF.",
      );
    } finally {
      setImporting(false);
    }
  }
  function add(kind, category = "Learn", parent = "", watchLesson = false) {
    const matchingParents = Object.entries(moduleChildTypes).filter(([, type]) => type === kind);
    const suggestedParent = !parent && matchingParents.length === 1 ? matchingParents[0][0] : "";
    const target = rows.find((item) => item.id === (parent || suggestedParent) && !item.locked);
    const parentId = target?.id || "";
    show({
      mode: "edit",
      contextual: !watchLesson && (Boolean(parent) || category !== "Learn"),
      record: {
        id: crypto.randomUUID(),
        type: kind,
        title: "",
        summary: "",
        category: category === "Learn" && target ? target.category : category,
        parent: parentId,
        ...(watchLesson ? { watchLesson: true } : {}),
        status: "Draft",
        order: Math.max(0, ...rows.filter(r => r.parent === parentId).map(r => r.order)) + 1,
      },
    });
  }
  const clear = () => {
    search("");
    setCat("");
    setStatus("");
    setType("");
  };
  function openSummary(index) {
    clear();
    setLibraryTab(index === 2 ? "drafts" : "library");
    if (index === 0 || index === 1) setType("Module");
    if (index === 1) setStatus("Published");
    if (index === 3) setType("Lessons and quizzes");
    const list = document.getElementById("learn-content-list");
    list?.scrollIntoView({ block: "start" });
    list?.focus({ preventScroll: true });
  }
  const dropdown = (label, value, change, options) => (
    <select
      className={input}
      aria-label={label}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">All {label.toLowerCase()}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
  return (
    <main className="learn-hub mx-auto max-w-[1500px] space-y-6 p-4 text-slate-900 sm:p-7">
      <style>{learnStyles}</style>
      <p className="text-xs font-semibold text-slate-500">
        Admin portal / Learn
      </p>
      <header className="relative isolate z-10 rounded-2xl bg-[#361321] px-6 py-7 text-white">
        <div className="learn-hero-photos" aria-hidden="true">
          <img src="/learn/learn_donation_journey.jpg" alt="" />
          <img src="/learn/learn_blood_type.jpg" alt="" />
          <img src="/learn/learn_quick_quiz.jpg" alt="" />
        </div>
        <div className="learn-hero-shade" aria-hidden="true" />
        <div className="space-y-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              Blood donation learning hub
            </h1>
            <p className="mt-1 text-sm text-rose-100">
              Explore donor education by subject, or manage the material donors
              see in Learn.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className={heroGlassAction}
              onClick={() => show({ mode: "preview", id: "" })}
            >
              <FiSmartphone />
              Preview as Donor
            </button>
            <details
              ref={importMenu}
              className="group relative"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  event.currentTarget.open = false;
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && event.currentTarget.open) {
                  event.preventDefault();
                  closeImportMenu();
                }
              }}
            >
              <summary
                ref={importTrigger}
                className={heroGlassAction + " cursor-pointer list-none [&::-webkit-details-marker]:hidden"}
              >
                {importing ? "Reading PDF…" : "Import"}
                <FiChevronDown aria-hidden="true" className="motion-safe:transition-transform group-open:rotate-180" />
              </summary>
              <div className="absolute left-0 top-full z-20 mt-2 grid w-52 gap-1 rounded-2xl border border-white/35 bg-[#361321]/90 p-1.5 shadow-xl backdrop-blur-xl">
                <button
                  type="button"
                  disabled={importing}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-50"
                  onClick={() => {
                    closeImportMenu();
                    pdfInput.current?.click();
                  }}
                >
                  Import PDF module
                </button>
                <button
                  type="button"
                  disabled={importing}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-50"
                  onClick={() => {
                    closeImportMenu();
                    show({ mode: "website" });
                  }}
                >
                  Import from Website
                </button>
              </div>
            </details>
            <input
              ref={pdfInput}
              type="file"
              accept=".pdf,application/pdf"
              hidden
              onChange={importPdf}
            />
          <button className={primary} onClick={() => add("Module")}>
              <FiPlus />
              Add Module
            </button>
          </div>
        </div>
      </header>
      <nav
        aria-label="Learn workspace"
        className="flex gap-2 border-b border-slate-200 pb-2"
      >
        {workspace === "manage" && (
          <button
            type="button"
            aria-label="Back to learning hub"
            title="Back to learning hub"
            className="grid size-8 shrink-0 place-items-center self-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            onClick={() => setWorkspace("hub")}
          >
            <FiArrowLeft aria-hidden="true" />
          </button>
        )}
        {[
          ["hub", "Explore subjects"],
          ["manage", "Manage content"],
        ].map(([id, title]) => (
          <button
            key={id}
            aria-pressed={workspace === id}
            className={workspace === id ? primary : button}
            onClick={() => setWorkspace(id)}
          >
            {title}
          </button>
        ))}
      </nav>
      {workspace === "hub" ? (
        <LearningHub
          records={rows}
          add={add}
          edit={(record) => show({ mode: "edit", record })}
          preview={(id) => show({ mode: "preview", id })}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["Total modules", modules.length, FiLayers],
              [
                "Published modules",
                modules.filter((r) => r.status === "Published").length,
                FiCheckCircle,
              ],
              [
                "Draft content",
                drafts.length,
                FiEdit3,
              ],
              [
                "Lessons and quizzes",
                rows.filter((r) => ["Lesson", "Quiz"].includes(r.type)).length,
                FiBookOpen,
              ],
            ].map(([name, count, Icon], index) => (
              <button
                type="button"
                key={name}
                onClick={() => openSummary(index)}
                className="learn-summary-card rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-rose-300 hover:shadow-md"
                style={{ "--bokeh-delay": `${index * -1.8}s` }}
              >
                <span className="mb-3 flex items-center justify-between text-xl text-[#bb1333]">
                  <Icon aria-hidden="true" />
                  <FiArrowRight aria-hidden="true" />
                </span>
                <div className="text-2xl font-black">{count}</div>
                <p className="text-sm text-slate-600">{name}</p>
              </button>
            ))}
          </div>
          <section id="learn-content-list" tabIndex={-1} aria-label="Manage content list" className="min-w-0 scroll-mt-4 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold">Manage content</h2>
                  <p className="text-sm text-slate-600">Find existing content or continue work on a draft.</p>
                  <p className="text-xs text-slate-500">{local}</p>
                </div>
                <select
                  aria-label="Add content record"
                  className={button}
                  value=""
                  onChange={(e) => add(e.target.value)}
                >
                  <option value="">＋ Add content</option>
                  {types.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <nav id="learn-drafts" aria-label="Content views" className="flex gap-2 overflow-x-auto pb-1">
                <button className={libraryTab==="library"?primary:button} aria-pressed={libraryTab==="library"} onClick={()=>{clear();setLibraryTab("library");setRecentDraft("");}}>Content library</button>
                <button className={libraryTab==="drafts"?primary:button} aria-pressed={libraryTab==="drafts"} onClick={()=>{clear();setLibraryTab("drafts");}}>Drafts ({drafts.length})</button>
              </nav>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
                <label className="learn-search flex items-center gap-2 rounded-lg border border-slate-300 px-3">
                  <FiSearch />
                  <input
                    className="w-full py-2 text-sm"
                    aria-label="Search content"
                    placeholder="Search content…"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                {libraryTab==="library" && dropdown("Types", type, setType, [...types, "Lessons and quizzes"])}
                {dropdown("Categories", cat, setCat, [
                  ...new Set(rows.map((r) => r.category)),
                ])}
                {libraryTab==="library" && dropdown("Statuses", status, (value) => {
                  setStatus(value);
                  if (value === "Draft") setType("");
                }, statuses)}
              </div>
            </div>
            <div className="flex items-center justify-between bg-slate-50 px-5 py-2 text-xs text-slate-600">
              <span>{libraryTab === "drafts" ? "Showing drafts" : type ? "Showing " + [status, type].filter(Boolean).join(" ").toLowerCase() : "Showing content"} · {filtered.length} records</span>
            </div>
            {importing ? (
              <p role="status" className="p-6">
                Reading PDF…
              </p>
            ) : !filtered.length ? (
              <div className="p-8 text-center">
                <p>{libraryTab==="drafts" && !drafts.length?"No drafts to continue yet.": "No records match this view."}</p>{libraryTab==="drafts" && !drafts.length && <button className={primary} onClick={()=>add("Module")}>Add Module</button>}
                <button className={button} onClick={clear}>
                  Clear filters
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const children = rows.filter((x) => x.parent === r.id),
                    minutes =
                      r.minutes ||
                      children.reduce((n, x) => n + (x.minutes || 0), 0);
                  return (
                    <li
                      key={r.id}
                      className={"flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between "+(r.id===recentDraft?"bg-rose-50":"")}
                    >
                      <div className="min-w-0 flex-1">
                        <small className="text-slate-500">
                          {r.category || "No category"} · {r.builderTemplate==="Knowledge check"?"Quiz":r.builderTemplate || r.type}
                          {r.featured ? " · Featured" : ""}
                        </small>
                        <h3 className="font-bold">{r.title}</h3>
                        {r.parent && <p className="text-xs text-slate-500">In {rows.find(x=>x.id===r.parent)?.title}</p>}
                        {libraryTab==="drafts" && <p className="mt-1 text-sm font-medium text-rose-900">{r.builderNextTask || "Continue editing to review this draft."}{r.id===recentDraft && " · Just saved"}</p>}
                        {libraryTab==="library" && children.length>0 && <details className="mt-2 text-sm"><summary className="learn-disclosure">{children.length} linked items</summary><ul className="mt-1 space-y-1">{ordered(children).map(child=><li key={child.id}><button className="text-left text-rose-900 underline" onClick={()=>show({mode:"edit",record:child})}>{child.type} · {child.title}</button></li>)}</ul></details>}
                        <p className="text-xs text-slate-600">
                          {r.type === "Module" &&
                            children.filter((x) => x.type === "Lesson").length +
                              " lessons · "}
                          {minutes ? minutes + " min · " : ""}Updated {r.date} ·
                          Order {r.order}
                        </p>
                      </div>
                      <span
                        className={
                          "rounded-full px-2.5 py-1 text-xs font-semibold " +
                          (r.status === "Published"
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-amber-50 text-amber-900")
                        }
                      >
                        {r.status}
                      </span>
                      <div className="flex flex-wrap items-start gap-2">
                        {r.locked ? <small>System-managed</small> : <button className={button} onClick={()=>show({mode:"edit",record:r})}>{libraryTab==="drafts"?"Continue editing":"Edit"}</button>}
                        {(published(r,rows) || !r.locked) && <details
                          className="relative open:z-20"
                          onBlur={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Escape" && event.currentTarget.open) {
                              event.preventDefault();
                              event.currentTarget.querySelector("summary")?.focus();
                              event.currentTarget.open = false;
                            }
                          }}
                        >
                          <summary aria-label={"More actions for "+r.title} className={button+" cursor-pointer list-none [&::-webkit-details-marker]:hidden"}>⋯</summary>
                          <div className="absolute left-0 top-full mt-2 grid w-36 gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg sm:right-0 sm:left-auto">
                            {published(r,rows) && <button type="button" className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={(event)=>{event.currentTarget.closest("details")?.querySelector("summary")?.focus();event.currentTarget.closest("details").open=false;show({mode:"preview",id:r.id});}}>Preview</button>}
                            {!r.locked && <button type="button" className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={(event)=>{
                              const menu = event.currentTarget.closest("details");
                              menu?.querySelector("summary")?.focus();
                              if (menu) menu.open = false;
                              if (r.status === "Published") save({ ...r, status: "Unpublished", date: new Date().toLocaleDateString("en-CA") });
                              else show({ mode: "edit", record: builderTypes.includes(r.type) ? r : { ...r, status: "Published" } });
                            }}>{r.status==="Published"?"Unpublish":"Publish"}</button>}
                          </div>
                        </details>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
      {syncError && (
        <div role="alert" className="sticky bottom-3 mb-2 flex justify-between gap-3 rounded-xl bg-red-700 p-4 text-sm text-white">
          {syncError}
          <button onClick={() => setSyncError("")}>Dismiss</button>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="sticky bottom-3 flex justify-between gap-3 rounded-xl bg-slate-900 p-4 text-sm text-white"
        >
          {notice}
          <button onClick={() => notify("")}>Dismiss</button>
        </div>
      )}
      <AnimatePresence mode="wait">
        {dialog && (
          <Motion.div
            key={dialog.mode}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {dialog.mode === "website" && <WebsiteImport close={() => show(null)} createDraft={record => show({mode:"edit",record:{...record,categorySuggested:true,id:crypto.randomUUID(),parent:"",type:"Module",order:modules.length+1,status:"Draft"}})} />}
            {dialog?.mode==="edit" && builderTypes.includes(dialog.record.type) && <ModuleBuilder key={dialog.record.id} initial={dialog.record} contextual={dialog.contextual} records={rows} categories={subjects.map(s=>s.name)} save={commit} close={()=>show(null)} renderPreview={(items,id,done)=><Preview records={items} start={id} close={done} authorReview/>}/>}
            {dialog?.mode === "edit" && !builderTypes.includes(dialog.record.type) && (
              <Editor
                records={rows}
                key={dialog.record.id}
                initial={dialog.record}
                contextual={dialog.contextual}
                save={save}
                close={() => show(null)}
              />
            )}
            {dialog.mode === "preview" && <Preview records={rows} updateRecords={setRows} start={dialog.id} close={() => show(null)} />}
            {dialog.mode === "saved" && (
              <LearnDialog title={dialog.record.status === "Draft" ? "Draft saved" : "Content saved"} narrow close={() => show(null)}>
                <div className="space-y-3 px-4 pb-4 pt-3 text-center">
                  <div className="lh-enter mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                    <FiCheckCircle size={30} aria-hidden="true" />
                  </div>
                  <p className="font-bold text-slate-900">{dialog.record.title}</p>
                  <p className="text-sm text-slate-600">{local}</p>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    <button type="button" className={button} onClick={() => add(dialog.record.type, dialog.record.category, dialog.record.parent, dialog.record.watchLesson)}>
                      <FiPlus aria-hidden="true" /> Add more
                    </button>
                    <button type="button" className={primary} onClick={() => show(null)}>Done</button>
                  </div>
                </div>
              </LearnDialog>
            )}
            {dialog?.mode === "confirm" && (
              <LearnDialog
                title="Remove from published Learn?"
                narrow
                close={() => show(null)}
              >
                <p>
                  “{dialog.record.title}” and its linked child records will be
                  hidden from the Donor preview.
                </p>
                <p className="text-sm">{local}</p>
                <div className="flex gap-2">
                  <button className={button} onClick={() => show(null)}>
                    Cancel
                  </button>
                  <button
                    className={primary}
                    onClick={() => commit(dialog.record)}
                  >
                    Confirm change
                  </button>
                </div>
              </LearnDialog>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
