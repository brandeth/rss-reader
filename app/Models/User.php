<?php

namespace App\Models;

use App\Enums\ItemLayout;
use App\Enums\RefreshInterval;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\Features;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string|null $email Only empty for guests.
 * @property Carbon|null $email_verified_at
 * @property string|null $password Only empty for guests.
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property bool $is_guest Whether this is a temporary account of a visitor who did not sign up.
 * @property Carbon|null $last_seen_at Only recorded for guests.
 * @property ItemLayout $layout How the user likes to see lists of articles.
 * @property RefreshInterval $refresh_interval How often the user's feeds are checked for new articles.
 * @property Carbon|null $onboarded_at When the user finished or skipped choosing their first feeds.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'layout', 'refresh_interval'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token', 'last_seen_at', 'onboarded_at'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'layout' => 'list',
        'refresh_interval' => 30,
    ];

    /**
     * @return HasMany<Category, $this>
     */
    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /**
     * @return HasMany<SavedItem, $this>
     */
    public function savedItems(): HasMany
    {
        return $this->hasMany(SavedItem::class);
    }

    /**
     * Everybody counts as verified when the application does not send verification emails.
     */
    public function hasVerifiedEmail(): bool
    {
        return ! Features::enabled(Features::emailVerification()) || $this->email_verified_at !== null;
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'is_guest' => 'boolean',
            'last_seen_at' => 'datetime',
            'layout' => ItemLayout::class,
            'onboarded_at' => 'datetime',
            'password' => 'hashed',
            'refresh_interval' => RefreshInterval::class,
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
