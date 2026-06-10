import { Router } from "express";
import {
    createSubscription,
    getUserSubscriptions,
    getSubscriptionById,
    updateSubscription,
    deleteSubscription,
    cancelSubscription,
    getUpcomingRenewals
} from "../controllers/subscription.controller.js";

import authorize from "../middlewares/auth.middleware.js";

const subscriptionRouter = Router();

// CREATE
subscriptionRouter.post('/', authorize, createSubscription);

// GET USER SUBSCRIPTIONS
subscriptionRouter.get('/user/:id', authorize, getUserSubscriptions);

// GET ALL
subscriptionRouter.get('/', (req, res) => {
    res.send({ title: 'GET all subscriptions' });
});

// GET SINGLE
subscriptionRouter.get('/:id', getSubscriptionById);

// UPDATE
subscriptionRouter.put('/:id', updateSubscription);

// DELETE
subscriptionRouter.delete('/:id', deleteSubscription);

// CANCEL
subscriptionRouter.put('/:id/cancel', cancelSubscription);

// UPCOMING RENEWALS
subscriptionRouter.get('/upcoming-renewals', getUpcomingRenewals);

export default subscriptionRouter;