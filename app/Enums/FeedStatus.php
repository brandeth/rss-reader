<?php

namespace App\Enums;

enum FeedStatus: string
{
    case Pending = 'pending';
    case Active = 'active';
    case Error = 'error';
    case Dead = 'dead';
}
