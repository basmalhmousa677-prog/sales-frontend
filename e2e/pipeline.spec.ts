import type { Page } from "@playwright/test";
import type ar from "../src/modules/sales/i18n/ar";
import { expect, test, uid } from "./fixtures";

/** Creates a lead, converts it, and returns the deal's card on the pipeline board. */
async function createDeal(page: Page, t: typeof ar, titlePrefix = "Deal") {
  const id = uid();
  const company = `E2E Co ${id}`;
  const title = `${titlePrefix} ${id}`;
  await page.goto("/sales/leads");
  await page.getByRole("button", { name: t.leads.newLead }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(t.leads.form.name).fill(`Lead ${id}`);
  await dialog.getByLabel(t.leads.form.company).fill(company);
  await dialog.getByLabel(t.leads.form.phone).fill("0791234000");
  await dialog.getByRole("button", { name: t.leads.form.create }).click();
  await expect(page.getByText(t.leads.toast.created)).toBeVisible();

  await page.getByRole("row", { name: new RegExp(`Lead ${id}`) }).click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("button", { name: t.leads.details.convert }).click();
  await drawer.getByLabel(t.leads.details.convertTitle).fill(title);
  await drawer.getByLabel(t.leads.details.convertValue).fill("5000");
  await drawer.getByRole("button", { name: t.leads.details.convertConfirm }).click();
  await expect(page.getByText(t.leads.toast.converted)).toBeVisible();

  await page.goto("/sales/pipeline");
  const card = page.locator("article", { hasText: title });
  await expect(card).toBeVisible();
  return { card, company, title };
}

test.describe("Pipeline", () => {
  test("shows the six stages from the department file", async ({ page, t }) => {
    await page.goto("/sales/pipeline");
    for (const stage of ["new", "qualified", "proposal_sent", "negotiation", "won", "lost"] as const) {
      await expect(page.getByTestId(`stage-${stage}`).getByRole("heading", { name: t.status.stage[stage] })).toBeVisible();
    }
  });

  test("log an activity, advance, win: the customer is created once", async ({ page, t }) => {
    const { card, company, title } = await createDeal(page, t);

    await card.getByRole("button", { name: new RegExp(title) }).click();
    const drawer = page.getByRole("dialog");
    await drawer.getByRole("button", { name: t.pipeline.deal.logActivity }).click();
    await drawer.getByLabel(t.pipeline.deal.summary).fill("Discovery call");
    await drawer.getByRole("button", { name: t.pipeline.deal.saveActivity }).click();
    await expect(page.getByText(t.pipeline.toast.activity)).toBeVisible();
    await expect(drawer.getByText("Discovery call")).toBeVisible();
    await page.keyboard.press("Escape");

    for (let i = 0; i < 2; i++) {
      await card.getByRole("button", { name: t.pipeline.advanceLabel }).click();
      await expect(page.getByText(t.pipeline.toast.moved(t.status.stage[i === 0 ? "qualified" : "proposal_sent"])).first()).toBeVisible();
    }
    await card.getByRole("button", { name: t.pipeline.markWon }).click();
    await expect(page.getByText(t.pipeline.toast.won)).toBeVisible();
    await expect(page.getByTestId("stage-won").locator("article", { hasText: title })).toBeVisible();

    await page.goto("/sales/customers");
    await expect(page.getByRole("row", { name: new RegExp(company) })).toHaveCount(1);
  });

  test("losing a deal needs a reason", async ({ page, t }) => {
    const { card, title } = await createDeal(page, t);
    await card.getByRole("button", { name: t.pipeline.markLost }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(t.pipeline.lostDialog.reason).selectOption("other");
    await expect(dialog.getByRole("button", { name: t.pipeline.lostDialog.confirm })).toBeDisabled();
    await dialog.getByLabel(t.pipeline.lostDialog.note).fill("Project cancelled");
    await dialog.getByRole("button", { name: t.pipeline.lostDialog.confirm }).click();
    await expect(page.getByText(t.pipeline.toast.lost)).toBeVisible();
    await expect(page.getByTestId("stage-lost").locator("article", { hasText: title })).toContainText(t.status.lostReason.other);
  });
});

test.describe("Agents", () => {
  test("quotation agent suggests lines from the price list", async ({ page, t }) => {
    // Its own open deal, so the test doesn't depend on what earlier runs did to the seed data.
    const { card } = await createDeal(page, t, "POS");
    const dealId = (await card.getAttribute("data-testid"))!.replace("deal-", "");
    await page.goto(`/sales/quotations/new?deal=${dealId}`);
    await page.getByTestId("suggest-lines").click();
    await expect(page.getByTestId("suggestion-result")).toBeVisible();
    await expect(page.getByText(t.quotations.editor.agentTag).first()).toBeVisible();
    // Totals are still computed by code from the suggested lines.
    await expect(page.getByTestId("quotation-total")).not.toContainText(/^0/);
  });

  test("follow-up agent lists stale deals and drafts wait for approval", async ({ page, t }) => {
    await page.goto("/sales/follow-ups");
    const panel = page.getByTestId("followup-agent");
    await expect(panel.getByText(t.followUps.agent.title)).toBeVisible();
    await expect(panel.locator("[data-testid^='stale-']").first()).toBeVisible();

    const draft = panel.getByRole("button", { name: t.followUps.agent.draft }).first();
    if (await draft.isVisible()) {
      await draft.click();
      await expect(page.getByText(t.followUps.agent.drafted(1))).toBeVisible();
    }
    await page.goto("/sales/approvals");
    await expect(page.getByText(t.approvals.rule)).toBeVisible();
    await expect(page.getByLabel(t.approvals.editDraft).first()).toBeVisible();
  });
});

test("settings: stage probabilities can be changed", async ({ page, t }) => {
  await page.goto("/sales/settings");
  const form = page.getByTestId("settings-form");
  await form.getByLabel(t.status.stage.negotiation).fill("75");
  await form.getByRole("button", { name: t.settings.save }).click();
  await expect(page.getByText(t.settings.saved)).toBeVisible();
  await expect(page.getByRole("heading", { name: t.settings.priceList })).toBeVisible();
});
