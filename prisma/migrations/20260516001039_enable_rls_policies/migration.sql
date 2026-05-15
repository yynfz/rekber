-- Enable Supabase Row Level Security for Data API access.
-- Trusted server-side Prisma connections still use the database owner and are
-- not forced through these policies.

CREATE OR REPLACE FUNCTION public.is_app_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_transaction_participant(transaction_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.transactions
    WHERE id = transaction_id
      AND auth.uid() IN (buyer_id, seller_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_profile(profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    profile_id = auth.uid()
    OR public.is_app_admin()
    OR EXISTS (
      SELECT 1
      FROM public.transactions
      WHERE auth.uid() IN (buyer_id, seller_id)
        AND profile_id IN (buyer_id, seller_id)
    );
$$;

CREATE OR REPLACE FUNCTION public.can_update_profile(
  profile_id uuid,
  next_role public."UserRole",
  next_is_verified boolean
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_app_admin()
    OR (
      profile_id = auth.uid()
      AND EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = profile_id
          AND role = next_role
          AND is_verified = next_is_verified
      )
    );
$$;

REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.transactions FROM anon, authenticated;
REVOKE ALL ON TABLE public.fee_rules FROM anon, authenticated;
REVOKE ALL ON TABLE public.payments FROM anon, authenticated;
REVOKE ALL ON TABLE public.payouts FROM anon, authenticated;
REVOKE ALL ON TABLE public.disputes FROM anon, authenticated;
REVOKE ALL ON TABLE public.transaction_events FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_app_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_transaction_participant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_update_profile(uuid, public."UserRole", boolean) TO authenticated;

GRANT SELECT ON TABLE public.fee_rules TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT ON TABLE public.transactions TO authenticated;
GRANT SELECT, INSERT ON TABLE public.payments TO authenticated;
GRANT SELECT ON TABLE public.payouts TO authenticated;
GRANT SELECT, INSERT ON TABLE public.disputes TO authenticated;
GRANT SELECT ON TABLE public.transaction_events TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are visible to self, counterparties, and admins"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.can_access_profile(id));

CREATE POLICY "Users can create their own buyer profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
  id = auth.uid()
  AND role = 'buyer'
  AND is_verified = false
);

CREATE POLICY "Users can update their own non-privileged profile fields"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid() OR public.is_app_admin())
WITH CHECK (public.can_update_profile(id, role, is_verified));

CREATE POLICY "Active fee rules are publicly readable"
ON public.fee_rules
FOR SELECT
TO anon, authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage fee rules"
ON public.fee_rules
FOR ALL
TO authenticated
USING (public.is_app_admin())
WITH CHECK (public.is_app_admin());

CREATE POLICY "Transactions are visible to participants and admins"
ON public.transactions
FOR SELECT
TO authenticated
USING (
  auth.uid() IN (buyer_id, seller_id)
  OR public.is_app_admin()
);

CREATE POLICY "Buyers can create their own draft transactions"
ON public.transactions
FOR INSERT
TO authenticated
WITH CHECK (
  buyer_id = auth.uid()
  AND status IN ('draft', 'pending_seller_acceptance')
);

CREATE POLICY "Admins can manage transactions"
ON public.transactions
FOR ALL
TO authenticated
USING (public.is_app_admin())
WITH CHECK (public.is_app_admin());

CREATE POLICY "Payments are visible to transaction participants and admins"
ON public.payments
FOR SELECT
TO authenticated
USING (
  payer_id = auth.uid()
  OR public.is_transaction_participant(transaction_id)
  OR public.is_app_admin()
);

CREATE POLICY "Payers can create payments for their transactions"
ON public.payments
FOR INSERT
TO authenticated
WITH CHECK (
  payer_id = auth.uid()
  AND public.is_transaction_participant(transaction_id)
);

CREATE POLICY "Admins can manage payments"
ON public.payments
FOR ALL
TO authenticated
USING (public.is_app_admin())
WITH CHECK (public.is_app_admin());

CREATE POLICY "Payouts are visible to sellers and admins"
ON public.payouts
FOR SELECT
TO authenticated
USING (
  seller_id = auth.uid()
  OR public.is_app_admin()
);

CREATE POLICY "Admins can manage payouts"
ON public.payouts
FOR ALL
TO authenticated
USING (public.is_app_admin())
WITH CHECK (public.is_app_admin());

CREATE POLICY "Disputes are visible to transaction participants and admins"
ON public.disputes
FOR SELECT
TO authenticated
USING (
  public.is_transaction_participant(transaction_id)
  OR public.is_app_admin()
);

CREATE POLICY "Participants can open disputes"
ON public.disputes
FOR INSERT
TO authenticated
WITH CHECK (
  opened_by = auth.uid()
  AND public.is_transaction_participant(transaction_id)
);

CREATE POLICY "Admins can manage disputes"
ON public.disputes
FOR ALL
TO authenticated
USING (public.is_app_admin())
WITH CHECK (public.is_app_admin());

CREATE POLICY "Transaction events are visible to participants and admins"
ON public.transaction_events
FOR SELECT
TO authenticated
USING (
  public.is_transaction_participant(transaction_id)
  OR public.is_app_admin()
);

CREATE POLICY "Admins can manage transaction events"
ON public.transaction_events
FOR ALL
TO authenticated
USING (public.is_app_admin())
WITH CHECK (public.is_app_admin());
