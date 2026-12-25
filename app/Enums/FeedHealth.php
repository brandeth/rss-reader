<?php

namespace App\Enums;

enum FeedHealth: string
{
    case Pending = 'pending';
    case Healthy = 'healthy';
    case Quiet = 'quiet';
    case Error = 'error';
    case Dead = 'dead';
}
