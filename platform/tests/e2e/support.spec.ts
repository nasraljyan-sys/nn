// Writing to the agency and being answered, the notification that leads there, the owner's own
// words for one, and a guide from draft to reader (TEST-PLAN r3).
// Who may call what, and every refusal, is proved in supabase/tests/support.test.ts.
import type { Page } from '@playwright/test';
import { agencyMember, ar, expect, makeBrandOwner, makeClipper, press, signIn, stackPool, stateChip, test, visitor } from './fixtures';

const t = ar.support;
const main = (page: Page) => page.locator('main');
const bell = (page: Page) => page.getByRole('navigation', { name: ar.panel.navLabel }).getByRole('link', { name: ar.panel.clipper.sections.notifications.nav });

test('a clipper asks, the team notes and answers, and the notification leads back', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const clipper = await makeClipper('approved', 'سعد الدعم');
  const subject = `سؤال ${clipper.id.slice(0, 8)}`;
  await signIn(page, clipper.email);

  await page.goto('/clipper/support');
  await press(page.getByRole('button', { name: t.form.send }));
  await expect(main(page)).toContainText(t.form.categoryError);
  await expect(main(page)).toContainText(t.form.subjectError);
  await page.locator('select[name="category"]').selectOption('reward');
  await page.locator('input[name="subject"]').fill(subject);
  await page.locator('textarea[name="words"]').fill('متى تصل المكافأة؟ <b>شكراً</b>');
  await page.getByRole('button', { name: t.form.send }).click();
  await expect(page).toHaveURL(/\/clipper\/support\/[0-9a-f-]{36}\?done=sent$/);
  await expect(main(page)).toContainText(t.ticket.sent);
  await expect(main(page)).toContainText('<b>شكراً</b>'); // text stays text
  await expect(stateChip(page, t.status.writer.open)).toBeVisible();

  const team = await visitor(browser);
  await agencyMember(team.page, ['community'], 'منى الدعم');
  await team.page.goto('/admin/support');
  await press(main(team.page).getByRole('link', { name: subject }));
  await expect(main(team.page)).toContainText('سعد الدعم');
  await team.page.locator('textarea[name="words"]').fill('ملاحظة: راجعت الدفتر.');
  await team.page.getByLabel(t.reply.internal).check();
  await team.page.getByRole('button', { name: t.reply.send }).click();
  await expect(main(team.page).locator('ol')).toContainText('راجعت الدفتر');
  await expect(stateChip(team.page, t.status.agency.open)).toBeVisible(); // a note is no answer
  await expect(team.page.getByLabel(t.reply.internal)).not.toBeChecked();
  await team.page.locator('textarea[name="words"]').fill('بعد انتهاء مدة الحجز.');
  await team.page.getByRole('button', { name: t.reply.send }).click();
  await expect(stateChip(team.page, t.status.agency.pending)).toBeVisible();
  await expect(main(team.page)).toContainText(t.ticket.heldBy.replace('{name}', 'منى الدعم'));

  await page.goto('/clipper');
  await expect(bell(page)).toContainText('1');
  await bell(page).click();
  await press(main(page).getByRole('button', { name: /ردّ فريق الوكالة/ }));
  await expect(page).toHaveURL(/\/clipper\/support\/[0-9a-f-]{36}$/);
  await expect(main(page)).toContainText('بعد انتهاء مدة الحجز.');
  await expect(main(page)).not.toContainText('راجعت الدفتر');
  await expect(main(page)).not.toContainText('منى الدعم');
  await expect(bell(page)).not.toContainText('1');
  await page.getByRole('button', { name: t.ticket.solved }).click();
  await expect(stateChip(page, t.status.writer.resolved)).toBeVisible();

  await team.page.reload();
  await press(team.page.getByRole('button', { name: t.ticket.close }));
  await team.page.getByRole('button', { name: t.ticket.closeYes }).click();
  await expect(stateChip(team.page, t.status.agency.closed)).toBeVisible();
  await page.reload();
  await expect(main(page)).toContainText(t.ticket.stage.closed);
  await expect(page.locator('textarea')).toHaveCount(0);
  await team.page.context().close();
});

test('a client’s message is theirs alone, and reaches only those who answer clients', async ({ page, browser }) => {
  const owner = await makeBrandOwner();
  await signIn(page, owner.email);
  await page.goto('/brand/messages');
  await page.locator('select[name="category"]').selectOption('billing');
  await page.locator('input[name="subject"]').fill('سؤال عن الفاتورة');
  await page.locator('textarea[name="words"]').fill('أين أجد الفاتورة؟');
  await page.getByRole('button', { name: t.form.send }).click();
  await expect(page).toHaveURL(/\/brand\/messages\/[0-9a-f-]{36}\?done=sent$/);
  const id = new URL(page.url()).pathname.split('/').pop()!;

  const other = await visitor(browser);
  const stranger = await makeBrandOwner('علامة أخرى');
  await signIn(other.page, stranger.email);
  expect((await other.page.goto(`/brand/messages/${id}`))?.status()).toBe(404);
  await other.page.context().close();
  const finance = await visitor(browser);
  await agencyMember(finance.page, ['finance']);
  for (const path of ['/admin/support', `/admin/support/${id}`, '/admin/content', '/admin/notifications/templates']) expect((await finance.page.goto(path))?.status(), path).toBe(404);
  await finance.page.context().close();
});

test('the owner words a notification, and a guide reaches clippers once it is published', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const n = ar.noticeTexts;
  const l = ar.learning;
  await agencyMember(page, ['agency_owner']);
  try {
    await page.goto('/admin/notifications');
    await page.getByRole('link', { name: ar.notices.texts }).click();
    await press(main(page).getByRole('link', { name: n.events.clipper_reinstated }));
    const inApp = main(page).locator('section').filter({ has: page.getByRole('heading', { name: n.inAppTitle }) });
    await inApp.locator('input[name="subject_ar"]').fill('عدت {name}');
    await inApp.getByRole('button', { name: n.form.save }).click();
    await expect(inApp).toContainText(n.form.subjectError);
    await inApp.locator('input[name="subject_ar"]').fill('عاد حسابك، أهلاً بك');
    await inApp.getByRole('button', { name: n.form.save }).click();
    await expect(main(page)).toContainText(n.now.own);
    const clipper = await makeClipper('approved');
    await stackPool().query(`insert into public.notifications (user_id, kind, title_ar, title_en) values ($1, 'clipper.reinstated', 'نص جاهز', 'Built-in')`, [clipper.id]);

    await page.goto('/admin/content/new');
    const title = `دليل ${clipper.id.slice(0, 8)}`;
    await page.locator('input[name="heading_ar"]').fill(title);
    await page.locator('textarea[name="text_ar"]').fill('ابدأ بأقوى لحظة في المقطع.');
    await page.getByRole('button', { name: l.form.create }).click();
    await expect(main(page)).toContainText(l.admin.created);

    const reader = await visitor(browser);
    await signIn(reader.page, clipper.email);
    await reader.page.goto('/clipper/notifications');
    await expect(main(reader.page)).toContainText('عاد حسابك، أهلاً بك');
    await expect(main(reader.page)).not.toContainText('نص جاهز');
    await reader.page.goto('/clipper/learn');
    await expect(main(reader.page)).not.toContainText(title);

    await press(page.getByRole('button', { name: l.admin.publish, exact: true }));
    await page.getByRole('button', { name: l.admin.publishYes }).click();
    await expect(stateChip(page, l.admin.published)).toBeVisible();
    await reader.page.reload();
    await main(reader.page).getByRole('link', { name: title }).click();
    await expect(main(reader.page)).toContainText('ابدأ بأقوى لحظة');
    await reader.page.context().close();
  } finally {
    await stackPool().query(`delete from public.notification_templates where key = 'clipper.reinstated'`);
  }
});
