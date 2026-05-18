UPDATE public.fee_rules
SET is_active = false
WHERE code = 'rekber_025k_100k';

INSERT INTO public.fee_rules (
  id,
  code,
  min_amount,
  max_amount,
  fee_amount,
  is_active,
  created_at,
  updated_at
)
VALUES
  (
    gen_random_uuid(),
    'rekber_010k_030k',
    10000,
    30000,
    1000,
    true,
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    'rekber_030k_100k',
    30001,
    100000,
    2000,
    true,
    now(),
    now()
  )
ON CONFLICT (code) DO UPDATE
SET
  min_amount = EXCLUDED.min_amount,
  max_amount = EXCLUDED.max_amount,
  fee_amount = EXCLUDED.fee_amount,
  is_active = true,
  updated_at = now();
