<?php

namespace App\Policies;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class SubscriptionPolicy
{
    public function view(User $user, Subscription $subscription): Response
    {
        return $this->owns($user, $subscription);
    }

    public function update(User $user, Subscription $subscription): Response
    {
        return $this->owns($user, $subscription);
    }

    public function delete(User $user, Subscription $subscription): Response
    {
        return $this->owns($user, $subscription);
    }

    /**
     * Respond as if other people's subscriptions do not exist.
     */
    private function owns(User $user, Subscription $subscription): Response
    {
        return $subscription->user_id === $user->id ? Response::allow() : Response::denyAsNotFound();
    }
}
