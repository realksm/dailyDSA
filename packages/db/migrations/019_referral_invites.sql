-- A member's referral code is an invite code of their own (PLAN §16.6), so a friend can sign up with it
-- and invite_codes.uses counts who joined. Codes from 018 were in another form and never given out.
UPDATE users SET referral_code = NULL WHERE referral_code IS NOT NULL;
ALTER TABLE users ADD CONSTRAINT users_referral_code_fkey
  FOREIGN KEY (referral_code) REFERENCES invite_codes(code) ON DELETE SET NULL;
