import 'package:flutter/material.dart';

/// Learn content bundled in the app on purpose: topic cards, stories, donation
/// types, myths/facts and FAQs. Only reading-library lessons and quizzes come
/// from the server (see learn_content_service.dart), with bundled fallbacks.
class LearnTopic {
  const LearnTopic({
    required this.title,
    required this.subtitle,
    required this.category,
    required this.minutes,
    required this.icon,
    this.image,
    this.quiz = false,
  });
  final String title, subtitle, category;
  final int minutes;
  final IconData icon;
  final String? image;
  final bool quiz;
}

class LearnStory {
  const LearnStory(this.title, this.subtitle, this.body, this.icon, this.image);
  final String title, subtitle, body;
  final IconData icon;
  final String image;
}

class DonationTypeInfo {
  const DonationTypeInfo(
    this.title,
    this.duration,
    this.helps,
    this.detail,
    this.icon,
  );
  final String title, duration, helps, detail;
  final IconData icon;
}

class MythFact {
  const MythFact(this.statement, this.isFact, this.explanation);
  final String statement, explanation;
  final bool isFact;
}

const learnTopics = <LearnTopic>[
  LearnTopic(
    title: 'Test Your Blood Knowledge',
    subtitle: 'A quick challenge to get started',
    category: 'Quick quiz',
    minutes: 2,
    icon: Icons.quiz_rounded,
    image: 'assets/images/learn/learn_quick_quiz.jpg',
    quiz: true,
  ),
  LearnTopic(
    title: 'Blood Type Explained',
    subtitle: 'What your type says about you',
    category: 'Science',
    minutes: 3,
    icon: Icons.bloodtype_rounded,
    image: 'assets/images/learn/learn_blood_type.jpg',
  ),
  LearnTopic(
    title: 'The Donation Journey',
    subtitle: 'What happens from start to finish',
    category: 'Health',
    minutes: 4,
    icon: Icons.timeline_rounded,
    image: 'assets/images/learn/learn_donation_journey.jpg',
  ),
];

const learnStories = <LearnStory>[
  LearnStory(
    'Emergency surgery',
    'Blood can be needed during urgent operations.',
    'Surgical teams may need compatible blood ready for patients who lose blood during an operation. Donated blood helps hospitals prepare for unexpected needs.',
    Icons.local_hospital_rounded,
    'assets/images/learn/learn_cancer_treatment.jpg',
  ),
  LearnStory(
    'Childbirth complications',
    'A safe supply supports mothers and newborns.',
    'Some childbirth complications involve serious blood loss. A ready blood supply helps care teams respond while they focus on the mother and baby.',
    Icons.child_friendly_rounded,
    'assets/images/learn/learn_childbirth.jpg',
  ),
  LearnStory(
    'Accident trauma',
    'A single emergency can need many donors.',
    'People with severe injuries may need prompt transfusion support. Donated blood stored by hospitals helps make that care possible.',
    Icons.car_crash_rounded,
    'assets/images/learn/learn_accident_trauma.jpg',
  ),
  LearnStory(
    'Cancer treatment',
    'Some treatments rely on donated blood components.',
    'People receiving cancer treatment may need red cells or platelets as part of their care. Their medical team decides what is appropriate.',
    Icons.favorite_rounded,
    'assets/images/learn/learn_emergency_surgery.jpg',
  ),
];

const donationTypes = <DonationTypeInfo>[
  DonationTypeInfo(
    'Whole blood',
    'About 10–15 min',
    'Many patients',
    'The most common donation. Red cells, plasma and platelets are separated so each component can help a different patient.',
    Icons.bloodtype_rounded,
  ),
  DonationTypeInfo(
    'Plasma',
    'About 45 min',
    'Burn and trauma care',
    'Plasma carries proteins and clotting factors. Apheresis equipment collects plasma and returns other components to you.',
    Icons.water_drop_rounded,
  ),
  DonationTypeInfo(
    'Platelets',
    'About 90 min',
    'Cancer treatment',
    'Platelets help blood clot. They are collected through apheresis and are often used for people receiving intensive treatment.',
    Icons.grain_rounded,
  ),
  DonationTypeInfo(
    'Double red cells',
    'About 30 min',
    'People needing red cells',
    'Apheresis collects two units of red cells and returns plasma and platelets. Availability and eligibility vary by donation center.',
    Icons.bloodtype_outlined,
  ),
];

const mythFacts = <MythFact>[
  MythFact(
    'You cannot donate blood if you have a tattoo.',
    false,
    'This is not always true. Waiting periods may depend on local rules and how the tattoo was done. Ask your donation center.',
  ),
  MythFact(
    'Donated blood is tested before it is used.',
    true,
    'Blood donations are screened and tested under local standards before they can be released for transfusion.',
  ),
  MythFact(
    'A healthy adult can donate every day.',
    false,
    'Donation intervals are required so your body has time to recover. The interval depends on donation type and local policy.',
  ),
  MythFact(
    'One donation can be separated into components.',
    true,
    'Whole blood can be processed into red cells, plasma and platelets for different patient needs.',
  ),
];

const learnFaqs = <(String, String)>[
  (
    'How long does a whole blood donation take?',
    'The donation itself is often around 10–15 minutes. Registration, screening and recovery make the full visit longer.',
  ),
  (
    'Does donating blood hurt?',
    'You may feel a brief pinch when the needle is inserted. Tell staff if you feel uncomfortable at any point.',
  ),
  (
    'What should I bring?',
    'Bring an accepted photo ID, drink water, and follow your donation center’s current preparation guidance.',
  ),
  (
    'Can I donate if I take medicine?',
    'Many medicines do not prevent donation, but some do. Share the medication with screening staff for an individual review.',
  ),
];
