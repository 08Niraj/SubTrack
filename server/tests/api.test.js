import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-key-for-subtrack-only-32chars";

const { connectDB, disconnectDB } = await import("../src/config/db.js");
const { createApp } = await import("../src/app.js");

let mongod;
let app;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());
  app = createApp();
});

test.after(async () => {
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
  }
});

test("SubTrack API: auth, CRUD, isolation, status changes, and dashboard stats", async () => {
  const userAAgent = request.agent(app);
  const userBAgent = request.agent(app);

  // 1. Register User A
  const regA = await userAAgent.post("/api/auth/register").send({
    name: "Aarav Test",
    email: "aarav@example.com",
    password: "Password123",
    defaultCurrency: "INR",
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.body.success, true);
  assert.equal(regA.body.data.user.email, "aarav@example.com");
  assert.equal(regA.body.data.user.passwordHash, undefined);

  // Duplicate email rejected
  const dupReg = await request(app).post("/api/auth/register").send({
    name: "Aarav Duplicate",
    email: "aarav@example.com",
    password: "Password123",
  });
  assert.equal(dupReg.status, 409);

  // Invalid credentials rejected
  const badLogin = await request(app).post("/api/auth/login").send({
    email: "aarav@example.com",
    password: "WrongPassword1",
  });
  assert.equal(badLogin.status, 401);

  // Unauthenticated access rejected
  const unauth = await request(app).get("/api/subscriptions");
  assert.equal(unauth.status, 401);

  // Register User B
  const regB = await userBAgent.post("/api/auth/register").send({
    name: "Priya Test",
    email: "priya@example.com",
    password: "Password123",
  });
  assert.equal(regB.status, 201);
  const userBId = regB.body.data.user.id;

  // 2. Create subscriptions for User A (including malicious userId to verify mass-assignment protection)
  const createSub1 = await userAAgent.post("/api/subscriptions").send({
    name: "Netflix",
    amount: 499,
    currency: "INR",
    category: "Entertainment",
    billingCycle: "monthly",
    startDate: "2026-01-31",
    nextBillingDate: "2026-02-28",
    reminderDaysBefore: 3,
    paymentMethod: "HDFC Card",
    userId: userBId, // must be ignored!
  });
  assert.equal(createSub1.status, 201);
  const sub1Id = createSub1.body.data.subscription.id;
  assert.equal(createSub1.body.data.subscription.status, "active");

  const createSub2 = await userAAgent.post("/api/subscriptions").send({
    name: "Notion Plus",
    amount: 1200,
    currency: "INR",
    category: "Productivity",
    billingCycle: "yearly",
    startDate: "2026-12-01",
    nextBillingDate: "2027-12-01",
  });
  assert.equal(createSub2.status, 201);
  const sub2Id = createSub2.body.data.subscription.id;

  // Verify invalid calendar date rejected
  const invalidDate = await userAAgent.post("/api/subscriptions").send({
    name: "Bad Date",
    amount: 100,
    category: "Other",
    billingCycle: "monthly",
    startDate: "2025-02-29",
  });
  assert.equal(invalidDate.status, 400);

  // 3. User data isolation: User B cannot read, update, pause, cancel, or delete User A's subscription
  assert.equal((await userBAgent.get(`/api/subscriptions/${sub1Id}`)).status, 404);
  assert.equal(
    (await userBAgent.put(`/api/subscriptions/${sub1Id}`).send({ name: "Hacked" })).status,
    404
  );
  assert.equal((await userBAgent.patch(`/api/subscriptions/${sub1Id}/pause`)).status, 404);
  assert.equal((await userBAgent.patch(`/api/subscriptions/${sub1Id}/cancel`)).status, 404);
  assert.equal((await userBAgent.delete(`/api/subscriptions/${sub1Id}`)).status, 404);

  const listB = await userBAgent.get("/api/subscriptions");
  assert.equal(listB.status, 200);
  assert.equal(listB.body.data.subscriptions.length, 0);

  // 4. Dashboard stats BEFORE pausing (both active: 499 + 1200/12 = 599/mo)
  const stats1 = await userAAgent.get("/api/dashboard/stats");
  assert.equal(stats1.status, 200);
  assert.equal(stats1.body.data.stats.totalActiveSubscriptions, 2);
  assert.equal(stats1.body.data.stats.estimatedMonthlySpending, 599);
  assert.equal(stats1.body.data.stats.estimatedYearlySpending, 7188);

  // Opening dashboard must NOT advance stored nextBillingDate ("2026-02-28")
  const sub1AfterDashboard = await userAAgent.get(`/api/subscriptions/${sub1Id}`);
  assert.equal(sub1AfterDashboard.body.data.subscription.nextBillingDate, "2026-02-28");

  // 5. Status changes: pause -> dashboard excludes paused -> resume -> cancel
  const paused = await userAAgent.patch(`/api/subscriptions/${sub1Id}/pause`);
  assert.equal(paused.status, 200);
  assert.equal(paused.body.data.subscription.status, "paused");

  // Double pause rejected
  assert.equal((await userAAgent.patch(`/api/subscriptions/${sub1Id}/pause`)).status, 409);

  // Dashboard now excludes paused Netflix (only Notion 100/mo remains)
  const statsAfterPause = await userAAgent.get("/api/dashboard/stats");
  assert.equal(statsAfterPause.body.data.stats.totalActiveSubscriptions, 1);
  assert.equal(statsAfterPause.body.data.stats.estimatedMonthlySpending, 100);
  assert.equal(statsAfterPause.body.data.stats.statusSummary.paused, 1);

  // Resume works
  const resumed = await userAAgent.patch(`/api/subscriptions/${sub1Id}/resume`);
  assert.equal(resumed.status, 200);
  assert.equal(resumed.body.data.subscription.status, "active");

  // Cancel records external confirmation & excludes from active totals
  const cancelled = await userAAgent.patch(`/api/subscriptions/${sub2Id}/cancel`).send({
    cancellationNote: "Cancelled via provider portal",
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.subscription.status, "cancelled");
  assert.ok(cancelled.body.data.subscription.cancelledAt);

  const statsAfterCancel = await userAAgent.get("/api/dashboard/stats");
  assert.equal(statsAfterCancel.body.data.stats.totalActiveSubscriptions, 1);
  assert.equal(statsAfterCancel.body.data.stats.estimatedMonthlySpending, 499);
  assert.equal(statsAfterCancel.body.data.stats.statusSummary.cancelled, 1);
  assert.equal(statsAfterCancel.body.data.stats.conversion.enabled, false);

  // Add a USD subscription and test combined conversion toggle on dashboard
  const createUsd = await userAAgent.post("/api/subscriptions").send({
    name: "Cloud Tool",
    amount: 10,
    currency: "USD",
    category: "Productivity",
    billingCycle: "monthly",
    startDate: "2026-12-01",
    nextBillingDate: "2027-12-01",
  });
  assert.equal(createUsd.status, 201);
  const usdSubId = createUsd.body.data.subscription.id;

  // Unconverted: INR only (499/mo), mixed flag true
  const unconvertedStats = await userAAgent.get("/api/dashboard/stats?convert=false");
  assert.equal(unconvertedStats.status, 200);
  assert.equal(unconvertedStats.body.data.stats.hasMixedCurrencies, true);
  assert.equal(unconvertedStats.body.data.stats.currency, "INR");
  assert.equal(unconvertedStats.body.data.stats.estimatedMonthlySpending, 499);

  // Combined in INR (fallback USD->INR rate = 85 in test mode): 499 + 850 = 1349/mo
  const convertedStats = await userAAgent.get("/api/dashboard/stats?convert=true&displayCurrency=INR");
  assert.equal(convertedStats.status, 200);
  assert.equal(convertedStats.body.data.stats.conversion.enabled, true);
  assert.equal(convertedStats.body.data.stats.conversion.isConverted, true);
  assert.equal(convertedStats.body.data.stats.currency, "INR");
  assert.equal(convertedStats.body.data.stats.estimatedMonthlySpending, 1349);
  assert.equal(convertedStats.body.data.stats.estimatedYearlySpending, 16188);

  // Convert all active subscriptions to USD (499/85 + 10 = 15.87/mo)
  const convertedUsd = await userAAgent.get("/api/dashboard/stats?convert=true&displayCurrency=USD");
  assert.equal(convertedUsd.status, 200);
  assert.equal(convertedUsd.body.data.stats.currency, "USD");
  assert.equal(convertedUsd.body.data.stats.estimatedMonthlySpending, 15.87);

  // Auto targetCurrency when User B has only USD active subs -> defaults to USD without conversion
  const bUsd = await userBAgent.post("/api/subscriptions").send({
    name: "US SaaS",
    amount: 20,
    currency: "USD",
    category: "Software",
    billingCycle: "monthly",
    startDate: "2026-12-01",
    nextBillingDate: "2027-12-01",
  });
  const bAutoStats = await userBAgent.get("/api/dashboard/stats?convert=true");
  assert.equal(bAutoStats.status, 200);
  assert.equal(bAutoStats.body.data.stats.currency, "USD");
  assert.equal(bAutoStats.body.data.stats.estimatedMonthlySpending, 20);
  assert.equal(bAutoStats.body.data.stats.conversion.isConverted, false);
  await userBAgent.delete(`/api/subscriptions/${bUsd.body.data.subscription.id}`);

  // Invalid convert / displayCurrency rejected
  assert.equal((await userAAgent.get("/api/dashboard/stats?convert=yes")).status, 400);
  assert.equal((await userAAgent.get("/api/dashboard/stats?convert=true&displayCurrency=XYZ")).status, 400);

  // Remove USD sub so later checks stay clean
  await userAAgent.delete(`/api/subscriptions/${usdSubId}`);

  // 6. Search, filter, sort, pagination
  const searchRes = await userAAgent.get("/api/subscriptions?search=net");
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.data.subscriptions.length, 1);
  assert.equal(searchRes.body.data.subscriptions[0].name, "Netflix");

  // 7. Update subscription (including boolean parsing & clearing nextBillingDate)
  const updated = await userAAgent.put(`/api/subscriptions/${sub1Id}`).send({
    amount: 649,
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.subscription.amount, 649);

  // String "false" must NOT trigger recalculation of stored nextBillingDate ("2026-02-28")
  const keepDate = await userAAgent.put(`/api/subscriptions/${sub1Id}`).send({
    amount: 650,
    recalculateNextBillingDate: "false",
  });
  assert.equal(keepDate.status, 200);
  assert.equal(keepDate.body.data.subscription.nextBillingDate, "2026-02-28");

  // Invalid boolean string rejected
  const badBool = await userAAgent.put(`/api/subscriptions/${sub1Id}`).send({
    recalculateNextBillingDate: "maybe",
  });
  assert.equal(badBool.status, 400);

  // Clearing nextBillingDate (null) recalculates it from startDate + billingCycle
  const clearedDate = await userAAgent.put(`/api/subscriptions/${sub1Id}`).send({
    nextBillingDate: null,
  });
  assert.equal(clearedDate.status, 200);
  assert.notEqual(clearedDate.body.data.subscription.nextBillingDate, "2026-02-28");

  // 8. Delete subscription
  const deleted = await userAAgent.delete(`/api/subscriptions/${sub1Id}`);
  assert.equal(deleted.status, 200);
  assert.equal((await userAAgent.get(`/api/subscriptions/${sub1Id}`)).status, 404);

  // 9. Logout clears cookie
  const logoutRes = await userAAgent.post("/api/auth/logout");
  assert.equal(logoutRes.status, 200);
  assert.equal((await userAAgent.get("/api/auth/me")).status, 401);
});
