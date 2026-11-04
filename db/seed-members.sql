-- ============================================================
-- NASMED member roster (42 members), restored from the old admin
-- page's DEMO_MEMBERS_INIT list. Generated; edit the data, not the structure.
--
-- These are roster records only: no login is created and no password is set.
-- A member gets a login by using "Create account" with the same email; the
-- on_auth_user_created trigger (db/rls.sql) then links them to this record.
-- Safe to re-run: existing emails are left untouched.
-- Apply with:  npm run db:seed-members
-- ============================================================

BEGIN;

INSERT INTO public.profiles
  (email, full_name, username, member_number, position, membership_type, profession, state, status, created_at, role, must_change_password)
SELECT v.*, 'member', false FROM (VALUES
  ('olatunde.makanju@yahoo.com', 'Prof. Olatunde Oyebisi Makanju', 'olatunde.makanju', 'NASMED/24/0001', 'Immediate Past President', 'Fellow (FNASMED)', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('obinnaya.udugwu@uniport.edu.ng', 'Dr. Obinnaya Francis Udugwu', 'obinnaya.udugwu', 'NASMED/24/0002', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Rivers', 'active', '2024-01-01'::timestamptz),
  ('tkweks@gmail.com', 'Dr. Kweku Tandoh', 'tkweks', 'NASMED/24/0003', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('jimisayoosinaike@gmail.com', 'Dr. Jimi Osinaike', 'jimisayoosinaike', 'NASMED/24/0004', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('kayode.oke@uniben.edu', 'Prof. Kayode Oke', 'kayode.oke', 'NASMED/24/0005', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Edo', 'active', '2024-01-01'::timestamptz),
  ('eleknigerialtd@gmail.com', 'Dr. Effi Ita Usen', 'eleknigerialtd', 'NASMED/24/0006', 'Member', 'Individual Member', 'Medical Doctor', 'Akwa Ibom', 'active', '2024-01-01'::timestamptz),
  ('omisokoro@gmail.com', 'Dr. Solomon Omiken Okoro', 'omisokoro', 'NASMED/24/0007', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('drhabudahiru54@gmail.com', 'Dr. Habu Dahiru', 'drhabudahiru54', 'NASMED/24/0008', 'Member', 'Individual Member', 'Medical Doctor', 'Abuja (FCT)', 'active', '2024-01-01'::timestamptz),
  ('abembeinfo@gmail.com', 'Dr. John Babatunde Akinbinu', 'abembeinfo', 'NASMED/24/0009', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('aghedomoses23@gmail.com', 'Dr. Moses Aghedo', 'aghedomoses23', 'NASMED/24/0010', 'Member', 'Individual Member', 'Medical Doctor', 'Edo', 'active', '2024-01-01'::timestamptz),
  ('temitopealonge@gmail.com', 'Prof. Temitope Oluwagbenga Alonge', 'temitopealonge', 'NASMED/24/0011', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Oyo', 'active', '2024-01-01'::timestamptz),
  ('mazeedoloko@gmail.com', 'Dr. Mazeed Alaba Oloko', 'mazeedoloko', 'NASMED/24/0012', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('abimbolaolasupo68@gmail.com', 'Mrs. Abimbola Olasumbo Olasupo', 'abimbolaolasupo68', 'NASMED/24/0013', 'Member', 'Associate Member', 'Allied Health', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('adeakingboyeot@gmail.com', 'Dr. Opemipo Ade-Akingboye', 'adeakingboyeot', 'NASMED/24/0014', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('drseyi.kayode@gmail.com', 'Dr. Michael Kayode', 'drseyi.kayode', 'NASMED/24/0015', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('sjagun42@gmail.com', 'Dr. Sikuade Oladimeji Jagun', 'sjagun42', 'NASMED/24/0016', 'Member', 'Individual Member', 'Medical Doctor', 'Ogun', 'active', '2024-01-01'::timestamptz),
  ('teejaybash54@gmail.com', 'Dr. Tijjani Bashir Ibrahim', 'teejaybash54', 'NASMED/24/0017', 'Member', 'Individual Member', 'Medical Doctor', 'Kano', 'active', '2024-01-01'::timestamptz),
  ('joayorinde2002@gmail.com', 'Pharm. Oluwafemi Ayorinde', 'joayorinde2002', 'NASMED/24/0018', 'Member', 'Associate Member', 'Pharmacist', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('taniyare43@gmail.com', 'Dr. Abdulkadir Musa Mu''azu', 'taniyare43', 'NASMED/24/0019', 'Member', 'Individual Member', 'Medical Doctor', 'Abuja (FCT)', 'active', '2024-01-01'::timestamptz),
  ('mustaphaphysiotherapy@gmail.com', 'Dr. Kolawole Mustapha', 'mustaphaphysiotherapy', 'NASMED/24/0020', 'Member', 'Individual Member', 'Physiotherapist', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('kerenke25@gmail.com', 'Dr. Kenechukwu John Anieze', 'kerenke25', 'NASMED/24/0021', 'Member', 'Individual Member', 'Medical Doctor', 'Enugu', 'active', '2024-01-01'::timestamptz),
  ('mixidoo@gmail.com', 'Dr. Marian Mkpo Odu', 'mixidoo', 'NASMED/24/0022', 'Member', 'Individual Member', 'Medical Doctor', 'Akwa Ibom', 'active', '2024-01-01'::timestamptz),
  ('akin.amao@gmail.com', 'Dr. Akinwumi Kolawole Amao', 'akin.amao', 'NASMED/24/0023', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('michealbam11@gmail.com', 'PT. Oluwabunmi Michael Bamidele', 'michealbam11', 'NASMED/24/0024', 'Member', 'Associate Member', 'Physiotherapist', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('niranadeadeniji@gmail.com', 'Dr. Niran Adeniji', 'niranadeadeniji', 'NASMED/24/0025', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('ummubakare@gmail.com', 'Dr. Ummukulthoum Bakare', 'ummubakare', 'NASMED/24/0026', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('oladebola@gmail.com', 'Dr. Olajide Joseph Adebola', 'oladebola', 'NASMED/24/0027', 'President', 'Fellow (FNASMED)', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('kanugweje@hotmail.com', 'Prof. Kenneth Anugweje', 'kanugweje', 'NASMED/24/0028', 'Member', 'Fellow (FNASMED)', 'Medical Doctor', 'Rivers', 'active', '2024-01-01'::timestamptz),
  ('lanreglover2005@yahoo.com', 'Dr. Olanrewaju Olabode Glover', 'lanreglover2005', 'NASMED/24/0029', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('iyanuoluwaalonge@gmail.com', 'Mr. Iyanuoluwa Alonge', 'iyanuoluwaalonge', 'NASMED/24/0030', 'Member', 'Associate Member', 'Allied Health', 'Oyo', 'active', '2024-01-01'::timestamptz),
  ('akinsg2000@yahoo.com', 'Dr. Akin George', 'akinsg2000', 'NASMED/24/0031', 'Member', 'Individual Member', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('hennolimit@gmail.com', 'Dr. Henry Chidebere Uche', 'hennolimit', 'NASMED/24/0032', 'Member', 'Individual Member', 'Medical Doctor', 'Anambra', 'active', '2024-01-01'::timestamptz),
  ('jacobojuwoye@gmail.com', 'Dr. Adebukola Olurotimi Bojuwoye', 'jacobojuwoye', 'NASMED/24/0033', '1st Vice President', 'Fellow (FNASMED)', 'Medical Doctor', 'Lagos', 'active', '2024-01-01'::timestamptz),
  ('emisca2010@yahoo.com', 'Mrs. Monica Peter Ekpeyong', 'emisca2010', 'NASMED/24/0034', 'Member', 'Associate Member', 'Allied Health', 'Cross River', 'active', '2024-01-01'::timestamptz),
  ('drbadewale@gmail.com', 'Dr. Sunday Baderinwa Adewale', 'drbadewale', 'NASMED/24/0035', 'Member', 'Individual Member', 'Medical Doctor', 'Ogun', 'active', '2024-01-01'::timestamptz),
  ('sunnysalami@gmail.com', 'Dr. Sunday Onimisi Salami', 'sunnysalami', 'NASMED/24/0036', 'Member', 'Individual Member', 'Medical Doctor', 'Kogi', 'active', '2024-01-01'::timestamptz),
  ('amakaenebe14@gmail.com', 'PT. Judith Amaka Enebe', 'amakaenebe14', 'NASMED/24/0037', 'Treasurer', 'Associate Member', 'Physiotherapist', 'Abuja (FCT)', 'active', '2024-01-01'::timestamptz),
  ('alexanderphilipomede@gmail.com', 'Dr. Phillip Alexander', 'alexanderphilipomede', 'NASMED/24/0038', 'Member', 'Individual Member', 'Medical Doctor', 'Delta', 'active', '2024-01-01'::timestamptz),
  ('okanuf@gmail.com', 'Dr. Francis Onyebuchi Okanu', 'okanuf', 'NASMED/24/0039', 'Member', 'Individual Member', 'Medical Doctor', 'Imo', 'active', '2024-01-01'::timestamptz),
  ('ekundayoogunkunle@gmail.com', 'PT. Ekundayo Ogunkunle', 'ekundayoogunkunle', 'NASMED/24/0040', 'Member', 'Associate Member', 'Physiotherapist', 'Ogun', 'active', '2024-01-01'::timestamptz),
  ('ngozinnenna78@gmail.com', 'PT. Nnenna Ngozi Dike', 'ngozinnenna78', 'NASMED/24/0041', 'Member', 'Associate Member', 'Physiotherapist', 'Enugu', 'active', '2024-01-01'::timestamptz),
  ('salamatukpautagi@gmail.com', 'Mrs. Salamatu Suleiman Kpautagi', 'salamatukpautagi', 'NASMED/24/0042', 'Member', 'Associate Member', 'Allied Health', 'Plateau', 'active', '2024-01-01'::timestamptz)
) AS v(email, full_name, username, member_number, position, membership_type, profession, state, status, created_at)
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE lower(p.email) = v.email);

COMMIT;
