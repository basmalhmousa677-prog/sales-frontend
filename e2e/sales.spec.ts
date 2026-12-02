import { expect, test, uid } from "./fixtures";

test.describe("Sales module", () => {
  test("dashboard renders in the right language and direction", async ({ page, t, appLocale }) => {
    await page.goto("/sales/dashboard");
    await expect(page.locator("html")).toHaveAttribute("dir", appLocale === "ar" ? "rtl" : "ltr");
    await expect(page.locator("html")).toHaveAttribute("lang", appLocale);
    await expect(page.getByRole("heading", { level: 1, name: t.dashboard.title })).toBeVisible();
    // What needs attention lives in the bell's menu on every page.
    await page.getByTestId("notifications-button").click();
    await expect(page.getByTestId("notifications-menu")).toBeVisible();
    await expect(page.getByText(t.dashboard.revenueVsTarget)).toBeVisible();
  });

  test("create a lead, see the agent score, convert it to a deal", async ({ page, t }) => {
    const name = `Test Lead ${uid()}`;
    await page.goto("/sales/leads");
    await page.getByRole("button", { name: t.leads.newLead }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(t.leads.form.name).fill(name);
    await dialog.getByLabel(t.leads.form.company).fill("E2E Co");
    await dialog.getByLabel(t.leads.form.phone).fill("0791234000");
    await dialog.getByLabel(t.leads.form.need).fill("POS");
    await dialog.getByLabel(t.leads.form.budget).fill("12000");
    await dialog.getByRole("button", { name: t.leads.form.create }).click();
    await expect(page.getByText(t.leads.toast.created)).toBeVisible();

    await page.getByRole("row", { name: new RegExp(name) }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText(t.leads.details.qualification)).toBeVisible();
    await drawer.getByRole("button", { name: t.leads.details.convert }).click();
    await drawer.getByRole("button", { name: t.leads.details.convertConfirm }).click();
    await expect(page.getByText(t.leads.toast.converted)).toBeVisible();
    await expect(drawer.getByText(t.leads.details.hasDeal)).toBeVisible();
  });

  test("quotation totals are computed with 16% tax and flow to invoice", async ({ page, t }) => {
    const client = `Client ${uid()}`;
    await page.goto("/sales/quotations/new");
    await page.getByLabel(t.quotations.editor.client, { exact: true }).fill(client);
    await page.getByLabel(t.quotations.editor.description_).first().fill("Consulting");
    await page.getByLabel(t.quotations.editor.quantity).first().fill("2");
    await page.getByLabel(t.quotations.editor.unitPrice).first().fill("100");
    // 2 × 100 = 200, + 16% tax = 232
    await expect(page.getByTestId("quotation-total")).toContainText("232");

    await page.getByRole("button", { name: t.quotations.editor.saveAndSend }).click();
    await expect(page).toHaveURL(/\/sales\/quotations\/QT-\d+/);
    await expect(page.getByText(t.status.quotation.sent).first()).toBeVisible();

    await page.getByRole("button", { name: t.quotations.detail.accept }).click();
    await expect(page.getByText(t.quotations.toast.accepted)).toBeVisible();
    await page.getByRole("button", { name: t.quotations.detail.toInvoice }).click();
    await expect(page.getByText(t.quotations.detail.invoicedTitle)).toBeVisible();
  });

  test("a big discount needs approval; approving sends the quote", async ({ page, t }) => {
    const client = `Big ${uid()}`;
    await page.goto("/sales/quotations/new");
    await page.getByLabel(t.quotations.editor.client, { exact: true }).fill(client);
    await page.getByLabel(t.quotations.editor.description_).first().fill("Platform license");
    await page.getByLabel(t.quotations.editor.unitPrice).first().fill("20000");
    await page.getByLabel(t.quotations.editor.discount).fill("15");
    await expect(page.getByText(t.quotations.editor.approvalNeeded)).toBeVisible();

    await page.getByRole("button", { name: t.quotations.editor.saveAndSend }).click();
    await expect(page).toHaveURL(/\/sales\/quotations\/QT-\d+/);
    const quoteId = page.url().split("/").pop()!;
    await expect(page.getByRole("paragraph").filter({ hasText: t.quotations.detail.pendingTitle })).toBeVisible();

    await page.goto("/sales/approvals");
    const card = page.locator("div.rounded-2xl", { hasText: t.approvals.kind["quotation.send"](quoteId) }).first();
    await card.getByRole("button", { name: t.approvals.approve }).click();
    await expect(page.getByText(t.approvals.toast.approved)).toBeVisible();

    await page.goto(`/sales/quotations/${quoteId}`);
    await expect(page.getByText(t.status.quotation.sent).first()).toBeVisible();
  });

  test("smart intake extracts details from a message", async ({ page, t }) => {
    await page.goto("/sales/leads");
    await page.getByRole("button", { name: t.intake.title }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: t.intake.sampleTexts[0].label }).click();
    await dialog.getByRole("button", { name: t.intake.extract }).click();
    await expect(dialog.getByTestId("intake-phone")).toHaveValue("0791112233");
    await expect(dialog.getByTestId("intake-budget")).toHaveValue("12000");
    await expect(dialog.getByText(t.intake.qualification)).toBeVisible();

    // Confirming adds the lead and opens it.
    await dialog.getByTestId("intake-confirm").click();
    await expect(page.getByText(t.intake.created)).toBeVisible();
    await expect(page.getByRole("dialog", { name: t.intake.title })).toHaveCount(0);
  });

  test("follow-ups can be created and completed", async ({ page, t }) => {
    const title = `Call ${uid()}`;
    await page.goto("/sales/follow-ups");
    await page.getByRole("button", { name: t.followUps.new }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(t.followUps.form.title).fill(title);
    await dialog.getByRole("button", { name: t.followUps.form.create }).click();
    await expect(page.getByText(t.followUps.toast.created)).toBeVisible();

    const item = page.locator("li", { hasText: title });
    await item.getByRole("button", { name: t.followUps.markDone }).click();
    await expect(page.getByText(t.followUps.toast.done)).toBeVisible();
  });

  test("forecast page shows the selected model and its MAPE", async ({ page, t }) => {
    await page.goto("/sales/forecast");
    await expect(page.getByText(t.forecast.models)).toBeVisible();
    await expect(page.getByText(t.forecast.selected)).toBeVisible();
    await expect(page.getByText(t.forecast.mape)).toBeVisible();
  });

  test("features are enabled per company", async ({ page, t, context, baseURL }) => {
    await context.addCookies([{ name: "nawah-company", value: "salam-trading", url: baseURL ?? "http://localhost:3000" }]);
    await page.goto("/sales/dashboard");
    await page.goto("/sales/leads");
    await expect(page.getByRole("button", { name: t.intake.title })).toHaveCount(0);
  });

  test("language switch flips the direction", async ({ page, appLocale }) => {
    await page.goto("/sales/dashboard");
    await page.getByTestId("language-switch").click();
    await expect(page.locator("html")).toHaveAttribute("dir", appLocale === "ar" ? "ltr" : "rtl");
  });
});
