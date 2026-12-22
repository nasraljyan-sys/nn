-- Clip Mode · demo seed. DEVELOPMENT AND STAGING ONLY — never run against production.
--
-- Everything inserted here is flagged is_demo = true and every ledger transaction is
-- simulated. Demo people (advertiser users, clippers) are created in Module 2 through the
-- authentication service, not here, so no fake login exists before access rules do.

do $$
declare
  v_brand uuid;
  v_campaign uuid;
begin
  if exists (select from public.organizations where is_demo) then
    raise notice 'demo data already present, skipping';
    return;
  end if;

  insert into public.organizations (type, name_ar, name_en, is_demo)
  values ('brand', 'قهوة سديم (تجريبي)', 'Sadeem Coffee (demo)', true)
  returning id into v_brand;

  insert into public.campaigns (org_id, title_ar, title_en, objective, platforms, requested_budget, is_demo)
  values (v_brand, 'إطلاق المتجر الإلكتروني (تجريبي)', 'Online store launch (demo)',
          'تعريف جمهور القهوة المختصة بالمتجر الجديد', array['tiktok', 'instagram']::public.platform_t[],
          1000000, true)
  returning id into v_campaign;

  -- A simulated funding of the demo budget, to exercise the ledger end to end.
  perform internal.ledger_transfer(
    'funding_recorded', 'demo-seed-funding-' || v_campaign,
    internal.ledger_account('external'),
    internal.ledger_account('client_funding', p_org => v_brand),
    1000000, true, null, v_campaign, null, null, null, 'تمويل تجريبي');
end $$;
