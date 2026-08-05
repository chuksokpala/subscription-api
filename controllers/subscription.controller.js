import Subscription from "../models/subscription.model.js";
import { workflowClient } from '../config/upstash.js'
import { SERVER_URL } from "../config/env.js";


export const createSubscription = async (req, res, next) => {
    try {
        const subscription = await Subscription.create({
            ...req.body,
            user: req.user._id,
        });

        const baseUrl = (SERVER_URL || process.env.RENDER_EXTERNAL_URL || '')
            .trim()
            .replace(/^["']|["']$/g, '')
            .replace(/\/$/, '');

        if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
            const error = new Error(
                `SERVER_URL must start with http:// or https://. Current value: "${baseUrl || 'undefined'}"`
            );
            error.statusCode = 500;
            throw error;
        }

        const workflowUrl = `${baseUrl}/api/v1/workflows/subscription/reminder`;
        console.log("Triggering workflow at:", workflowUrl);

        const { workflowRunId } = await workflowClient.trigger({
            url: workflowUrl,
            body: {
                subscriptionId: subscription._id.toString()
            },
            headers: {
                'content-type': 'application/json'
            },
            retries: 0,
        });
        console.log("Workflow triggered:", workflowRunId);
        res.status(201).json({ success: true, data: { subscription, workflowRunId } });
    } catch (e) {
        next(e);
    }
};

export const getUserSubscriptions = async (req, res, next) => {
    try {
        // ensure user can only access their own data
        if (req.user.id !== req.params.id) {
            const error = new Error('You are not the owner of this account');
            error.status = 401;
            throw error;
        }

        const subscriptions = await Subscription.find({ user: req.params.id });

        res.status(200).json({ success: true, data: subscriptions });
    } catch (error) {
        next(error);
    }
};

// GET SINGLE SUBSCRIPTION
export const getSubscriptionById = async (req, res, next) => {
    try {
        const subscription = await Subscription.findById(req.params.id);

        if (!subscription) {
            const error = new Error('Subscription not found');
            error.status = 404;
            throw error;
        }

        // ownership check
        if (subscription.user.toString() !== req.user.id) {
            const error = new Error('Unauthorized access');
            error.status = 401;
            throw error;
        }

        res.status(200).json({ success: true, data: subscription });
    } catch (error) {
        next(error);
    }
};

// UPDATE SUBSCRIPTION
export const updateSubscription = async (req, res, next) => {
    try {
        const subscription = await Subscription.findById(req.params.id);

        if (!subscription) {
            const error = new Error('Subscription not found');
            error.status = 404;
            throw error;
        }

        if (subscription.user.toString() !== req.user.id) {
            const error = new Error('Unauthorized access');
            error.status = 401;
            throw error;
        }

        const updated = await Subscription.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.status(200).json({ success: true, data: updated });
    } catch (error) {
        next(error);
    }
};

// DELETE SUBSCRIPTION
export const deleteSubscription = async (req, res, next) => {
    try {
        const subscription = await Subscription.findById(req.params.id);

        if (!subscription) {
            const error = new Error('Subscription not found');
            error.status = 404;
            throw error;
        }

        if (subscription.user.toString() !== req.user.id) {
            const error = new Error('Unauthorized access');
            error.status = 401;
            throw error;
        }

        await Subscription.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Subscription deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// CANCEL SUBSCRIPTION
export const cancelSubscription = async (req, res, next) => {
    try {
        const subscription = await Subscription.findById(req.params.id);

        if (!subscription) {
            const error = new Error('Subscription not found');
            error.status = 404;
            throw error;
        }

        if (subscription.user.toString() !== req.user.id) {
            const error = new Error('Unauthorized access');
            error.status = 401;
            throw error;
        }

        subscription.status = 'cancelled';
        await subscription.save();

        res.status(200).json({
            success: true,
            message: 'Subscription cancelled',
            data: subscription
        });
    } catch (error) {
        next(error);
    }
};

// UPCOMING RENEWALS
export const getUpcomingRenewals = async (req, res, next) => {
    try {
        const now = new Date();

        const subscriptions = await Subscription.find({
            user: req.user.id,
            renewalDate: { $gte: now }
        }).sort({ renewalDate: 1 });

        res.status(200).json({
            success: true,
            count: subscriptions.length,
            data: subscriptions
        });
    } catch (error) {
        next(error);
    }
};