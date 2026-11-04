-- ============================================================
-- NASMED seed content (news, events, publications) carried over from the old
-- supabase-complete-setup.sql and supabase-ogm-event-2026.sql.
-- Each row is inserted only if no row with the same title exists,
-- so this is safe to re-run.
-- Apply with:  npm run db:seed
-- ============================================================

BEGIN;

INSERT INTO public.news_posts (title, description, category, category_label, date_label, read_time, image_url, published)
SELECT v.* FROM (VALUES
  ('NASMED Annual Conference 2024 — Registration Now Open', 'Join leading sports medicine practitioners for two days of cutting-edge research presentations, workshops, and networking at the Abuja International Conference Centre.', 'conference', 'CONFERENCE', 'Jul 2024', '5 min read', NULL::text, true),
  ('New Research Grants Available for Early-Career Professionals', 'NASMED announces ₦5M in research funding for innovative sports medicine studies across Nigerian universities and hospitals.', 'research', 'RESEARCH', 'Jun 2024', '3 min read', NULL, true),
  ('Updated Concussion Management Guidelines Released', 'New evidence-based protocols for sideline concussion assessment in Nigerian sports, developed in collaboration with international experts.', 'update', 'UPDATE', 'May 2024', '4 min read', NULL, true),
  ('West African Sports Medicine Summit — Call for Papers', 'Submit your research abstracts for the inaugural West African Sports Medicine Summit hosted by NASMED in Lagos.', 'conference', 'CONFERENCE', 'Apr 2024', '3 min read', NULL, true),
  ('NASMED–University of Lagos Joint Research Programme', 'A new partnership to advance sports medicine research with focus on tropical climate athletic performance.', 'research', 'RESEARCH', 'Mar 2024', '4 min read', NULL, true),
  ('New CPD Requirements for 2024 Membership Renewal', 'Updated continuing professional development requirements for all membership tiers effective January 2025.', 'update', 'UPDATE', 'Feb 2024', '3 min read', NULL, true),
  ('New National Executive Board Inaugurated', 'NASMED''s newly elected board takes office and outlines goals for 2024–2026.', 'update', 'GOVERNANCE', 'Jun 2024', '3 min read', NULL, true),
  ('CAC Certificate of Incorporation Received', 'NASMED receives its Certificate of Incorporation from the Corporate Affairs Commission (CAC), a landmark step.', 'update', 'MILESTONES', 'Jul 2024', '2 min read', NULL, true),
  ('NASMED CME Series & OGM — Webinar Q2 2026', 'Nigeria Association of Sports Medicine (NASMED) presents the Continuing Medical Education (CME) Series & Ordinary General Meeting (OGM) for the Second Quarter of 2026. The webinar features presentations on Paralympic Athletes'' Classification Journey and Advancing Athlete Health through Sports Medicine Innovation. Date: Friday, 19th June 2026 | Venue: Virtual (Zoom). FREE for paid-up members · ₦10,000 for others.', 'conference', 'CONFERENCE', 'Jun 2026', '2 min read', '/webinar%202026.jpeg', true)
) AS v(title, description, category, category_label, date_label, read_time, image_url, published)
WHERE NOT EXISTS (SELECT 1 FROM public.news_posts n WHERE n.title = v.title);


INSERT INTO public.events (title, description, location, event_date, day_label, month_label, cta_text, cta_style, registration_fee, body_content, flier_url, published)
SELECT v.* FROM (VALUES
  ('NASMED Annual Conference Day 1', 'Research Presentations & Keynote Sessions', 'Abuja, FCT', DATE '2024-09-14', '14', 'SEP', 'Register', 'filled', 0, NULL::text, NULL::text, true),
  ('NASMED Annual Conference Day 2 & Gala', 'Workshops, AGM & Awards Gala Dinner', 'Abuja, FCT', DATE '2024-09-15', '15', 'SEP', 'Register', 'filled', 0, NULL, NULL, true),
  ('CPD Workshop — Sports Nutrition & Performance', '2-day workshop | 20 CPD Credits', 'Lagos', DATE '2024-08-08', '08', 'AUG', 'Book Now', 'filled', 0, NULL, NULL, true),
  ('NASMED Webinar — Concussion Management in Nigerian Football', 'Free for members | 3 CPD Credits', 'Online (Zoom)', DATE '2024-11-22', '22', 'NOV', 'Join Free', 'outline', 0, NULL, NULL, true),
  ('NASMED CME Series & OGM — Webinar Q2 2026',
   'The Continuing Medical Education (CME) Series & Ordinary General Meeting (OGM) in commemoration of the 2nd Anniversary of the current EXCO. Featuring presentations on Paralympic Athletes'' Classification Journey and Advancing Athlete Health through Sports Medicine Innovation.',
   'Virtual (Zoom)', DATE '2026-06-19', '19', 'JUN', 'Register Now', 'filled', 10000,
   'Nigeria Association of Sports Medicine (NASMED)

Present

Continuing Medical Education (CME) Series & Ordinary General Meeting (OGM)
(Webinar, Second Quarter 2026)

Theme: Strengthening Sports Medicine Practice for Better Athlete Health & Performance

Date: Friday, 19th June 2026
Venue: Virtual (Zoom)
Moderator: Dr. Olajide Adebola


WELCOME ADDRESS

The Nigeria Association of Sports Medicine (NASMED) welcomes members, professionals, researchers, practitioners, stakeholders, and invited guests to the Continuing Medical Education (CME) Series and Ordinary General Meeting (OGM).

This event marks the second anniversary of the current Executive Committee (EXCO). It provides an opportunity to share knowledge, discuss emerging issues in sports medicine, and review the Association''s activities from 2024 to 2026.


PROGRAMME OF EVENTS

TIME                      ACTIVITY
12:30 PM                  Registration & Participants Log-in
12:45 PM                  Housekeeping rules
1:00 PM                   Welcome Remarks by the Moderator
1:05 PM                   Introduction of NASMED CME Series & OGM
1:10 PM – 1:35 PM         Dr. Bakare Ummukulthoum (2nd Vice President)
                          Topic: Paralympic Athletes'' Classification Journey
1:35 PM – 2:00 PM         Dr. Obinnaya Francis Udigwu (Secretary General)
                          Topic: From Preparation to Podium: Advancing Athlete Health, Performance and Well-being through Sports Medicine Innovation, Research and Collaboration
2:00 PM – 2:30 PM         Interactive Questions & Answers Session
2:30 PM – 3:30 PM         Ordinary General Meeting (OGM)
2:35 PM                   Presentation of NASMED Activity Report (2024–2026)
3:00 PM                   Strategic Discussions and Members'' Contributions
3:20 PM                   Closing Remarks
3:30 PM                   Adjournment


OBJECTIVES

- To strengthen collaboration among members and stakeholders.
- To discuss emerging trends in sports medicine and athlete care.
- To promote research, education, and policy development.
- To provide networking and professional engagement opportunities.
- To present the NASMED Activity Report covering 2024–2026.


PARTICIPATION INFORMATION

- Members who have paid their annual dues will attend FREE of charge.
- Members yet to pay their dues and non-members will be required to pay a participation fee of ₦10,000 for the webinar only.


EXPECTED PARTICIPANTS

- NASMED Members
- Sports Medicine Practitioners
- Physiotherapists
- Medical Doctors
- Researchers and Academics
- Sports Scientists
- Allied Health Professionals
- Students
- Stakeholders in Sports and Exercise Medicine


We look forward to your participation.

NASMED Secretariat',
   '/webinar%202026.jpeg', true)
) AS v(title, description, location, event_date, day_label, month_label, cta_text, cta_style, registration_fee, body_content, flier_url, published)
WHERE NOT EXISTS (SELECT 1 FROM public.events e WHERE e.title = v.title);

-- ── Publications (11), restored from the old admin and Publications pages ──
-- No files existed for these, so file_url is empty; admins can attach files later.
-- Download counts start at 0 (the old numbers were placeholders).
INSERT INTO public.publications (title, type, description, status, access, price, created_at)
SELECT v.* FROM (VALUES
  ('NASMED Clinical Guidelines for Sports Injury Management', 'Guidelines', NULL, 'published', 'subscribed', '', '2024-12-01'::timestamptz),
  ('Quarterly Sports Medicine Journal - Q4 2024', 'Journal', NULL, 'published', 'paid', '₦2,500', '2024-10-01'::timestamptz),
  ('Concussion Management Protocol for Nigerian Athletes', 'Protocol', NULL, 'published', 'free', '', '2024-09-01'::timestamptz),
  ('Exercise Prescription for Chronic Disease Management', 'Research', NULL, 'published', 'subscribed', '', '2024-08-01'::timestamptz),
  ('NASMED Newsletter - January 2025', 'Newsletter', NULL, 'draft', 'free', '', '2025-01-01'::timestamptz),
  ('Heat Acclimatisation Strategies for Sub-Saharan African Athletes', 'Research', 'A systematic review of thermoregulatory adaptations and cooling protocols in Nigerian competitive sport.', 'published', 'free', '', '2024-06-01'::timestamptz),
  ('Concussion Management Protocols in Nigerian Grassroots Football', 'Research', 'Evaluating awareness and practice gaps in concussion identification among coaches and medical staff.', 'published', 'free', '', '2024-05-01'::timestamptz),
  ('Nutritional Periodisation in Elite Nigerian Track Athletes', 'Research', 'Macronutrient timing and supplementation strategies aligned with training cycles.', 'published', 'free', '', '2024-04-01'::timestamptz),
  ('Sports Medicine Policy Gaps in Nigerian Public Health Infrastructure', 'Report', 'Identifying key structural barriers to integrating sports medicine into national health planning.', 'published', 'free', '', '2024-03-01'::timestamptz),
  ('ACL Injury Prevention in Female Nigerian Athletes', 'Research', 'Evidence-based prehabilitation protocols tailored for high-incidence sports in Nigeria.', 'published', 'free', '', '2024-02-01'::timestamptz),
  ('Exercise Prescription for Hypertension Management', 'Research', 'A randomised controlled trial assessing structured aerobic training on blood pressure outcomes.', 'published', 'free', '', '2024-01-01'::timestamptz)
) AS v(title, type, description, status, access, price, created_at)
WHERE NOT EXISTS (SELECT 1 FROM public.publications p WHERE p.title = v.title);

COMMIT;
