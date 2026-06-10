import dayjs from "dayjs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { serve } = require("@upstash/workflow/express");

import Subscription from "../models/subscription.model.js";
import { sendReminderEmail } from "../utils/send-email.js";
import { NODE_ENV } from "../config/env.js";

const REMINDERS = [7, 5, 2, 1];
const isDev = NODE_ENV === "development";

export const sendReminders = serve(async (context) => {
    const { subscriptionId } = context.requestPayload;

    console.log(`Workflow started for subscription: ${subscriptionId}`);

    // 1. Fetch subscription safely inside workflow
    const subscription = await fetchSubscription(context, subscriptionId);

    if (!subscription) {
        console.log(`Subscription not found: ${subscriptionId}. Exiting workflow.`);
        return;
    }

    if (subscription.status !== "active") {
        console.log(
            `Subscription ${subscriptionId} is "${subscription.status}", not active. Exiting workflow.`
        );
        return;
    }

    const renewalDate = dayjs(subscription.renewalDate);

    if (renewalDate.isBefore(dayjs())) {
        console.log(
            `Renewal already passed for ${subscriptionId}. Stopping workflow.`
        );
        return;
    }

    // 2. Schedule each reminder
    if (isDev) {
        const daysBefore =
            [...REMINDERS].reverse().find(
                (days) => !renewalDate.subtract(days, "day").isBefore(dayjs())
            ) ?? 1;

        console.log(
            `Dev mode: sending ${daysBefore}-day reminder in 3 seconds`
        );
        await context.sleep(`reminder-${subscriptionId}-${daysBefore}`, "3s");
        await triggerReminder(context, daysBefore, subscriptionId);
        console.log("All reminders processed.");
        return;
    }

    let scheduledCount = 0;

    for (const daysBefore of REMINDERS) {
        const reminderDate = renewalDate.subtract(daysBefore, "day");

        if (reminderDate.isBefore(dayjs())) {
            continue;
        }

        scheduledCount++;
        console.log(
            `Scheduling ${daysBefore}-day reminder for ${reminderDate.toISOString()}`
        );

        await context.sleepUntil(
            `reminder-${subscriptionId}-${daysBefore}`,
            reminderDate.toDate()
        );

        await triggerReminder(context, daysBefore, subscriptionId);
    }

    if (scheduledCount === 0) {
        console.log("No reminders scheduled.");
    }

    console.log("All reminders processed.");
});


// ----------------------------
// Fetch subscription
// ----------------------------
const fetchSubscription = async (context, subscriptionId) => {
    return await context.run("get-subscription", async () => {
        return Subscription.findById(subscriptionId)
            .populate("user", "name email");
    });
};


// ----------------------------
// Send reminder email
// ----------------------------
const triggerReminder = async (context, daysBefore, subscriptionId) => {
    return await context.run(
        `send-reminder-${subscriptionId}-${daysBefore}`,
        async () => {
            const subscription = await Subscription.findById(subscriptionId)
                .populate("user", "name email");

            if (!subscription?.user?.email) {
                throw new Error(
                    `Cannot send reminder: missing user email for subscription ${subscriptionId}`
                );
            }

            const label = `${daysBefore} days before reminder`;

            console.log(`Triggering ${daysBefore} days before reminder`);

            await sendReminderEmail({
                to: subscription.user.email,
                type: label,
                subscription,
            });

            console.log(`Email sent: ${label}`);
        }
    );
};