// One small agency's worth of campaigns, for the tests that look at every screen: the quality
// checks and the reference screenshots. Not a test itself.
//
// Built once per test process, by the real commands (campaign-world.ts), and never changed
// afterwards: a journey that changes something makes its own. The texts are sample data that
// reads like the real thing, with Latin digits as the interface writes them.
import { randomUUID } from 'node:crypto';
import { addFile, agencyPerson, as, campaignAt, clientWithOwner, clipperPerson, worldTerms, type WorldClient, type WorldPerson } from './campaign-world';
import { samples } from './sample-files';

export interface CampaignScenes {
  /** A client with a campaign in every state. */
  client: WorldClient;
  /** Another client, put on hold by the agency. */
  suspended: WorldClient;
  /** An approved clipper who takes part in several campaigns, and in one no longer. */
  clipper: WorldPerson;
  /** Campaign ids, by what there is to see on their page. */
  campaigns: {
    /** One file and one link. */
    draft: string;
    /** A draft again, with the agency's note. */
    returned: string;
    /** In review, with nothing set yet. */
    inReview: string;
    /** In review, terms set and instructions published. */
    proposed: string;
    /** Not paid yet. */
    approved: string;
    /** `clipper` is in it, one file is there for them, and the client has asked for a pause. */
    active: string;
    /** Open, with a cover, and nobody has joined it. */
    open: string;
    /** `clipper` accepted version 1; version 2 is out. */
    termsChanged: string;
    /** The agency took `clipper` out of it. */
    removed: string;
    /** `clipper` was in it; it waits for settlement. */
    completed: string;
    settled: string;
    /** Approved and paid for, then cancelled by the client. */
    cancelled: string;
  };
}

const instructions = {
  p_body_ar: 'قصّ المقطع كما هو دون تغيير في كلام المتحدث، واذكر اسم المقهى في الوصف.',
  p_body_en: 'Cut the clip as it is, without changing what the speaker says, and name the coffee house in the caption.',
  p_requirements: { hashtags: ['duha_coffee'], disclosure: true },
};
const secondVersion = {
  ...instructions,
  p_body_ar: `${instructions.p_body_ar}\nمدة المقطع بين 20 و60 ثانية.`,
  p_body_en: `${instructions.p_body_en}\nKeep the clip between 20 and 60 seconds.`,
};

async function build(): Promise<CampaignScenes> {
  const [client, suspended, manager, finance, clipper] = await Promise.all([
    clientWithOwner('قهوة الضحى', 'Duha Coffee'),
    clientWithOwner('متجر الواحة', 'Waha Store'),
    agencyPerson(['campaign_manager']),
    agencyPerson(['finance']),
    clipperPerson(),
  ]);
  const staff = { client, manager, finance };
  const podcast = 'بودكاست';
  const coffee = 'قهوة';
  const named = (title: string, titleEn: string, category: string, objective: string, footage: string, file: string) => ({ ...staff, title, titleEn, category, objective, footage, footageUrl: `https://example.com/footage/${file}`, instructions });
  const id = async (world: ReturnType<typeof campaignAt>) => (await world).campaignId;

  // One after the other, so that every list shows them in the same order each time.
  const cancelled = await id(campaignAt('approved', named('عرض نهاية الموسم', 'End of season offer', coffee, 'تعريف المتابعين بعرض نهاية الموسم', 'لقاء المؤسس، الجزء 1', 'founder-1')));
  const { due } = await as<{ due: { total: number } }>(finance, 'campaign_funding', { p_campaign: cancelled });
  await as(finance, 'cmd_funding_record', { p_campaign: cancelled, p_amount: due.total, p_method: 'simulated', p_provider_ref: null, p_idempotency_key: randomUUID() });
  await as(finance, 'cmd_funding_confirm', { p_campaign: cancelled });
  await as(client, 'cmd_campaign_cancel', { p_campaign: cancelled, p_reason: 'تغيّر موعد العرض، وسنطلب حملة جديدة بعد تحديده.' });
  const settled = await id(campaignAt('settled', named('افتتاح فرع الدمام', 'Dammam branch opening', coffee, 'دعوة سكان الدمام إلى زيارة الفرع الجديد', 'جولة في الفرع', 'dammam')));
  const completed = await id(campaignAt('completed', { ...named('أسبوع القهوة المختصة', 'Specialty coffee week', coffee, 'تعريف المشاهدين بالقهوة المختصة وطرق تحضيرها', 'لقاء المحمّص', 'roaster'), clipper }));
  const removed = await id(campaignAt('joined', { ...named('وصفات الصيف الباردة', 'Cold summer recipes', coffee, 'تجربة الوصفات الباردة في المنزل', 'وصفة 1 إلى 6', 'recipes'), clipper }));
  await as(manager, 'cmd_campaign_remove_participant', { p_campaign: removed, p_clipper: clipper.id, p_reason: 'حُذف الإفصاح عن الإعلان من مقطعين بعد التنبيه.' });
  const termsChanged = await id(campaignAt('joined', { ...named('حكايات المزارعين', 'Farmer stories', podcast, 'تعريف المشاهدين بمزارعي البن الذين نتعامل معهم', 'الحلقات 1 إلى 4', 'farmers'), clipper }));
  await as(manager, 'cmd_campaign_publish_terms', {
    p_campaign: termsChanged,
    ...secondVersion,
    p_change_note: 'ارتفع المقابل لكل ألف مشاهدة إلى 6 ريالات، وحُدّدت مدة المقطع.',
    p_changes: { rate_per_1000: 600 },
  });
  const open = await id(campaignAt('active', { ...named('قهوة الصباح مع ضيف', 'Morning coffee with a guest', podcast, 'زيادة متابعي البرنامج قبل الموسم القادم', 'الحلقة 7 كاملة', 'episode-7'), terms: { pricing_model: 'hybrid', fixed_reward: 2_000 } }));
  const picture = await addFile(manager, open, samples['image/jpeg'], { kind: 'brand', title: 'صورة الضيف في المقهى' });
  await as(manager, 'cmd_campaign_set_cover', { p_campaign: open, p_asset: picture, p_allowed_by: 'مدير محتوى البرنامج' });
  const active = await id(campaignAt('joined', { ...named('بودكاست الضحى، الموسم 2', 'Duha podcast, season 2', podcast, 'تعريف المشاهدين بالموسم الثاني من البودكاست', 'الحلقة 12 كاملة', 'episode-12'), clipper }));
  const footage = await addFile(manager, active, samples['video/mp4'], { kind: 'raw', title: 'أفضل لحظات الحلقة 12' });
  await as(manager, 'cmd_campaign_set_asset_visibility', { p_asset: footage, p_visible: true });
  await as(client, 'cmd_campaign_request_pause', { p_campaign: active, p_reason: 'نراجع ترخيص الموسيقى في الحلقة، ونحتاج إلى يومين.' });
  const approved = await id(campaignAt('approved', named('محمصتنا من الداخل', 'Inside our roastery', coffee, 'إظهار مراحل تحميص البن من الاستلام إلى التعبئة', 'جولة المحمصة', 'roastery')));
  const inReview = await id(campaignAt('in_review', named('بطولة الباريستا', 'Barista championship', coffee, 'تغطية نهائي البطولة وتعريف المشاهدين بالمتسابقين', 'النهائي كاملاً', 'final')));
  const proposed = await id(campaignAt('in_review', named('هدايا العيد', 'Eid gifts', coffee, 'التعريف بصناديق الهدايا وطريقة طلبها', 'تصوير الهدايا', 'gifts')));
  await as(manager, 'cmd_campaign_set_terms', { p_campaign: proposed, p_terms: worldTerms() });
  await as(manager, 'cmd_campaign_publish_terms', { p_campaign: proposed, ...secondVersion, p_change_note: null, p_changes: {} });
  const returned = await id(campaignAt('in_review', named('قهوة على الطريق', 'Coffee on the road', podcast, 'تعريف المسافرين بفروعنا على الطرق السريعة', 'رحلة أبها', 'abha')));
  await as(manager, 'cmd_campaign_return', { p_campaign: returned, p_note: 'اذكروا المدن التي تريدون الوصول إليها، وأضيفوا المادة الخام للحلقة 2.' });
  const draft = await id(campaignAt('draft', named('قائمة الشتاء الجديدة', 'The new winter menu', coffee, 'التعريف بمشروبات الشتاء قبل نزولها في الفروع', 'تصوير القائمة', 'winter-menu')));
  await addFile(client, draft, samples['application/pdf'], { kind: 'brief', title: 'موجز الحملة' });

  await as(manager, 'cmd_client_set_status', { p_org_id: suspended.orgId, p_status: 'suspended', p_reason: 'طلب العميل إيقاف حسابه حتى نهاية الموسم.' });

  return { client, suspended, clipper, campaigns: { draft, returned, inReview, proposed, approved, active, open, termsChanged, removed, completed, settled, cancelled } };
}

let built: Promise<CampaignScenes> | undefined;

/** The scenes of this test process, made the first time they are asked for. */
export function campaignScenes(): Promise<CampaignScenes> {
  built ??= build();
  built.catch(() => (built = undefined));
  return built;
}
